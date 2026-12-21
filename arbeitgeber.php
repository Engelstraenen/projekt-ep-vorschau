<?php
/**
 * PROJEKT EX – Arbeitgeberformular /arbeitgeber/ (Personalvermittlung, alle Branchen).
 * Speichert Stellen-Steckbriefe und Provisions-/Datenschutzbestätigungen sicher außerhalb des Webroots.
 * Kein automatischer E-Mail-Versand. Keine Zugangsdaten in dieser Datei.
 */
declare(strict_types=1);

const AG_HOSTS     = ['projektex.de', 'www.projektex.de'];
const AG_MIN_SECS  = 4;
const AG_MAX_HOUR  = 5;
const AG_MAX_REQ   = 256 * 1024;
const AG_VERSIONEN = ['arbeitgeber-provision-10pct-2026-12-20'];
const AG_PROV_TEXT = 'Ich bestätige die Anfrage für eine direkte Personalvermittlung (keine Zeitarbeit) auf Erfolgsbasis zu 10 % des Bruttojahresgehalts zzgl. gesetzl. MwSt. (fällig bei Unterzeichnung des Arbeitsvertrags, 14 Tage Zahlungsziel; verbindliche Vereinbarung vor Vorstellung vollständiger Kandidatenprofile) und willige in die Verarbeitung meiner Angaben gemäß Datenschutzerklärung ein.';

const AG_BEREICHE = [
  'aerzte-medizin'   => 'Ärzte & Medizin',
  'pflege'           => 'Pflege',
  'steuer-finanzen'  => 'Steuerberatung & Finanzen',
  'fuehrung'         => 'Führung & Management',
  'recht'            => 'Recht & Kanzleien',
  'handwerk-technik' => 'Handwerk & Technik',
  'buero'            => 'Büro & Verwaltung',
  'logistik'         => 'Logistik & Lager',
  'verkauf'          => 'Verkauf & Handel',
  'weitere'          => 'Weitere Branchen',
];

const AG_UMKREIS     = ['10 km', '25 km', '50 km', '100 km', 'deutschlandweit', 'remote-hybrid'];
const AG_ARBEITSZEIT = ['Vollzeit', 'Teilzeit', 'Vollzeit oder Teilzeit'];

function ag_is_json(): bool {
  return strpos((string)($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false;
}

function ag_ende(bool $ok, int $status = 200, array $felder = [], string $meldung = '', string $code = '', string $id = ''): never {
  header('X-Content-Type-Options: nosniff');
  header('Cache-Control: no-store');
  if (ag_is_json()) {
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    $out = ['ok' => $ok];
    if ($id !== '') $out['id'] = $id;
    if ($meldung !== '') $out['meldung'] = $meldung;
    if ($felder) $out['felder'] = $felder;
    if ($code !== '') $out['code'] = $code;
    echo json_encode($out, JSON_UNESCAPED_UNICODE);
    exit;
  }
  $q = $ok ? 'ok=1' : ('fehler=' . rawurlencode($code ?: 'eingabe'));
  header('Location: /arbeitgeber/?' . $q, true, 303);
  exit;
}

function ag_field(string $k): string {
  $v = $_POST[$k] ?? '';
  if (!is_string($v)) ag_ende(false, 400, [], 'Ungültige Anfrage.', 'eingabe');
  return $v;
}

function ag_clean(string $s, int $max, bool $multiline = false): string {
  $s = str_replace("\0", '', $s);
  $s = $multiline ? preg_replace('/[^\P{C}\n\r\t]/u', '', $s) : preg_replace('/[\r\n\t\p{C}]+/u', ' ', $s);
  $s = trim((string)$s);
  return mb_substr($s, 0, $max, 'UTF-8');
}

function ag_csv_zelle(string $v): string {
  $v = str_replace(["\r\n", "\r", "\n"], ' ', $v);
  if ($v !== '' && strpbrk($v[0], "=+-@\t") !== false) $v = "'" . $v;
  return $v;
}

function ag_csv_anhaengen(string $datei, array $kopf, array $zeile): bool {
  $fh = @fopen($datei, 'ab');
  if (!$fh) return false;
  $ok = false;
  if (flock($fh, LOCK_EX)) {
    clearstatcache(true, $datei);
    $neu = filesize($datei) === 0;
    if ($neu) fputcsv($fh, $kopf, ';', '"', '', "\r\n");
    $ok = fputcsv($fh, array_map('ag_csv_zelle', array_map('strval', $zeile)), ';', '"', '', "\r\n") !== false;
    fflush($fh);
    flock($fh, LOCK_UN);
  }
  fclose($fh);
  @chmod($datei, 0600);
  return $ok;
}

function ag_datenordner(): ?string {
  $env = getenv('PEX_ARBEITGEBER_DATEN');
  if (is_string($env) && $env !== '') {
    $dir = rtrim($env, '/');
  } else {
    $doc = (string)($_SERVER['DOCUMENT_ROOT'] ?? '');
    $webroot = ($doc !== '' && is_dir($doc)) ? rtrim(realpath($doc) ?: $doc, '/') : rtrim(__DIR__, '/');
    $dir = dirname($webroot) . '/projektex-arbeitgeber';
  }
  foreach ([$dir, $dir . '/steckbriefe', $dir . '/ratelimit'] as $d) {
    if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) return null;
    @chmod($d, 0700);
  }
  $ht = $dir . '/.htaccess';
  if (!is_file($ht)) {
    @file_put_contents($ht, "# Ablage der Arbeitgeberdaten: kein Zugriff ueber das Web\n<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\n", LOCK_EX);
    @chmod($ht, 0600);
  }
  return is_writable($dir) ? $dir : null;
}

// ---------- 1. Schutz ----------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
  http_response_code(405);
  header('Allow: POST');
  exit;
}

$len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($len > AG_MAX_REQ || ($len > 0 && empty($_POST))) {
  ag_ende(false, 413, [], 'Die Anfrage ist zu groß.', 'gross');
}

$sfs = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($sfs !== '' && $sfs !== 'same-origin') {
  ag_ende(false, 403, [], 'Ungültige Herkunft.', 'origin');
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = parse_url($origin, PHP_URL_HOST) ?: '';
$erlaubt = AG_HOSTS;
$testHosts = getenv('PEX_TEST_HOSTS');
if (is_string($testHosts) && $testHosts !== '') {
  $erlaubt = array_merge($erlaubt, array_map('trim', explode(',', $testHosts)));
}
if (!in_array($host, $erlaubt, true)) {
  ag_ende(false, 403, [], 'Ungültige Herkunft.', 'origin');
}

// Honeypot & Zeitfalle
if (ag_field('website') !== '') ag_ende(true);
$ts = (int)ag_field('ts');
if ($ts <= 0 || (time() - $ts) < AG_MIN_SECS || (time() - $ts) > 86400) ag_ende(true);

$dir = ag_datenordner();
if ($dir === null) {
  error_log('arbeitgeber.php: Datenordner nicht beschreibbar');
  ag_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an kontakt@projektex.de.', 'speicher');
}

// Rate-Limit
$rl = $dir . '/ratelimit';
$saltFile = $rl . '/.salt';
if (!is_file($saltFile)) {
  @file_put_contents($saltFile, bin2hex(random_bytes(32)), LOCK_EX);
  @chmod($saltFile, 0600);
}
$salt = (string)@file_get_contents($saltFile);
if ($salt === '') $salt = __FILE__ . php_uname('n');
$key = $rl . '/' . hash_hmac('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . date('Y-m-d-H'), $salt);
$count = is_file($key) ? (int)file_get_contents($key) : 0;
if ($count >= AG_MAX_HOUR) {
  ag_ende(false, 429, [], 'Zu viele Einsendungen. Bitte versuchen Sie es in einer Stunde noch einmal.', 'rate');
}
@file_put_contents($key, (string)($count + 1), LOCK_EX);
@chmod($key, 0600);
foreach (glob($rl . '/*') ?: [] as $f) {
  if (filemtime($f) < time() - 7200) @unlink($f);
}

// ---------- 2. Prüfung ----------
$firma        = ag_clean(ag_field('firma'), 150);
$ansprech     = ag_clean(ag_field('ansprechpartner'), 100);
$kontakt      = ag_clean(ag_field('ansprechpartner_kontakt'), 200);
$titel        = ag_clean(ag_field('titel'), 160);
$bereich      = ag_clean(ag_field('bereich'), 40);
$ort          = ag_clean(ag_field('ort'), 100);
$umkreis      = ag_clean(ag_field('umkreis'), 30);
$arbeitszeit  = ag_clean(ag_field('arbeitszeit'), 40);
$startdatum   = ag_clean(ag_field('startdatum'), 60);
$azDetail     = ag_clean(ag_field('arbeitszeiten_schichten'), 200);
$aufgaben     = ag_clean(ag_field('taetigkeiten_detail'), 2000, true);
$muss         = ag_clean(ag_field('muss_kriterien'), 2000, true);
$kann         = ag_clean(ag_field('kann_kriterien'), 1500, true);
$gehaltVon    = preg_replace('/[^\d]/', '', ag_clean(ag_field('gehalt_von'), 15)) ?? '';
$gehaltBis    = preg_replace('/[^\d]/', '', ag_clean(ag_field('gehalt_bis'), 15)) ?? '';
$benefits     = ag_clean(ag_field('benefits'), 1500, true);
$sonstiges    = ag_clean(ag_field('sonstiges'), 2000, true);
$provOk       = ag_field('provision_zustimmung');
$version      = ag_clean(ag_field('provision_version'), 80);

$fehler = [];
if (mb_strlen($firma) < 2) $fehler['firma'] = 'Bitte geben Sie Ihr Unternehmen an.';
if (mb_strlen($ansprech) < 2) $fehler['ansprechpartner'] = 'Bitte geben Sie einen Ansprechpartner an.';
$istMail = (bool)filter_var($kontakt, FILTER_VALIDATE_EMAIL);
$istTel  = (bool)preg_match('/^[+\d][\d\s\/().-]{5,}$/', $kontakt) && strlen(preg_replace('/\D/', '', $kontakt) ?? '') >= 6;
if ($kontakt === '') $fehler['ansprechpartner_kontakt'] = 'Bitte geben Sie eine E-Mail-Adresse oder Telefonnummer an.';
elseif (!$istMail && !$istTel) $fehler['ansprechpartner_kontakt'] = 'Bitte geben Sie eine gültige E-Mail-Adresse oder Telefonnummer an.';
if (mb_strlen($titel) < 2) $fehler['titel'] = 'Bitte geben Sie einen Stellentitel an.';
if (!isset(AG_BEREICHE[$bereich])) $fehler['bereich'] = 'Bitte wählen Sie eine Branche.';
if (mb_strlen($ort) < 2) $fehler['ort'] = 'Bitte geben Sie den Einsatzort an.';
if ($umkreis !== '' && !in_array($umkreis, AG_UMKREIS, true)) $umkreis = '25 km';
if (!in_array($arbeitszeit, AG_ARBEITSZEIT, true)) $fehler['arbeitszeit'] = 'Bitte wählen Sie ein Arbeitszeitmodell.';
if (mb_strlen($aufgaben) < 5) $fehler['taetigkeiten_detail'] = 'Bitte beschreiben Sie kurz die wichtigsten Aufgaben.';
if (mb_strlen($muss) < 3) $fehler['muss_kriterien'] = 'Bitte nennen Sie die Muss-Kriterien.';
if ($gehaltVon !== '' && !preg_match('/^\d{3,7}$/', $gehaltVon)) $fehler['gehalt_von'] = 'Ungültige Gehaltsangabe (von).';
if ($gehaltBis !== '' && !preg_match('/^\d{3,7}$/', $gehaltBis)) $fehler['gehalt_bis'] = 'Ungültige Gehaltsangabe (bis).';
if ($provOk !== 'ja') $fehler['provision_zustimmung'] = 'Bitte bestätigen Sie den Hinweis zur Erfolgsprovision (10 %) und zum Datenschutz.';
if (!in_array($version, AG_VERSIONEN, true)) $version = AG_VERSIONEN[0];

if ($fehler) ag_ende(false, 422, $fehler, 'Bitte prüfen Sie Ihre Angaben.', 'eingabe');

// ---------- 3. Speichern (außerhalb des Webroots, kein E-Mail-Versand) ----------
$jetzt = new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin'));
$id = 'AG-' . $jetzt->format('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));

$kopf = [
  'stelle_id','eingang_zeit','firma','ansprechpartner','ansprechpartner_kontakt',
  'titel','bereich','ort','umkreis','arbeitszeit','startdatum','arbeitszeiten_schichten',
  'gehalt_von','gehalt_bis','taetigkeiten_detail','muss_kriterien','kann_kriterien',
  'benefits','sonstiges','provision_zustimmung','provision_satz'
];
$zeile = [
  $id, $jetzt->format('c'), $firma, $ansprech, $kontakt,
  $titel, $bereich, $ort, $umkreis, $arbeitszeit, $startdatum, $azDetail,
  $gehaltVon, $gehaltBis, $aufgaben, $muss, $kann,
  $benefits, $sonstiges, 'ja', '10 % Bruttojahresgehalt zzgl. MwSt.'
];

$okCsv = ag_csv_anhaengen($dir . '/stellen_eingang.csv', $kopf, $zeile);
$okProv = ag_csv_anhaengen(
  $dir . '/einwilligungen_provision.csv',
  ['stelle_id', 'firma', 'ansprechpartner', 'provision_zustimmung', 'zeitstempel', 'weg', 'text_version', 'text_sha256'],
  [$id, $firma, $ansprech, 'ja', $jetzt->format('c'), 'Formular /arbeitgeber/', $version, hash('sha256', AG_PROV_TEXT)]
);

$jsonDaten = [
  'stelle_id' => $id,
  'eingang_zeit' => $jetzt->format('c'),
  'quelle' => 'Landingpage projektex.de/arbeitgeber/',
  'firma' => $firma,
  'ansprechpartner' => $ansprech,
  'ansprechpartner_kontakt' => $kontakt,
  'titel' => $titel,
  'bereich' => $bereich,
  'ort' => $ort,
  'umkreis' => $umkreis,
  'arbeitszeit' => $arbeitszeit,
  'startdatum' => $startdatum,
  'arbeitszeiten_schichten' => $azDetail,
  'gehalt_von' => $gehaltVon,
  'gehalt_bis' => $gehaltBis,
  'taetigkeiten_detail' => $aufgaben,
  'muss_kriterien' => $muss,
  'kann_kriterien' => $kann,
  'benefits' => $benefits,
  'sonstiges' => $sonstiges,
  'provision_zustimmung' => true,
  'provision_satz' => '10 % Bruttojahresgehalt zzgl. MwSt.',
  'provision_version' => $version,
];
$jsonPath = $dir . '/steckbriefe/' . $id . '.json';
$okJson = @file_put_contents($jsonPath, json_encode($jsonDaten, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX) !== false;
if ($okJson) @chmod($jsonPath, 0600);

if (!$okCsv || !$okProv || !$okJson) {
  error_log('arbeitgeber.php: Speichern fehlgeschlagen fuer ' . $id);
  ag_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal.', 'speicher');
}

ag_ende(true, 200, [], 'Gespeichert.', '', $id);
