<?php
/**
 * Kontaktný formulár → e-mail na Exohosting (PHP mail).
 * Cieľ: office@roko-tt.sk
 */
header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Allow: POST, OPTIONS');
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(array('ok' => false, 'error' => 'method'));
    exit;
}

$raw = file_get_contents('php://input');
$data = array();
if (is_string($raw) && $raw !== '') {
    $trim = ltrim($raw);
    if (isset($trim[0]) && $trim[0] === '{') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            $data = $decoded;
        }
    }
}
if (!$data) {
    $data = $_POST;
}

$email = isset($data['email']) ? trim((string) $data['email']) : '';
$message = isset($data['message']) ? trim((string) $data['message']) : '';
$name = isset($data['name']) ? trim((string) $data['name']) : '';
$phone = isset($data['phone']) ? trim((string) $data['phone']) : '';
$source = isset($data['source']) ? trim((string) $data['source']) : '';
$gdpr = !empty($data['gdpr']);
$honeypot = isset($data['company']) ? trim((string) $data['company']) : '';

if ($honeypot !== '') {
    echo json_encode(array('ok' => true));
    exit;
}

if (!$gdpr) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'gdpr'));
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'email'));
    exit;
}

$msgLen = function_exists('mb_strlen') ? mb_strlen($message, 'UTF-8') : strlen($message);
if ($message === '' || $msgLen < 2 || $msgLen > 5000) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'message'));
    exit;
}

$name = str_replace(array("\r", "\n"), '', $name);
$phone = str_replace(array("\r", "\n"), '', $phone);
$nameLen = function_exists('mb_strlen') ? mb_strlen($name, 'UTF-8') : strlen($name);
if ($nameLen > 120) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'name'));
    exit;
}
if ($phone !== '' && (!preg_match('/^[0-9+()\\/ .-]{6,40}$/', $phone))) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'phone'));
    exit;
}

$fromKlima = $source === 'klimatizacia';
if ($fromKlima && $name === '') {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'name'));
    exit;
}

$to = 'office@roko-tt.sk';
$subject = $fromKlima ? 'Formulár - klimatizácia' : 'Správa z webu ROKO';
$body = $fromKlima
    ? "Nová správa z formulára klimatizácie.\n\n"
    : "Nová správa z kontaktného formulára na webe.\n\n";
if ($name !== '') {
    $body .= "Meno: {$name}\n";
}
$body .= "E-mail odosielateľa: {$email}\n";
if ($phone !== '') {
    $body .= "Telefón: {$phone}\n";
}
$body .= "\nSpráva:\n{$message}\n";

$safeReply = str_replace(array("\r", "\n"), '', $email);
$headers = implode("\r\n", array(
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'From: ROKO web <office@roko-tt.sk>',
    'Reply-To: ' . $safeReply,
    'X-Mailer: ROKO-site',
));

$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
$ok = @mail($to, $encodedSubject, $body, $headers);

if (!$ok) {
    http_response_code(500);
    echo json_encode(array('ok' => false, 'error' => 'mail'));
    exit;
}

echo json_encode(array('ok' => true));
