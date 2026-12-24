<?php
// The site posts same-origin, so there are deliberately no CORS headers.
ini_set('display_errors', '0');
header('Content-Type: application/json');
header('Cache-Control: no-store');

const MAX_BODY_BYTES = 32768;
// Bytes: the forms' maxlength x3, the UTF-8 worst case per character
const MAX_FIELD_BYTES = ['name' => 360, 'email' => 254, 'phone' => 120, 'message' => 15000];

const RATE_WINDOW_SECONDS = 3600;
const RATE_LIMIT_PER_IP = 5;
const RATE_LIMIT_TOTAL = 40;

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body);
    exit();
}

/** Records the attempt. Fails open, so a broken temp directory never blocks a real enquiry. */
function withinRateLimit(string $ip): bool
{
    $handle = @fopen(sys_get_temp_dir() . '/blessing_submissions_' . md5(__DIR__) . '.json', 'c+');
    if (!$handle || !flock($handle, LOCK_EX)) {
        return true;
    }

    // An IPv6 visitor controls a whole /64, so count that as one address
    $packed = (string) @inet_pton($ip);
    $key = hash('sha256', __DIR__ . (strlen($packed) === 16 ? substr($packed, 0, 8) : $packed));

    $entries = json_decode((string) stream_get_contents($handle), true);
    $cutoff = time() - RATE_WINDOW_SECONDS;
    $entries = array_values(array_filter(is_array($entries) ? $entries : [], function ($entry) use ($cutoff) {
        return isset($entry['key'], $entry['time']) && $entry['time'] > $cutoff;
    }));

    $fromIp = count(array_keys(array_column($entries, 'key'), $key, true));
    $allowed = $fromIp < RATE_LIMIT_PER_IP && count($entries) < RATE_LIMIT_TOTAL;
    if ($allowed) {
        $entries[] = ['key' => $key, 'time' => time()];
    }

    rewind($handle);
    ftruncate($handle, 0);
    fwrite($handle, json_encode($entries));
    fclose($handle);

    return $allowed;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, ['error' => 'Method not allowed']);
}

// Requiring JSON forces a CORS preflight, which stops other sites posting here from a browser
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
    respond(415, ['error' => 'Expected application/json']);
}

$json = (string) file_get_contents('php://input', false, null, 0, MAX_BODY_BYTES + 1);
if (strlen($json) > MAX_BODY_BYTES) {
    respond(413, ['error' => 'Request too large']);
}

$data = json_decode($json, true);
if (!is_array($data)) {
    respond(400, ['error' => 'Invalid JSON data']);
}

$asString = function ($value) {
    return is_string($value) ? trim($value) : '';
};
$asLine = function ($value) use ($asString) {
    return trim(preg_replace('/[\x00-\x1F\x7F]+/', ' ', $asString($value)));
};

// Honeypot: hidden in the forms, so only a bot fills it in
if ($asString($data['referralCode'] ?? '') !== '') {
    respond(400, ['error' => 'Submission rejected']);
}

$name = $asLine($data['name'] ?? '');
$email = $asLine($data['email'] ?? '');
$phone = $asLine($data['phone'] ?? '');
$message = str_replace(["\r\n", "\r"], "\n", $asString($data['message'] ?? ''));
$message = trim(preg_replace('/[\x00-\x08\x0B-\x1F\x7F]/', '', $message));

$fields = ['name' => $name, 'email' => $email, 'phone' => $phone, 'message' => $message];

$missing = array_filter(['name', 'email', 'message'], function ($field) use ($fields) {
    return $fields[$field] === '';
});
if ($missing) {
    respond(400, ['error' => 'Missing required fields: ' . implode(', ', $missing)]);
}

foreach (MAX_FIELD_BYTES as $field => $limit) {
    if (strlen($fields[$field]) > $limit) {
        respond(400, ['error' => 'Field too long: ' . $field]);
    }
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(400, ['error' => 'Invalid email format']);
}

// Booking enquiries (from the availability calendar) carry a type and a date range
$isBooking = $asString($data['type'] ?? '') === 'booking';
$checkIn = $asString($data['checkIn'] ?? '');
$checkOut = $asString($data['checkOut'] ?? '');

// Dates land in the email body, so accept nothing but a plain ISO calendar date
$isIsoDate = function ($value) {
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $value)) {
        return false;
    }
    list($year, $month, $day) = array_map('intval', explode('-', $value));
    return checkdate($month, $day, $year);
};

foreach (['checkIn' => $checkIn, 'checkOut' => $checkOut] as $field => $value) {
    if ($value !== '' && !$isIsoDate($value)) {
        respond(400, ['error' => 'Invalid date format for ' . $field . ', expected YYYY-MM-DD']);
    }
}

$nights = null;
if ($checkIn !== '' && $checkOut !== '') {
    $nights = (int) round((strtotime($checkOut) - strtotime($checkIn)) / 86400);
    if ($nights <= 0) {
        respond(400, ['error' => 'Check-out must be after check-in']);
    }
}

if (!withinRateLimit($_SERVER['REMOTE_ADDR'] ?? '')) {
    header('Retry-After: ' . RATE_WINDOW_SECONDS);
    respond(429, ['error' => 'Too many submissions, please try again later']);
}

$to = 'betsles@myblessing.co.za';
// Must stay on our own domain: sending as the visitor's address fails SPF and DMARC
$from = 'noreply@myblessing.co.za';

$subject = $isBooking
    ? 'New Booking Enquiry from Blessing Lynnwood'
    : 'New Contact Form Submission from Blessing Lynnwood';

$emailBody = $isBooking
    ? "You have received a new booking enquiry:\n\n"
    : "You have received a new contact form submission:\n\n";
$emailBody .= "Name: " . $name . "\n";
$emailBody .= "Email: " . $email . "\n";
$emailBody .= "Phone: " . ($phone !== '' ? $phone : 'Not provided') . "\n";

if ($checkIn !== '' || $checkOut !== '') {
    $emailBody .= "Check-in: " . ($checkIn !== '' ? $checkIn : 'Not specified') . "\n";
    $emailBody .= "Check-out: " . ($checkOut !== '' ? $checkOut : 'Not specified') . "\n";
    if ($nights !== null) {
        $emailBody .= "Nights: " . $nights . "\n";
    }
} elseif ($isBooking) {
    $emailBody .= "Dates: Not specified\n";
}

$emailBody .= "Message:\n" . $message . "\n";

$headers = [
    'From: Blessing Lynnwood Website <' . $from . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
];

// Mail servers may reject lines over 998 bytes, hence the wrap
$mailSent = mail($to, $subject, wordwrap($emailBody, 900), implode("\r\n", $headers), '-f' . $from);

if (!$mailSent) {
    respond(500, ['error' => 'Failed to send email']);
}
respond(200, ['success' => true, 'message' => 'Email sent successfully']);
