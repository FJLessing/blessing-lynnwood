<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit();
}

// Get the POST data
$json = file_get_contents('php://input');
$data = json_decode($json, true);

if (!$data) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON data']);
    exit();
}

// Validate required fields
$required_fields = ['name', 'email', 'message'];
$missing_fields = [];

foreach ($required_fields as $field) {
    if (empty($data[$field]) || trim($data[$field]) === '') {
        $missing_fields[] = $field;
    }
}

if (!empty($missing_fields)) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing required fields: ' . implode(', ', $missing_fields)]);
    exit();
}

// Validate email format
if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid email format']);
    exit();
}

// Sanitize input data
$name = htmlspecialchars(strip_tags(trim($data['name'])));
$email = htmlspecialchars(strip_tags(trim($data['email'])));
$phone = htmlspecialchars(strip_tags(trim($data['phone'] ?? '')));
$message = htmlspecialchars(strip_tags(trim($data['message'])));

// Booking enquiries (from the availability calendar) carry a type and a date range.
// Contact-form submissions omit them and behave exactly as before.
// Coerce to string first — a JSON array or object here would make trim() throw
$asString = function ($value) {
    return is_string($value) ? trim($value) : '';
};

$isBooking = $asString($data['type'] ?? '') === 'booking';
$checkIn = $asString($data['checkIn'] ?? '');
$checkOut = $asString($data['checkOut'] ?? '');

// Dates land in the email body, so accept nothing but a plain ISO calendar date
$isIsoDate = function ($value) {
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
        return false;
    }
    list($year, $month, $day) = array_map('intval', explode('-', $value));
    return checkdate($month, $day, $year);
};

foreach (['checkIn' => $checkIn, 'checkOut' => $checkOut] as $field => $value) {
    if ($value !== '' && !$isIsoDate($value)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid date format for ' . $field . ', expected YYYY-MM-DD']);
        exit();
    }
}

$nights = null;
if ($checkIn !== '' && $checkOut !== '') {
    $nights = (int) round(
        (strtotime($checkOut) - strtotime($checkIn)) / 86400
    );
    if ($nights <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Check-out must be after check-in']);
        exit();
    }
}

// Email configuration
$to = 'divl@icon.co.za'; // Replace with actual recipient email
$subject = $isBooking
    ? 'New Booking Enquiry from Blessing Lynnwood'
    : 'New Contact Form Submission from Blessing Lynnwood';

// Create email body
$emailBody = $isBooking
    ? "You have received a new booking enquiry:\n\n"
    : "You have received a new contact form submission:\n\n";
$emailBody .= "Name: " . $name . "\n";
$emailBody .= "Email: " . $email . "\n";
$emailBody .= "Phone: " . ($phone ? $phone : 'Not provided') . "\n";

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

// Strip line breaks before interpolating into headers, otherwise a CRLF in the
// name or email lets a submitter append arbitrary headers
$headerName = str_replace(["\r", "\n"], ' ', $name);
$headerEmail = str_replace(["\r", "\n"], '', $email);

// Email headers
$headers = [
    'From: ' . $headerName . ' <' . $headerEmail . '>',
    'Reply-To: ' . $headerEmail,
    'X-Mailer: PHP/' . phpversion(),
    'Content-Type: text/plain; charset=UTF-8'
];

// Send email using PHP's mail() function
$mailSent = mail($to, $subject, $emailBody, implode("\r\n", $headers));

if ($mailSent) {
    http_response_code(200);
    echo json_encode(['success' => true, 'message' => 'Email sent successfully']);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to send email']);
}
?>
