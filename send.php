<?php
/**
 * Kontaktný formulár → e-mail na Exohosting (PHP mail).
 * Cieľ: roko@roko-tt.sk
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

$to = 'roko@roko-tt.sk';
$subject = 'Správa z webu ROKO';
$body = "Nová správa z kontaktného formulára na webe.\n\n"
    . "E-mail odosielateľa: {$email}\n\n"
    . "Správa:\n{$message}\n";

$safeReply = str_replace(array("\r", "\n"), '', $email);
$headers = implode("\r\n", array(
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'From: ROKO web <roko@roko-tt.sk>',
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
