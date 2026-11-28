<?php
declare(strict_types=1);

/*
 * SAMLINC SMART SOLUTIONS contact handler.
 * Settings live in contact-config.php (recipient, optional SMTP login).
 * The website JavaScript gets a JSON reply (no page reload). A plain browser
 * form post is redirected back to the contact section instead.
 */
ini_set('display_errors', '0');          // never print PHP warnings into the reply
error_reporting(E_ALL);
date_default_timezone_set('Africa/Nairobi');

$defaults = [
    'recipient' => 'info@samlincsmartsolutions.co.ke',
    'debug'     => false,
    'smtp'      => [
        'enabled' => false, 'host' => '', 'port' => 465, 'secure' => 'ssl',
        'username' => '', 'password' => '', 'verify_ssl' => true,
    ],
];
$cfg = $defaults;
$cfgFile = __DIR__ . '/contact-config.php';
if (is_file($cfgFile)) {
    $loaded = include $cfgFile;
    if (is_array($loaded)) {
        $cfg = array_replace($defaults, $loaded);
        $cfg['smtp'] = array_replace($defaults['smtp'], (array)($loaded['smtp'] ?? []));
    }
}

$wantsJson = isset($_SERVER['HTTP_ACCEPT']) && stripos((string)$_SERVER['HTTP_ACCEPT'], 'application/json') !== false;

// The domain the visitor is on, used for the "From" address of the fallback mail().
$host = strtolower((string)($_SERVER['HTTP_HOST'] ?? 'localhost'));
$host = preg_replace('/:\d+$/', '', $host) ?? $host;
$host = preg_replace('/^www\./', '', $host) ?? $host;
if (!preg_match('/^[a-z0-9.-]+$/', $host)) { $host = 'localhost'; }

function logProblem(string $reason): void {
    @file_put_contents(__DIR__ . '/contact-errors.log', '[' . date('Y-m-d H:i:s') . '] ' . $reason . "\n", FILE_APPEND | LOCK_EX);
}

function finish(bool $ok, string $message = '', string $detail = '', array $errors = []): void {
    global $wantsJson, $cfg;
    if ($wantsJson) {
        header('Content-Type: application/json; charset=UTF-8');
        $out = ['ok' => $ok, 'message' => $message];
        if ($errors) { $out['errors'] = $errors; }
        if (!$ok && !empty($cfg['debug']) && $detail !== '') { $out['detail'] = $detail; }
        echo json_encode($out);
        exit;
    }
    header('Location: /?' . ($ok ? 'sent' : 'error') . '=1#contact', true, 303);
    exit;
}

function textLength(string $value): int {
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function encodeHeader(string $value): string {
    return '=?UTF-8?B?' . base64_encode($value) . '?=';
}

/* ---- Minimal SMTP client (SSL on 465, or STARTTLS on 587) ---- */
function smtpRead($fp): array {
    $text = ''; $code = 0;
    while (($line = fgets($fp, 1024)) !== false) {
        $text .= $line;
        $code = (int)substr($line, 0, 3);
        if (strlen($line) < 4 || $line[3] === ' ') { break; }
    }
    return [$code, trim($text)];
}
function smtpCmd($fp, string $cmd, array $okCodes): string {
    if ($cmd !== '') { fwrite($fp, $cmd . "\r\n"); }
    [$code, $text] = smtpRead($fp);
    if (!in_array($code, $okCodes, true)) {
        throw new RuntimeException('SMTP said: ' . ($text !== '' ? $text : 'no reply'));
    }
    return $text;
}
function smtpSend(array $s, string $to, string $subject, string $body, string $replyTo, string $fromName): void {
    $secure = $s['secure'];
    $ctx = stream_context_create(['ssl' => [
        'verify_peer' => (bool)$s['verify_ssl'], 'verify_peer_name' => (bool)$s['verify_ssl'],
        'peer_name' => $s['host'], 'SNI_enabled' => true,
    ]]);
    $scheme = $secure === 'ssl' ? 'ssl://' : 'tcp://';
    $fp = @stream_socket_client($scheme . $s['host'] . ':' . $s['port'], $errno, $errstr, 12, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) { throw new RuntimeException("Could not connect to mail server ({$errno} {$errstr})"); }
    stream_set_timeout($fp, 12);
    try {
        smtpCmd($fp, '', [220]);
        $ehlo = 'EHLO ' . (preg_replace('/[^a-z0-9.-]/i', '', (string)($_SERVER['SERVER_NAME'] ?? 'localhost')) ?: 'localhost');
        smtpCmd($fp, $ehlo, [250]);
        if ($secure === 'tls') {
            smtpCmd($fp, 'STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                throw new RuntimeException('Could not start TLS with the mail server');
            }
            smtpCmd($fp, $ehlo, [250]);
        }
        if ($s['username'] !== '') {
            smtpCmd($fp, 'AUTH LOGIN', [334]);
            smtpCmd($fp, base64_encode($s['username']), [334]);
            smtpCmd($fp, base64_encode($s['password']), [235]);
        }
        $from = $s['username'] !== '' ? $s['username'] : $to;
        smtpCmd($fp, 'MAIL FROM:<' . $from . '>', [250]);
        smtpCmd($fp, 'RCPT TO:<' . $to . '>', [250, 251]);
        smtpCmd($fp, 'DATA', [354]);
        $msg = 'Date: ' . date('r') . "\r\n"
             . 'From: ' . encodeHeader($fromName) . ' <' . $from . ">\r\n"
             . 'To: <' . $to . ">\r\n"
             . 'Reply-To: ' . $replyTo . "\r\n"
             . 'Subject: ' . encodeHeader($subject) . "\r\n"
             . 'Message-ID: <' . bin2hex(random_bytes(8)) . '@' . ($s['host'] ?: 'localhost') . ">\r\n"
             . "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
             . chunk_split(base64_encode($body));
        fwrite($fp, $msg . "\r\n.\r\n");
        [$code, $text] = smtpRead($fp);
        if ($code !== 250) { throw new RuntimeException('SMTP rejected the message: ' . $text); }
        @fwrite($fp, "QUIT\r\n");
    } finally {
        @fclose($fp);
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Location: /', true, 303);
    exit;
}

// Spam trap: the hidden field must stay empty. (Named hp_field so browsers do not autofill it.)
if (!empty($_POST['hp_field'] ?? '')) {
    finish(true);
}
// Bots submit instantly. The page measures how long the visitor took (in its own clock).
$elapsed = $_POST['_e'] ?? '';
if ($elapsed !== '' && is_numeric($elapsed) && (float)$elapsed < 2) {
    finish(true);
}

$name     = trim((string)($_POST['name'] ?? ''));
$phone    = trim((string)($_POST['phone'] ?? ''));
$email    = trim((string)($_POST['email'] ?? ''));
$interest = trim((string)($_POST['interest'] ?? ''));
$message  = trim((string)($_POST['message'] ?? ''));
$phoneDigits = preg_replace('/\D+/', '', $phone) ?? '';

$allowedInterests = [
    'Mobile Phones', 'Phone Accessories', 'Electronics', 'Solar Products',
    'Everyday Essentials', 'Flexible Payment Options', 'General Enquiry'
];
$errors = [];
if ($name === '' || textLength($name) < 2 || textLength($name) > 80) { $errors['name'] = 'Please enter your name.'; }
$cleanPhone = preg_replace('/[^\d+]/', '', $phone) ?? '';
if ($phone === '') {
    $errors['phone'] = 'Please enter your phone number.';
} elseif (preg_match('/[^\d\s+()\-]/', $phone) || textLength($phone) > 25
    || !(preg_match('/^(?:\+?254|0)[17]\d{8}$/', $cleanPhone) || preg_match('/^\+\d{9,14}$/', $cleanPhone))) {
    $errors['phone'] = 'Enter a valid phone number, for example 0712 345 678 or +254 712 345 678.';
}
if ($email !== '' && (textLength($email) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL))) {
    $errors['email'] = 'Enter a valid email like name@example.com, or leave it blank.';
}
if (!in_array($interest, $allowedInterests, true)) { $errors['interest'] = 'Please choose what you need help with.'; }
if ($message === '' || textLength($message) < 5 || textLength($message) > 2000) { $errors['message'] = 'Please type your message (at least a few words).'; }
if ($errors) {
    finish(false, 'Please fix the highlighted fields.', '', $errors);
}

$safeName  = str_replace(["\r", "\n"], ' ', $name);
$safePhone = str_replace(["\r", "\n"], ' ', $phone);
$safeEmail = str_replace(["\r", "\n"], '', $email);

$subject = 'Website enquiry: ' . $interest . ' (' . $safeName . ')';
$body = "A new enquiry was sent through the website.\n\n"
      . "Name: {$safeName}\n"
      . "Phone: {$safePhone}\n"
      . "Email: " . ($safeEmail !== '' ? $safeEmail : 'Not provided') . "\n"
      . "Interested in: {$interest}\n\n"
      . "Message:\n{$message}\n\n"
      . "Reply on WhatsApp: https://wa.me/" . (str_starts_with($phoneDigits, '0') ? '254' . substr($phoneDigits, 1) : $phoneDigits) . "\n";

$recipient = (string)$cfg['recipient'];
$replyTo   = $safeEmail !== '' ? $safeEmail : $recipient;
$sent = false; $detail = '';

// 1) Authenticated SMTP, the most reliable route (switch it on in contact-config.php).
if (!empty($cfg['smtp']['enabled'])) {
    try {
        smtpSend($cfg['smtp'], $recipient, $subject, $body, $replyTo, 'SAMLINC Website');
        $sent = true;
    } catch (Throwable $e) {
        $detail = $e->getMessage();
        logProblem('SMTP failed: ' . $detail);
    }
}

// 2) Plain PHP mail() as the fallback.
if (!$sent) {
    $from = 'info@' . $host;
    $headers = [
        'From: ' . encodeHeader('SAMLINC Website') . ' <' . $from . '>',
        'Reply-To: ' . $replyTo,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
    ];
    $sent = function_exists('mail')
        && @mail($recipient, encodeHeader($subject), $body, implode("\r\n", $headers), '-f' . $from);
    if (!$sent) {
        $detail = ($detail !== '' ? $detail . ' | ' : '') . 'PHP mail() is unavailable or returned false';
        logProblem('mail() failed: ' . $detail);
    }
}

finish($sent, $sent ? '' : 'We could not send your message right now.', $detail);
