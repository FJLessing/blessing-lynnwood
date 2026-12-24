<?php
ini_set('display_errors', '0');

// Only the production site and staging mirror are allowed to embed this feed.
$allowed_origins = [
    'https://myblessing.co.za',
    'https://blessing.fjlessing.co.za',
];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowed_origins, true)) {
    header("Access-Control-Allow-Origin: $origin");
}
header('Vary: Origin');
header('Access-Control-Allow-Methods: GET');

function fail(string $reason): void
{
    error_log('Booking calendar: ' . $reason);
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Error fetching calendar data.';
    exit;
}

// Public on purpose, it only exposes booked dates
$ical_url = 'https://ical.booking.com/v1/export?t=bce33ae3-cf7b-41a8-85aa-36334991ad1b';

$cache_file = sys_get_temp_dir() . '/blessing_ical_' . hash('sha256', $ical_url) . '.ics';
$cache_time = 3600;
$retry_time = 300;

header('Content-Type: text/calendar; charset=utf-8');

if (is_file($cache_file) && time() - filemtime($cache_file) < $cache_time) {
    readfile($cache_file);
    exit;
}

$ch = curl_init($ical_url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_MAXREDIRS => 3,
    CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2,
    CURLOPT_USERAGENT => 'GuesthouseWebsite/1.0',
]);
$data = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);

// Booking.com can answer 200 with an HTML error page, so check the content too
if ($http_code === 200 && is_string($data) && strpos(ltrim($data), 'BEGIN:VCALENDAR') === 0) {
    // rename() is atomic, so a concurrent request never reads a half-written file
    $temp_file = @tempnam(sys_get_temp_dir(), 'blessing_ical_');
    if ($temp_file !== false) {
        file_put_contents($temp_file, $data);
        rename($temp_file, $cache_file);
    }
    echo $data;
    exit;
}

$reason = "fetch failed (HTTP $http_code) " . curl_error($ch);
if (!is_file($cache_file)) {
    fail($reason);
}

// Serve the stale copy, and hold off retrying so an outage doesn't stall every request
error_log('Booking calendar: serving stale cache, ' . $reason);
touch($cache_file, time() - $cache_time + $retry_time);
readfile($cache_file);
