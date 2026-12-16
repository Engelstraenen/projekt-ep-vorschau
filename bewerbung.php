<?php
/**
 * PROJEKT EX – Bewerberformular /bewerben (Personalvermittlung), ENTWURF auf Branch bewerberseite.
 * Nicht live, nicht gemerged.
 *
 * Ablauf:
 *  1. Schutz wie beim Kontaktformular (kontakt.php): nur POST, Herkunft, Sec-Fetch-Site, Honeypot,
 *     Mindest-Ausfüllzeit, Rate-Limit (IP nur als HMAC-Hash), Größenlimit, keine Arrays.
 *  2. Serverseitige Prüfung aller Felder, Lebenslauf optional: nur PDF/DOC/DOCX bis 5 MB,
 *     geprüft an Endung UND Dateiinhalt (finfo, PDF-Kopf bzw. OLE-/DOCX-Struktur).
 *  3. Ablage außerhalb des Webroots (Standard: <Verzeichnis über dem Webroot>/projektex-bewerber):
 *       kandidaten_eingang.csv   eine Zeile je Bewerbung, Spalten wie daten/kandidaten/kandidaten_vorlage.csv
 *       kontakte.csv             kandidat_id, Name, Kontakt (die Vorlage hat keine Spalten für Name/Kontakt)
 *       einwilligungen.csv       Nachweis der Einwilligung: Zeitstempel, Weg, Textversion, Zweck, Wortlaut-Hash
 *       lebenslaeufe/            hochgeladene Dateien mit zufälligem Namen
 *       ratelimit/               Zähler je IP-Hash
 *     Der Ordner wird beim ersten Aufruf angelegt und mit .htaccess "Require all denied" geschützt,
 *     falls er doch innerhalb des Webroots liegen sollte.
 *  4. Benachrichtigung per E-Mail über den vorhandenen SMTP-Weg (inc/smtp.php, Konfiguration außerhalb des Webroots).
 *     Der Lebenslauf wird NICHT an die E-Mail angehängt, nur der Ablagename genannt.
 * Antwort: JSON bei Accept: application/json (bewerben.js), sonst Weiterleitung auf /bewerben/?ok=1 bzw. ?fehler=...
 * Keine Zugangsdaten in dieser Datei.
 */
declare(strict_types=1);

const BW_TO        = 'kontakt@projektex.de';
const BW_FROM      = 'anfragen@projektex.de';
const BW_HOSTS     = ['projektex.de', 'www.projektex.de', 'test.projektex.de'];
const BW_MIN_SECS  = 4;    // schneller ausgefüllt = Bot
const BW_MAX_HOUR  = 5;    // Einsendungen je IP-Hash und Stunde
const BW_MAX_BYTES = 5 * 1024 * 1024;   // Lebenslauf
const BW_MAX_REQ   = 6 * 1024 * 1024;   // gesamte Anfrage
const BW_VERSIONEN = ['kandidaten-einwilligung-entwurf-2026-12-16'];
const BW_ZWECK     = 'Aufnahme in den Kandidatenpool, Abgleich mit offenen Stellen, Kontakt zu passenden Stellen';
const BW_EINW_TEXT = 'Ich habe die Hinweise gelesen und willige ein, dass PROJEKT EX meine Angaben und meinen Lebenslauf im Kandidatenpool speichert, mit offenen Stellen von Arbeitgebern abgleicht und mich zu passenden Stellen kontaktiert. An einen Arbeitgeber werden meine Daten erst weitergegeben, wenn ich für genau diesen Arbeitgeber zugestimmt habe. Die Einwilligung kann ich jederzeit widerrufen.';

const BW_SPALTEN = ['kandidat_id','beruf','qualifikation','ort','umkreis_km','wunsch_gehalt_jahr','verfuegbar_ab','einwilligung_datum','einwilligung_weitergabe_an_arbeitgeber','quelle','status','bereich','kenntnisse','abschluss','berufserfahrung_jahre','fuehrerschein','sprachniveau','arbeitserlaubnis','herkunft_abschluss','anerkennung_status','lebenslauf_vorpruefung','pruefstatus','nachweise_geprueft','interview_score','fachtest_score','referenzen_einwilligung','ampel','freigabe_vorstellung','freigabe_firma','pruef_datum','pruef_notiz','ort_lat','ort_lon','sonstiges'];
const BW_BEREICHE = [
  'steuer' => 'Steuerkanzleien', 'handwerk' => 'Handwerk/Bau', 'pflege' => 'Pflege',
  'logistik' => 'Logistik', 'lager-buero-verkauf' => 'Lager/Büro/Verkauf', 'helfer' => 'Helfer/allgemein',
];
const BW_ERFAHRUNG = ['0' => 'noch keine / unter 1 Jahr', '1' => '1 bis 2 Jahre', '3' => '3 bis 5 Jahre', '6' => '6 bis 10 Jahre', '11' => 'mehr als 10 Jahre'];
const BW_UMKREIS = ['10', '20', '30', '50', '100', 'bundesweit'];
const BW_GEWERKE = [
  'shk' => 'SHK/Anlagenmechaniker', 'elektroniker' => 'Elektroniker', 'kfz' => 'Kfz-Mechatroniker',
  'dachdecker' => 'Dachdecker', 'maler' => 'Maler', 'maurer' => 'Maurer', 'anderes' => 'anderes Gewerk',
];
const BW_VERFUEGBAR = ['sofort', '2-wochen', '1-monat', '3-monate', 'datum'];

ini_set('display_errors', '0');
ini_set('log_errors', '1');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

function bw_will_json(): bool { return stripos((string)($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false; }

/** @param array<string,string> $fehler */
function bw_ende(bool $ok, int $status = 200, array $fehler = [], string $meldung = '', string $code = ''): never {
  if (bw_will_json()) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    $out = ['ok' => $ok];
    if ($fehler) $out['fehler'] = $fehler;
    if ($meldung !== '') $out['meldung'] = $meldung;
    echo json_encode($out, JSON_UNESCAPED_UNICODE);
    exit;
  }
  if ($ok) header('Location: /bewerben/?ok=1', true, 303);
  else header('Location: /bewerben/?fehler=' . rawurlencode($code !== '' ? $code : 'eingabe') . '#bewerbung', true, 303);
  exit;
}

function bw_field(string $k): string { $v = $_POST[$k] ?? ''; return is_string($v) ? $v : ''; }
function bw_clean(string $v, int $max, bool $mehrzeilig = false): string {
  if (!mb_check_encoding($v, 'UTF-8')) return '';
  $v = str_replace("\0", '', $v);
  $v = $mehrzeilig ? preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '' : preg_replace('/[\r\n\t]+/u', ' ', $v) ?? '';
  $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
  return mb_substr(trim($v), 0, $max);
}
/** CSV-Zelle gegen Formel-Injection schützen (Excel wertet = + - @ am Anfang als Formel). */
function bw_csv_zelle(string $v): string {
  $v = str_replace(["\r\n", "\r", "\n"], ' | ', $v);
  if ($v !== '' && strpbrk($v[0], "=+-@\t") !== false) $v = "'" . $v;
  return $v;
}
function bw_csv_anhaengen(string $datei, array $kopf, array $zeile): bool {
  $neu = !is_file($datei) || filesize($datei) === 0;
  $fh = @fopen($datei, 'ab');
  if (!$fh) return false;
  $ok = false;
  if (flock($fh, LOCK_EX)) {
    clearstatcache(true, $datei);
    $neu = filesize($datei) === 0;
    if ($neu) fputcsv($fh, $kopf, ';', '"', '', "\r\n");
    $ok = fputcsv($fh, array_map('bw_csv_zelle', array_map('strval', $zeile)), ';', '"', '', "\r\n") !== false;
    fflush($fh);
    flock($fh, LOCK_UN);
  }
  fclose($fh);
  @chmod($datei, 0600);
  return $ok;
}

function bw_datenordner(): ?string {
  $env = getenv('PEX_BEWERBER_DATEN');
  if (is_string($env) && $env !== '') {
    $dir = rtrim($env, '/');
  } else {
    $doc = (string)($_SERVER['DOCUMENT_ROOT'] ?? '');
    $webroot = $doc !== '' && is_dir($doc) ? rtrim(realpath($doc) ?: $doc, '/') : dirname(__DIR__);
    $dir = dirname($webroot) . '/projektex-bewerber';
  }
  foreach ([$dir, $dir . '/lebenslaeufe', $dir . '/ratelimit'] as $d) {
    if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) return null;
    @chmod($d, 0700);
  }
  $ht = $dir . '/.htaccess';
  if (!is_file($ht)) {
    @file_put_contents($ht, "# Ablage der Bewerberdaten: kein Zugriff über das Web\n<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\n", LOCK_EX);
  }
  return is_writable($dir) ? $dir : null;
}

/** Prüft den Lebenslauf. Rückgabe: [Endung, Fehlertext] */
function bw_lebenslauf_pruefen(array $f): array {
  $err = (int)($f['error'] ?? UPLOAD_ERR_NO_FILE);
  if ($err === UPLOAD_ERR_NO_FILE) return ['', ''];
  if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) return ['', 'Die Datei ist größer als 5 MB. Bitte eine kleinere Datei wählen.'];
  if ($err !== UPLOAD_ERR_OK) return ['', 'Der Upload hat nicht geklappt. Bitte versuchen Sie es noch einmal.'];
  $tmp = (string)($f['tmp_name'] ?? '');
  $size = (int)($f['size'] ?? 0);
  if ($tmp === '' || !is_uploaded_file($tmp)) return ['', 'Der Upload hat nicht geklappt. Bitte versuchen Sie es noch einmal.'];
  if ($size <= 0 || $size > BW_MAX_BYTES) return ['', 'Die Datei ist größer als 5 MB. Bitte eine kleinere Datei wählen.'];
  $ext = strtolower(pathinfo((string)($f['name'] ?? ''), PATHINFO_EXTENSION));
  $typFehler = 'Bitte laden Sie eine PDF- oder Word-Datei hoch (PDF, DOC, DOCX).';
  if (!in_array($ext, ['pdf', 'doc', 'docx'], true)) return ['', $typFehler];
  $mime = (new finfo(FILEINFO_MIME_TYPE))->file($tmp) ?: '';
  $kopf = (string)@file_get_contents($tmp, false, null, 0, 8);
  if ($ext === 'pdf') {
    if ($mime !== 'application/pdf' || strncmp($kopf, '%PDF-', 5) !== 0) return ['', $typFehler];
  } elseif ($ext === 'doc') {
    if (strncmp($kopf, "\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1", 8) !== 0) return ['', $typFehler];
    if (!in_array($mime, ['application/msword', 'application/CDFV2', 'application/vnd.ms-office', 'application/x-ole-storage', 'application/octet-stream', 'application/CDFV2-corrupt'], true)) return ['', $typFehler];
  } else { // docx = ZIP mit word/document.xml
    if (strncmp($kopf, "PK\x03\x04", 4) !== 0) return ['', $typFehler];
    if (!in_array($mime, ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream'], true)) return ['', $typFehler];
    if (class_exists('ZipArchive')) {
      $z = new ZipArchive();
      if ($z->open($tmp) !== true) return ['', $typFehler];
      $hat = $z->locateName('word/document.xml') !== false && $z->locateName('[Content_Types].xml') !== false;
      $z->close();
      if (!$hat) return ['', $typFehler];
    } else {
      // ohne zip-Erweiterung: Dateinamen stehen im ZIP unkomprimiert im Kopf bzw. im Zentralverzeichnis
      $inhalt = (string)@file_get_contents($tmp);
      if (strpos($inhalt, 'word/document.xml') === false || strpos($inhalt, '[Content_Types].xml') === false) return ['', $typFehler];
    }
  }
  return [$ext, ''];
}

// ---------- 1. Schutz ----------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { http_response_code(405); header('Allow: POST'); exit; }
$len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($len > BW_MAX_REQ || ($len > 0 && empty($_POST) && empty($_FILES))) {
  bw_ende(false, 413, [], 'Die Anfrage ist zu groß. Der Lebenslauf darf höchstens 5 MB haben.', 'gross');
}
$sfs = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($sfs !== '' && $sfs !== 'same-origin') bw_ende(false, 403, [], 'Ungültige Herkunft.', 'origin');
$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = parse_url($origin, PHP_URL_HOST) ?: '';
$erlaubt = BW_HOSTS;
$testHosts = getenv('PEX_BEWERBER_TEST_HOSTS'); // nur für lokale Tests, z. B. "127.0.0.1,localhost"
if (is_string($testHosts) && $testHosts !== '') $erlaubt = array_merge($erlaubt, array_map('trim', explode(',', $testHosts)));
if (!in_array($host, $erlaubt, true)) bw_ende(false, 403, [], 'Ungültige Herkunft.', 'origin');

// Honeypot und Zeitfalle: Bots bekommen eine neutrale Erfolgsmeldung, es wird nichts gespeichert
if (bw_field('website') !== '') bw_ende(true);
$ts = (int)bw_field('ts');
if ($ts <= 0 || (time() - $ts) < BW_MIN_SECS || (time() - $ts) > 86400) bw_ende(true);

$dir = bw_datenordner();
if ($dir === null) { error_log('bewerbung.php: Datenordner nicht beschreibbar'); bw_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an kontakt@projektex.de.', 'speicher'); }

// Rate-Limit
$rl = $dir . '/ratelimit';
$saltFile = $rl . '/.salt';
if (!is_file($saltFile)) { @file_put_contents($saltFile, bin2hex(random_bytes(32)), LOCK_EX); @chmod($saltFile, 0600); }
$salt = (string)@file_get_contents($saltFile);
if ($salt === '') $salt = __FILE__ . php_uname('n');
$key = $rl . '/' . hash_hmac('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . date('Y-m-d-H'), $salt);
$count = is_file($key) ? (int)file_get_contents($key) : 0;
if ($count >= BW_MAX_HOUR) bw_ende(false, 429, [], 'Zu viele Einsendungen. Bitte versuchen Sie es in einer Stunde noch einmal.', 'rate');
@file_put_contents($key, (string)($count + 1), LOCK_EX);
foreach (glob($rl . '/*') ?: [] as $f) { if (filemtime($f) < time() - 7200) @unlink($f); }

// ---------- 2. Prüfung ----------
$name     = bw_clean(bw_field('name'), 100);
$kontakt  = bw_clean(bw_field('kontakt'), 200);
$bereich  = bw_clean(bw_field('bereich'), 40);
$ort      = bw_clean(bw_field('ort'), 80);
$umkreis  = bw_clean(bw_field('umkreis'), 12);
$erfahrung = bw_clean(bw_field('erfahrung'), 5);
$verf     = bw_clean(bw_field('verfuegbar'), 20);
$verfDatum = bw_clean(bw_field('verfuegbar_datum'), 10);
$gehalt   = bw_clean(bw_field('gehalt'), 20);
$sonst    = bw_clean(bw_field('sonstiges'), 1500, true);
$gewerk   = bw_clean(bw_field('gewerk'), 20);
$einw     = bw_field('einwilligung');
$version  = bw_clean(bw_field('einwilligung_version'), 80);

$fehler = [];
if (mb_strlen($name) < 2) $fehler['name'] = 'Bitte geben Sie Ihren Namen ein.';
$istMail = (bool)filter_var($kontakt, FILTER_VALIDATE_EMAIL);
$istTel = (bool)preg_match('/^[+\d][\d\s\/().-]{5,}$/', $kontakt) && strlen(preg_replace('/\D/', '', $kontakt) ?? '') >= 6;
if ($kontakt === '') $fehler['kontakt'] = 'Bitte geben Sie eine E-Mail-Adresse oder Telefonnummer ein.';
elseif (!$istMail && !$istTel) $fehler['kontakt'] = 'Das sieht nicht nach einer E-Mail-Adresse oder Telefonnummer aus. Bitte prüfen.';
if (!isset(BW_BEREICHE[$bereich])) $fehler['bereich'] = 'Bitte wählen Sie einen Wunschbereich.';
if (mb_strlen($ort) < 2) $fehler['ort'] = 'Bitte geben Sie einen Ort ein.';
if ($umkreis !== '' && !in_array($umkreis, BW_UMKREIS, true)) $umkreis = '';
// Gewerk zählt nur bei Handwerk; unbekannte Werte werden verworfen
if ($gewerk !== '' && ($bereich !== 'handwerk' || !isset(BW_GEWERKE[$gewerk]))) $gewerk = '';
if ($erfahrung !== '' && !isset(BW_ERFAHRUNG[$erfahrung])) $erfahrung = '';
if ($verf !== '' && !in_array($verf, BW_VERFUEGBAR, true)) $verf = '';
$verfuegbarAb = '';
if ($verf === 'datum') {
  $d = DateTime::createFromFormat('Y-m-d', $verfDatum);
  $verfuegbarAb = ($d && $d->format('Y-m-d') === $verfDatum) ? $verfDatum : '';
} elseif ($verf !== '') {
  $verfuegbarAb = $verf;
}
$gehaltZahl = preg_replace('/[\s.€]/u', '', $gehalt) ?? '';
if ($gehaltZahl !== '' && !preg_match('/^\d{3,7}$/', $gehaltZahl)) $fehler['gehalt'] = 'Bitte nur eine Zahl in Euro pro Jahr eingeben, zum Beispiel 42000.';
if ($einw !== 'ja') $fehler['einwilligung'] = 'Ohne Ihre Einwilligung können wir Sie nicht in den Kandidatenpool aufnehmen.';
if (!in_array($version, BW_VERSIONEN, true)) $version = BW_VERSIONEN[0];

$cvExt = '';
if (isset($_FILES['lebenslauf']) && is_array($_FILES['lebenslauf'])) {
  [$cvExt, $cvFehler] = bw_lebenslauf_pruefen($_FILES['lebenslauf']);
  if ($cvFehler !== '') $fehler['lebenslauf'] = $cvFehler;
}
if ($fehler) bw_ende(false, 422, $fehler, 'Bitte prüfen Sie Ihre Angaben.', 'eingabe');

// ---------- 3. Speichern ----------
$jetzt = new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin'));
$id = 'BW-' . $jetzt->format('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
$cvName = '';
if ($cvExt !== '') {
  $cvName = $id . '-' . bin2hex(random_bytes(6)) . '.' . $cvExt;
  if (!@move_uploaded_file((string)$_FILES['lebenslauf']['tmp_name'], $dir . '/lebenslaeufe/' . $cvName)) {
    error_log('bewerbung.php: Lebenslauf konnte nicht gespeichert werden');
    bw_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an kontakt@projektex.de.', 'speicher');
  }
  @chmod($dir . '/lebenslaeufe/' . $cvName, 0600);
}

$zeile = array_fill_keys(BW_SPALTEN, '');
$zeile['kandidat_id'] = $id;
$zeile['ort'] = $ort;
$zeile['umkreis_km'] = $umkreis;
$zeile['wunsch_gehalt_jahr'] = $gehaltZahl;
$zeile['verfuegbar_ab'] = $verfuegbarAb;
$zeile['einwilligung_datum'] = $jetzt->format('Y-m-d');
$zeile['einwilligung_weitergabe_an_arbeitgeber'] = 'nein';
$zeile['quelle'] = 'eigene Bewerbung ueber Landingpage /bewerben';
$zeile['status'] = 'neu';
$zeile['bereich'] = $bereich;
$zeile['beruf'] = $gewerk !== '' ? BW_GEWERKE[$gewerk] : '';
$zeile['berufserfahrung_jahre'] = $erfahrung;
$zeile['pruefstatus'] = 'offen';
$zeile['sonstiges'] = $sonst;
$okCsv = bw_csv_anhaengen($dir . '/kandidaten_eingang.csv', BW_SPALTEN, array_values($zeile));
$okKontakt = bw_csv_anhaengen($dir . '/kontakte.csv',
  ['kandidat_id', 'name', 'kontakt', 'kontakt_art', 'lebenslauf_datei', 'eingang_zeit'],
  [$id, $name, $kontakt, $istMail ? 'email' : 'telefon', $cvName, $jetzt->format('c')]);
$okEinw = bw_csv_anhaengen($dir . '/einwilligungen.csv',
  ['kandidat_id', 'einwilligung', 'zeitstempel', 'weg', 'text_version', 'zweck', 'text_sha256'],
  [$id, 'ja', $jetzt->format('c'), 'Formular /bewerben', $version, BW_ZWECK, hash('sha256', BW_EINW_TEXT)]);
if (!$okCsv || !$okKontakt || !$okEinw) {
  error_log('bewerbung.php: Speichern fehlgeschlagen für ' . $id);
  bw_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an kontakt@projektex.de.', 'speicher');
}

// ---------- 4. Benachrichtigung ----------
require_once __DIR__ . '/inc/smtp.php';
$cfg = projektex_smtp_config();
$mailOk = false;
if (is_array($cfg)) {
  $subject = '=?UTF-8?B?' . base64_encode('Neue Bewerbung über projektex.de/bewerben: ' . BW_BEREICHE[$bereich]) . '?=';
  $body = "Neue Eintragung in den Kandidatenpool\n\n"
    . "Kandidat-ID: $id\n"
    . "Eingang: " . $jetzt->format('d.m.Y H:i') . " (Europe/Berlin)\n"
    . "Name: $name\n"
    . "Kontakt: $kontakt\n"
    . "Wunschbereich: " . BW_BEREICHE[$bereich] . " ($bereich)\n"
    . "Ort: $ort\n"
    . "Umkreis: " . ($umkreis === '' ? 'keine Angabe' : ($umkreis === 'bundesweit' ? 'bundesweit' : "bis $umkreis km")) . "\n"
    . "Gewerk: " . ($gewerk !== '' ? BW_GEWERKE[$gewerk] : 'keine Angabe') . "\n"
    . "Berufserfahrung: " . ($erfahrung !== '' ? BW_ERFAHRUNG[$erfahrung] : 'keine Angabe') . "\n"
    . "Verfügbar ab: " . ($verfuegbarAb !== '' ? $verfuegbarAb : 'keine Angabe') . "\n"
    . "Gehaltswunsch (brutto/Jahr): " . ($gehaltZahl !== '' ? $gehaltZahl : 'keine Angabe') . "\n"
    . "Lebenslauf: " . ($cvName !== '' ? "hochgeladen ($cvName), liegt außerhalb des Webroots" : 'nicht hochgeladen') . "\n"
    . "Einwilligung: ja, " . $jetzt->format('d.m.Y H:i:s') . ", Version $version\n\n"
    . "Sonstiges:\n" . ($sonst !== '' ? $sonst : '-') . "\n";
  $replyTo = $istMail ? $kontakt : BW_FROM;
  $codes = [];
  $mailOk = projektex_smtp_send($cfg, (string)($cfg['to'] ?? BW_TO), (string)($cfg['from'] ?? BW_FROM), $replyTo, $subject, $body, $codes);
}
if (!$mailOk) error_log('bewerbung.php: Benachrichtigung nicht versendet für ' . $id . ' (Daten sind gespeichert)');

bw_ende(true);
