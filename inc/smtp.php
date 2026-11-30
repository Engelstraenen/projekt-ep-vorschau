<?php
/**
 * Schlanker SMTP-Versand für das Kontaktformular (STARTTLS oder SMTPS).
 * Zugangsdaten stehen nicht hier, sondern in einer Konfigurationsdatei außerhalb des Webroots.
 */
declare(strict_types=1);

function projektex_smtp_config(): ?array {
  $candidates = [];
  $doc = (string)($_SERVER['DOCUMENT_ROOT'] ?? '');
  if ($doc !== '') {
    $candidates[] = rtrim(dirname($doc), '/') . '/projektex-smtp.php';
  }
  $webroot = dirname(__DIR__);
  $candidates[] = dirname($webroot) . '/projektex-smtp.php';
  if ($doc !== '') {
    $candidates[] = rtrim($doc, '/') . '/.smtp-private/projektex-smtp.php';
  }
  $candidates[] = $webroot . '/.smtp-private/projektex-smtp.php';
  foreach (array_unique($candidates) as $path) {
    if (!is_readable($path)) continue;
    $cfg = include $path;
    if (!is_array($cfg)) continue;
    if (empty($cfg['host']) || empty($cfg['user']) || empty($cfg['pass'])) continue;
    return $cfg;
  }
  return null;
}

/** @param list<string> $codes */
function projektex_smtp_send(array $cfg, string $to, string $from, string $replyTo, string $subject, string $body, array &$codes = []): bool {
  $codes = [];
  $host = (string)($cfg['host'] ?? 'smtp.ionos.de');
  $port = (int)($cfg['port'] ?? 587);
  $secure = (string)($cfg['secure'] ?? ($port === 465 ? 'smtps' : 'starttls'));
  $user = (string)$cfg['user'];
  $pass = (string)$cfg['pass'];
  $timeout = 20;
  $ctx = stream_context_create([
    'ssl' => [
      'verify_peer' => true,
      'verify_peer_name' => true,
      'peer_name' => $host,
      'allow_self_signed' => false,
    ],
  ]);
  if ($secure === 'none') {
    $ctx = stream_context_create([]);
  }
  $target = ($secure === 'smtps' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
  $fp = @stream_socket_client($target, $errno, $errstr, $timeout, STREAM_CLIENT_CONNECT, $ctx);
  if (!$fp) return false;
  stream_set_timeout($fp, $timeout);

  $ok = false;
  try {
    if (projektex_smtp_expect($fp, 220, $codes) === null) return false;
    $ehlo = 'EHLO projektex.de';
    if (!projektex_smtp_cmd($fp, $ehlo, 250, $codes)) return false;
    if ($secure === 'starttls') {
      if (!projektex_smtp_cmd($fp, 'STARTTLS', 220, $codes)) return false;
      $crypto = STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT;
      if (defined('STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT')) {
        $crypto |= STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT;
      }
      if (!@stream_socket_enable_crypto($fp, true, $crypto)) return false;
      if (!projektex_smtp_cmd($fp, $ehlo, 250, $codes)) return false;
    }
    if (!projektex_smtp_cmd($fp, 'AUTH LOGIN', 334, $codes)) return false;
    if (!projektex_smtp_cmd($fp, base64_encode($user), 334, $codes)) return false;
    if (!projektex_smtp_cmd($fp, base64_encode($pass), 235, $codes)) return false;
    if (!projektex_smtp_cmd($fp, 'MAIL FROM:<' . $from . '>', 250, $codes)) return false;
    if (!projektex_smtp_cmd($fp, 'RCPT TO:<' . $to . '>', 250, $codes)) return false;
    if (!projektex_smtp_cmd($fp, 'DATA', 354, $codes)) return false;
    $date = gmdate('D, d M Y H:i:s') . ' +0000';
    $msgid = '<' . bin2hex(random_bytes(12)) . '@projektex.de>';
    $payload = 'From: PROJEKT EX Website <' . $from . ">\r\n"
      . 'To: <' . $to . ">\r\n"
      . 'Reply-To: ' . $replyTo . "\r\n"
      . 'Subject: ' . $subject . "\r\n"
      . "MIME-Version: 1.0\r\n"
      . "Content-Type: text/plain; charset=UTF-8\r\n"
      . "Content-Transfer-Encoding: 8bit\r\n"
      . 'Date: ' . $date . "\r\n"
      . 'Message-ID: ' . $msgid . "\r\n"
      . "X-Mailer: projektex-kontakt\r\n"
      . "\r\n"
      . $body;
    $payload = preg_replace("/\r\n|\n|\r/", "\r\n", $payload) ?? $payload;
    $payload = preg_replace("/^\./m", '..', $payload) ?? $payload;
    fwrite($fp, $payload . "\r\n.\r\n");
    if (projektex_smtp_expect($fp, 250, $codes) === null) return false;
    projektex_smtp_cmd($fp, 'QUIT', 221, $codes);
    $ok = true;
  } finally {
    fclose($fp);
  }
  return $ok;
}

/** @param list<string> $codes */
function projektex_smtp_cmd($fp, string $line, int $expect, array &$codes): bool {
  fwrite($fp, $line . "\r\n");
  return projektex_smtp_expect($fp, $expect, $codes) !== null;
}

/** @param list<string> $codes */
function projektex_smtp_expect($fp, int $expect, array &$codes): ?string {
  $last = null;
  while (true) {
    $line = fgets($fp, 2048);
    if ($line === false) return null;
    $line = rtrim($line, "\r\n");
    if (!preg_match('/^(\d{3})([ -])(.*)$/', $line, $m)) return null;
    $code = (int)$m[1];
    $codes[] = (string)$code;
    $last = $line;
    if ($m[2] === ' ') {
      return $code === $expect ? $last : null;
    }
  }
}
