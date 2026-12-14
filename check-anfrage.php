<?php
/**
 * PROJEKT EX – Rückrufbitte von der Check-Seite (/check/) (IONOS Webhosting, PHP 8.x)
 * Gleiches Muster wie kontakt.php: SMTP-Versand über inc/smtp.php, Konfiguration außerhalb des Webroots.
 * - nur POST, Herkunftsprüfung, Honeypot, Mindest-Ausfüllzeit, Rate-Limit (IP nur als Hash, 1 h),
 *   Längenbegrenzung, Header-Injection-Schutz, keine Ausgabe von Nutzereingaben, nur Text-Felder
 * - Herkunft aus dem Mail-Link (ref, utm_*) kommt als versteckte Felder mit und steht in der Anfrage-Mail
 * - Weiterleitung nach /check/?danke=1 (zählbare Erfolgsseite); Fehler nach /check/?fehler=...
 */
declare(strict_types=1);

const TO       = 'kontakt@projektex.de';
const FROM     = 'anfragen@projektex.de';
const HOSTS    = ['projektex.de', 'www.projektex.de', 'test.projektex.de'];
const MIN_SECS = 4;
const MAX_PER_HOUR = 5;
const WUNSCHZEIT = ['flexibel', 'vormittags', 'mittags', 'nachmittags', 'spaeter-nachmittag'];
const WUNSCHZEIT_TEXT = [
  'flexibel' => 'egal, ganztägig',
  'vormittags' => 'vormittags (9–12 Uhr)',
  'mittags' => 'mittags (12–14 Uhr)',
  'nachmittags' => 'nachmittags (14–17 Uhr)',
  'spaeter-nachmittag' => 'späterer Nachmittag (17–19 Uhr)',
];
const TRACK_KEYS = ['ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

date_default_timezone_set('Europe/Berlin');
ini_set('display_errors', '0');
ini_set('log_errors', '1');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

function field(string $k): string { $v = $_POST[$k] ?? ''; return is_string($v) ? $v : ''; }
function clean(string $v, int $max): string {
  if (!mb_check_encoding($v, 'UTF-8')) return '';
  $v = trim(str_replace("\0", '', $v));
  return mb_substr($v, 0, $max);
}
/** Herkunftswerte: nur harmlose Zeichen, sonst leer */
function track(string $v): string {
  $v = clean($v, 80);
  return preg_match('/^[A-Za-z0-9._~+\-]{1,80}$/', $v) ? $v : '';
}
/** Weiterleitung zurück auf die Check-Seite; Herkunft bleibt in der URL (für spätere Auswertung) */
function back(string $state, array $track = []): never {
  $q = [$state];
  foreach ($track as $k => $v) { if ($v !== '') $q[] = rawurlencode($k) . '=' . rawurlencode($v); }
  header('Location: /check/?' . implode('&', $q) . ($state === 'danke=1' ? '' : '#anfrage'), true, 303);
  exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); header('Allow: POST'); exit; }
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 10000) { http_response_code(413); exit; }

$tr = [];
foreach (TRACK_KEYS as $k) { $tr[$k] = track(field($k)); }

$sfs = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($sfs !== '' && $sfs !== 'same-origin') back('fehler=herkunft', $tr);
$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = parse_url($origin, PHP_URL_HOST) ?: '';
if (!in_array($host, HOSTS, true)) back('fehler=herkunft', $tr);

// Honeypot und Zeitfalle: Bots bekommen eine neutrale Erfolgsmeldung
if (field('c_hp') !== '') back('danke=1', $tr);
$ts = (int)field('ts');
if ($ts <= 0 || (time() - $ts) < MIN_SECS || (time() - $ts) > 86400) back('danke=1', $tr);

// Rate-Limit (gleiche Ablage wie kontakt.php, eigener Schlüssel)
$dir = rtrim(sys_get_temp_dir(), '/') . '/ep-ratelimit';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$saltFile = $dir . '/.salt';
if (!is_file($saltFile)) { @file_put_contents($saltFile, bin2hex(random_bytes(32)), LOCK_EX); @chmod($saltFile, 0600); }
$salt = (string)@file_get_contents($saltFile);
if ($salt === '') $salt = __FILE__ . php_uname('n');
$key = $dir . '/check-' . hash_hmac('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . date('Y-m-d-H'), $salt);
$count = is_file($key) ? (int)file_get_contents($key) : 0;
if ($count >= MAX_PER_HOUR) { http_response_code(429); back('fehler=rate', $tr); }
@file_put_contents($key, (string)($count + 1), LOCK_EX);
foreach (glob($dir . '/check-*') ?: [] as $f) { if (filemtime($f) < time() - 3600) @unlink($f); }

// Eingaben
$name    = clean(field('name'), 100);
$betrieb = clean(field('betrieb'), 150);
$telefon = clean(field('telefon'), 30);
$webseite = clean(field('webseite'), 200);
$wz      = clean(field('wunschzeit'), 30);
if (!in_array($wz, WUNSCHZEIT, true)) $wz = 'flexibel';
$einwilligung = field('einwilligung') === 'ja';

if ($name === '' || mb_strlen($betrieb) < 2) back('fehler=eingabe', $tr);
if (!preg_match('/^[0-9 +().\/\-]{6,30}$/', $telefon) || preg_match_all('/\d/', $telefon) < 6) back('fehler=telefon', $tr);
if (!$einwilligung) back('fehler=einwilligung', $tr);
$einzeilig = $name . $betrieb . $telefon . $webseite . implode('', $tr);
if (preg_match('/[\r\n]/', $einzeilig)) back('fehler=eingabe', $tr);
if ($webseite !== '' && !preg_match('~^(https?://)?[\p{L}\p{N}][\p{L}\p{N}.\-]*\.[\p{L}]{2,}([/?#][^\s]*)?$~u', $webseite)) $webseite = '';

$subject = '=?UTF-8?B?' . base64_encode('Rückrufbitte Website-Check: ' . $betrieb) . '?=';
$body = "Neue Rückrufbitte von der Check-Seite (projektex.de/check)\n\n"
      . "Name: $name\nBetrieb: $betrieb\nTelefon: $telefon\nWebsite: " . ($webseite !== '' ? $webseite : '(keine Angabe)') . "\n"
      . 'Wunschzeit: ' . WUNSCHZEIT_TEXT[$wz] . "\n"
      . 'Einwilligung (Datenschutz, Rückruf): ja, ' . date('d.m.Y H:i') . " Uhr\n\n"
      . "Herkunft (aus dem Link):\n"
      . 'ref: ' . ($tr['ref'] ?: '-') . "\n"
      . 'utm_source: ' . ($tr['utm_source'] ?: '-') . "\n"
      . 'utm_medium: ' . ($tr['utm_medium'] ?: '-') . "\n"
      . 'utm_campaign: ' . ($tr['utm_campaign'] ?: '-') . "\n"
      . 'utm_content: ' . ($tr['utm_content'] ?: '-') . "\n"
      . 'utm_term: ' . ($tr['utm_term'] ?: '-') . "\n";

require_once __DIR__ . '/inc/smtp.php';
$cfg = projektex_smtp_config();
$ok = false;
if (is_array($cfg)) {
  $cfgTo = (string)($cfg['to'] ?? TO);
  $cfgFrom = (string)($cfg['from'] ?? FROM);
  $codes = [];
  // Reply-To: die Anfrage kommt ohne E-Mail-Adresse, Antworten gehen ans Team-Postfach
  $ok = projektex_smtp_send($cfg, $cfgTo, $cfgFrom, $cfgTo, $subject, $body, $codes);
}
if ($ok) back('danke=1', $tr);
back('fehler=senden', $tr);
