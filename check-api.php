<?php
/**
 * PROJEKT EX – Website-Check: Schnittstelle für /check/ (IONOS Webhosting, PHP 8.x)
 * POST url=<Adresse>[&teil=seite|psi]  ->  JSON. Prüflogik: inc/site-check.php
 * - nur POST, Herkunftsprüfung (gleiche Domain), Rate-Limit je IP (10 Prüfungen/Stunde, nur Hash der IP), globales Limit
 * - keine Speicherung von Adressen, Seiteninhalten oder Ergebnissen; nur ein Zähler ohne Personenbezug (Anzahl pro Tag und Punktebereich)
 * - Nutzereingaben werden nie als HTML ausgegeben, die Antwort ist reines JSON
 */
declare(strict_types=1);

const SC_MAX_PRO_STUNDE = 10;
const SC_MAX_PSI_PRO_STUNDE = 10;
const SC_MAX_GLOBAL_PRO_STUNDE = 400;

date_default_timezone_set('Europe/Berlin');
ini_set('display_errors', '0');
ini_set('log_errors', '1');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');

const SC_MELDUNG = [
  'adresse'  => 'Diese Adresse konnten wir nicht lesen. Bitte geben Sie sie so ein, wie sie im Browser steht, zum Beispiel www.ihr-betrieb.de.',
  'schema'   => 'Es werden nur Webadressen mit http oder https geprüft.',
  'port'     => 'Es werden nur normale Webadressen geprüft (Port 80 oder 443).',
  'intern'   => 'Diese Adresse darf nicht geprüft werden.',
  'dns'      => 'Diese Adresse haben wir nicht gefunden. Bitte prüfen Sie die Schreibweise.',
  'zeit'     => 'Die Seite hat nicht rechtzeitig geantwortet (wir warten höchstens 8 Sekunden). Das ist selbst ein Befund: Besucher warten meist nicht so lange.',
  'verbindung' => 'Wir konnten keine Verbindung zur Seite aufbauen. Ist sie gerade erreichbar?',
  'weiterleitungen' => 'Die Seite leitet mehr als dreimal weiter. Das ist zu viel, wir haben die Prüfung abgebrochen.',
  'ziel'     => 'Die Seite leitet auf ein Ziel weiter, das wir nicht prüfen dürfen.',
  'status'   => 'Die Seite antwortet mit einem Fehler. Manche Server blockieren automatische Prüfungen. Dann kann dieser Check nichts sehen.',
  'zertifikat' => 'Das Sicherheitszertifikat dieser Seite ist abgelaufen oder ungültig. Besucher sehen in ihrem Browser eine rote Warnseite und gehen meist wieder. Das sollte der Hoster oder Webmaster schnell erneuern. Der Rest der Seite lässt sich so nicht beurteilen.',
  'schutz'   => 'Die Seite zeigt unserem Programm statt der Startseite eine Schutzseite (Bot-Schutz oder Warteseite). So können wir sie nicht beurteilen. Ihre Besucher sehen in der Regel die richtige Seite.',
  'kein_html' => 'Unter dieser Adresse liegt keine Webseite, sondern eine andere Datei.',
  'rate'     => 'Sie haben in der letzten Stunde schon mehrere Seiten geprüft. Bitte versuchen Sie es später noch einmal.',
  'zu_viel'  => 'Gerade sind sehr viele Prüfungen unterwegs. Bitte versuchen Sie es in ein paar Minuten noch einmal.',
  'herkunft' => 'Die Anfrage kam nicht von dieser Seite.',
  'methode'  => 'Nur POST.',
  'psi'      => 'Der Google-PageSpeed-Test ist gerade nicht verfügbar.',
  'limit'    => 'Der Google-PageSpeed-Test ist gerade ausgelastet.',
];

function sc_antwort(int $code, array $daten): never {
  http_response_code($code);
  echo json_encode($daten, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
  exit;
}
function sc_fehler(int $code, string $art, array $extra = []): never {
  sc_antwort($code, ['ok' => false, 'fehler' => $art, 'meldung' => SC_MELDUNG[$art] ?? 'Die Prüfung ist fehlgeschlagen.'] + $extra);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { header('Allow: POST'); sc_fehler(405, 'methode'); }
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 2000) sc_fehler(413, 'adresse');

// Herkunft: Browser-Anfragen müssen von derselben Domain kommen
$sfs = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($sfs !== '' && $sfs !== 'same-origin') sc_fehler(403, 'herkunft');
$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$oHost = strtolower((string)(parse_url($origin, PHP_URL_HOST) ?: ''));
$sHost = strtolower(preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? '')) ?? '');
if ($oHost === '' || $sHost === '' || $oHost !== $sHost) sc_fehler(403, 'herkunft');

require_once __DIR__ . '/inc/site-check.php';

$url = $_POST['url'] ?? '';
if (!is_string($url)) sc_fehler(400, 'adresse');
$teil = $_POST['teil'] ?? 'seite';
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');

// Offensichtlich ungültige Adressen sofort abweisen (kostet keinen Abruf und zählt nicht ins Limit)
$pu = sc_parse_url($url, true);
if (!$pu['ok']) sc_fehler(400, (string)($pu['fehler'] ?? 'adresse'));

$warten = 0;
if (!sc_rate('alle', 'global', SC_MAX_GLOBAL_PRO_STUNDE, $warten)) { header('Retry-After: ' . $warten); sc_fehler(503, 'zu_viel', ['warten' => $warten]); }

if ($teil === 'psi') {
  if (!sc_rate('psi', $ip, SC_MAX_PSI_PRO_STUNDE, $warten)) { header('Retry-After: ' . $warten); sc_fehler(429, 'rate', ['warten' => $warten]); }
  $r = sc_psi($url);
  if (!$r['ok']) sc_fehler(200, $r['fehler'] === 'limit' ? 'limit' : 'psi');
  sc_antwort(200, $r);
}

if (!sc_rate('seite', $ip, SC_MAX_PRO_STUNDE, $warten)) { header('Retry-After: ' . $warten); sc_fehler(429, 'rate', ['warten' => $warten]); }
$r = sc_pruefen($url);
if (!$r['ok']) {
  $art = (string)$r['fehler'];
  $code = in_array($art, ['adresse', 'schema', 'port', 'intern', 'dns'], true) ? 400 : 502;
  sc_fehler($code, isset(SC_MELDUNG[$art]) ? $art : 'verbindung', isset($r['status']) ? ['status' => (int)$r['status']] : []);
}
sc_zaehle((int)$r['score']);
sc_antwort(200, $r);
