<?php
/**
 * PROJEKT EX – Bewerberformular /bewerben/ (Personalvermittlung, alle Berufe).
 * Speichert Eingaben, Einwilligungen und optionale Lebensläufe sicher außerhalb des Webroots.
 * Kein automatischer E-Mail-Versand. Keine Zugangsdaten in dieser Datei.
 */
declare(strict_types=1);

const BW_HOSTS     = ['projektex.de', 'www.projektex.de'];
const BW_MIN_SECS  = 4;
const BW_MAX_HOUR  = 5;
const BW_MAX_BYTES = 5 * 1024 * 1024;
const BW_MAX_REQ   = 6 * 1024 * 1024;
const BW_VERSIONEN = ['kandidaten-einwilligung-2026-12-20'];
const BW_ZWECK     = 'Aufnahme in den Kandidatenpool, Abgleich mit offenen Stellen, Kontakt zu passenden Stellen';
const BW_EINW_TEXT = 'Ich willige ein, dass PROJEKT EX (Engelstränen UG) meine Angaben und meinen optionalen Lebenslauf im Kandidatenpool speichert, mit offenen Stellen von Arbeitgebern abgleicht und mich zu passenden Stellen kontaktiert. An einen Arbeitgeber werden meine Daten erst weitergegeben, wenn ich für genau diesen Arbeitgeber zugestimmt habe. Widerruf jederzeit möglich per E-Mail an kontakt@projektex.de.';

const BW_SPALTEN = [
  'kandidat_id','beruf','qualifikation','ort','umkreis_km','wunsch_gehalt_jahr','verfuegbar_ab',
  'einwilligung_datum','einwilligung_weitergabe_an_arbeitgeber','quelle','status','bereich',
  'kenntnisse','abschluss','berufserfahrung_jahre','fuehrerschein','sprachniveau','arbeitserlaubnis',
  'herkunft_abschluss','anerkennung_status','lebenslauf_vorpruefung','pruefstatus','nachweise_geprueft',
  'interview_score','fachtest_score','referenzen_einwilligung','ampel','freigabe_vorstellung',
  'freigabe_firma','pruef_datum','pruef_notiz','ort_lat','ort_lon','sonstiges'
];

const BW_BEREICHE = [
  'aerzte-medizin'   => 'Ärzte & Medizin',
  'pflege'           => 'Pflege',
  'steuer-finanzen'  => 'Steuerberatung & Finanzen',
  'fuehrung'         => 'Führung & Management',
  'recht'            => 'Recht & Kanzleien',
  'handwerk-technik' => 'Handwerk & Technik',
  'buero-logistik-recht' => 'Büro, Logistik, Recht & mehr',
  'buero'            => 'Büro & Verwaltung',
  'logistik'         => 'Logistik & Lager',
  'verkauf'          => 'Verkauf & Handel',
  'weitere'          => 'Weitere Berufe',
];

const BW_GEWERKE = [
  'shk'          => 'SHK / Anlagenmechaniker',
  'elektroniker' => 'Elektroniker',
  'kfz'          => 'Kfz-Mechatroniker',
  'dachdecker'   => 'Dachdecker',
  'maler'        => 'Maler & Lackierer',
  'maurer'       => 'Maurer / Bau',
  'anderes'      => 'Anderes Gewerk',
];

const BW_ERFAHRUNG  = ['0', '1', '3', '6', '11'];
const BW_UMKREIS    = ['10', '20', '25', '30', '50', '100', 'bundesweit'];
const BW_VERFUEGBAR = ['sofort', '1-monat', '3-monate', 'nach-absprache'];

function bw_is_json(): bool {
  return strpos((string)($_SERVER['HTTP_ACCEPT'] ?? ''), 'application/json') !== false;
}

function bw_ende(bool $ok, int $status = 200, array $felder = [], string $meldung = '', string $code = '', string $id = ''): never {
  header('X-Content-Type-Options: nosniff');
  header('Cache-Control: no-store');
  if (bw_is_json()) {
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
  header('Location: /bewerben/?' . $q, true, 303);
  exit;
}

function bw_field(string $k): string {
  $v = $_POST[$k] ?? '';
  if (!is_string($v)) bw_ende(false, 400, [], 'Ungültige Anfrage.', 'eingabe');
  return $v;
}

function bw_clean(string $s, int $max, bool $multiline = false): string {
  $s = str_replace("\0", '', $s);
  $s = $multiline ? preg_replace('/[^\P{C}\n\r\t]/u', '', $s) : preg_replace('/[\r\n\t\p{C}]+/u', ' ', $s);
  $s = trim((string)$s);
  return mb_substr($s, 0, $max, 'UTF-8');
}

function bw_csv_zelle(string $v): string {
  $v = str_replace(["\r\n", "\r", "\n"], ' ', $v);
  if ($v !== '' && strpbrk($v[0], "=+-@\t") !== false) $v = "'" . $v;
  return $v;
}

function bw_csv_anhaengen(string $datei, array $kopf, array $zeile): bool {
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
    $webroot = ($doc !== '' && is_dir($doc)) ? rtrim(realpath($doc) ?: $doc, '/') : rtrim(__DIR__, '/');
    $dir = dirname($webroot) . '/projektex-bewerber';
  }
  foreach ([$dir, $dir . '/lebenslaeufe', $dir . '/ratelimit'] as $d) {
    if (!is_dir($d) && !@mkdir($d, 0700, true) && !is_dir($d)) return null;
    @chmod($d, 0700);
  }
  $ht = $dir . '/.htaccess';
  if (!is_file($ht)) {
    @file_put_contents($ht, "# Ablage der Bewerberdaten: kein Zugriff ueber das Web\n<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\n", LOCK_EX);
    @chmod($ht, 0600);
  }
  return is_writable($dir) ? $dir : null;
}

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
  } else {
    if (strncmp($kopf, "PK\x03\x04", 4) !== 0) return ['', $typFehler];
    if (!in_array($mime, ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream'], true)) return ['', $typFehler];
    if (class_exists('ZipArchive')) {
      $z = new ZipArchive();
      if ($z->open($tmp) !== true) return ['', $typFehler];
      $hat = $z->locateName('word/document.xml') !== false && $z->locateName('[Content_Types].xml') !== false;
      $z->close();
      if (!$hat) return ['', $typFehler];
    } else {
      $inhalt = (string)@file_get_contents($tmp);
      if (strpos($inhalt, 'word/document.xml') === false || strpos($inhalt, '[Content_Types].xml') === false) return ['', $typFehler];
    }
  }
  return [$ext, ''];
}

// ---------- 1. Schutz ----------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
  http_response_code(405);
  header('Allow: POST');
  exit;
}

$len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($len > BW_MAX_REQ || ($len > 0 && empty($_POST) && empty($_FILES))) {
  bw_ende(false, 413, [], 'Die Anfrage ist zu groß. Der Lebenslauf darf höchstens 5 MB haben.', 'gross');
}

$sfs = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($sfs !== '' && $sfs !== 'same-origin') {
  bw_ende(false, 403, [], 'Ungültige Herkunft.', 'origin');
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = parse_url($origin, PHP_URL_HOST) ?: '';
$erlaubt = BW_HOSTS;
$testHosts = getenv('PEX_TEST_HOSTS');
if (is_string($testHosts) && $testHosts !== '') {
  $erlaubt = array_merge($erlaubt, array_map('trim', explode(',', $testHosts)));
}
if (!in_array($host, $erlaubt, true)) {
  bw_ende(false, 403, [], 'Ungültige Herkunft.', 'origin');
}

// Honeypot & Zeitfalle
if (bw_field('website') !== '') bw_ende(true);
$ts = (int)bw_field('ts');
if ($ts <= 0 || (time() - $ts) < BW_MIN_SECS || (time() - $ts) > 86400) bw_ende(true);

$dir = bw_datenordner();
if ($dir === null) {
  error_log('bewerbung.php: Datenordner nicht beschreibbar');
  bw_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an kontakt@projektex.de.', 'speicher');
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
if ($count >= BW_MAX_HOUR) {
  bw_ende(false, 429, [], 'Zu viele Einsendungen. Bitte versuchen Sie es in einer Stunde noch einmal.', 'rate');
}
@file_put_contents($key, (string)($count + 1), LOCK_EX);
@chmod($key, 0600);
foreach (glob($rl . '/*') ?: [] as $f) {
  if (filemtime($f) < time() - 7200) @unlink($f);
}

// ---------- 2. Prüfung ----------
$name       = bw_clean(bw_field('name'), 100);
$kontakt    = bw_clean(bw_field('kontakt'), 200);
$bereich    = bw_clean(bw_field('bereich'), 40);
$gewerk     = bw_clean(bw_field('gewerk'), 30);
$ort        = bw_clean(bw_field('ort'), 80);
$umkreis    = bw_clean(bw_field('umkreis'), 15);
$beruf      = bw_clean(bw_field('beruf'), 120);
$stellenRef = bw_clean(bw_field('stellen_ref'), 40);
$erfahrung  = bw_clean(bw_field('erfahrung'), 5);
$verf       = bw_clean(bw_field('verfuegbar'), 20);
$gehalt     = bw_clean(bw_field('gehalt'), 30);
$sonst      = bw_clean(bw_field('sonstiges'), 1500, true);
$einw       = bw_field('einwilligung');
$version    = bw_clean(bw_field('einwilligung_version'), 80);

$fehler = [];
if (mb_strlen($name) < 2) $fehler['name'] = 'Bitte geben Sie Ihren Namen ein.';
$istMail = (bool)filter_var($kontakt, FILTER_VALIDATE_EMAIL);
$istTel  = (bool)preg_match('/^[+\d][\d\s\/().-]{5,}$/', $kontakt) && strlen(preg_replace('/\D/', '', $kontakt) ?? '') >= 6;
if ($kontakt === '') $fehler['kontakt'] = 'Bitte geben Sie eine E-Mail-Adresse oder Telefonnummer ein.';
elseif (!$istMail && !$istTel) $fehler['kontakt'] = 'Das sieht nicht nach einer E-Mail-Adresse oder Telefonnummer aus. Bitte prüfen.';
if (!isset(BW_BEREICHE[$bereich])) $fehler['bereich'] = 'Bitte wählen Sie einen Wunschbereich.';
if (mb_strlen($ort) < 2) $fehler['ort'] = 'Bitte geben Sie einen Wunschort ein.';
if ($umkreis !== '' && !in_array($umkreis, BW_UMKREIS, true)) $umkreis = '';
if ($gewerk !== '' && ($bereich !== 'handwerk-technik' || !isset(BW_GEWERKE[$gewerk]))) $gewerk = '';
if ($erfahrung !== '' && !in_array($erfahrung, BW_ERFAHRUNG, true)) $erfahrung = '';
if ($verf !== '' && !in_array($verf, BW_VERFUEGBAR, true)) $verf = '';
$gehaltZahl = preg_replace('/[^\d]/', '', $gehalt) ?? '';
if ($gehaltZahl !== '' && !preg_match('/^\d{3,7}$/', $gehaltZahl)) {
  $fehler['gehalt'] = 'Bitte geben Sie beim Gehaltswunsch nur eine Zahl in Euro pro Jahr ein, zum Beispiel 65000.';
}
if ($einw !== 'ja') {
  $fehler['einwilligung'] = 'Ohne Ihre Einwilligung können wir Sie nicht in den Kandidatenpool aufnehmen.';
}
if (!in_array($version, BW_VERSIONEN, true)) $version = BW_VERSIONEN[0];

$cvExt = '';
if (isset($_FILES['lebenslauf']) && is_array($_FILES['lebenslauf'])) {
  [$cvExt, $cvFehler] = bw_lebenslauf_pruefen($_FILES['lebenslauf']);
  if ($cvFehler !== '') $fehler['lebenslauf'] = $cvFehler;
}
if ($fehler) bw_ende(false, 422, $fehler, 'Bitte prüfen Sie Ihre Angaben.', 'eingabe');

// ---------- 3. Speichern (außerhalb des Webroots, kein E-Mail-Versand) ----------
$jetzt = new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin'));
$id = 'BW-' . $jetzt->format('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
$cvName = '';
if ($cvExt !== '') {
  $cvName = $id . '-' . bin2hex(random_bytes(6)) . '.' . $cvExt;
  if (!@move_uploaded_file((string)$_FILES['lebenslauf']['tmp_name'], $dir . '/lebenslaeufe/' . $cvName)) {
    error_log('bewerbung.php: Lebenslauf konnte nicht gespeichert werden');
    bw_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal.', 'speicher');
  }
  @chmod($dir . '/lebenslaeufe/' . $cvName, 0600);
}

$berufFinal = $beruf !== '' ? $beruf : ($gewerk !== '' ? BW_GEWERKE[$gewerk] : '');
$sonstFinal = $stellenRef !== '' ? ('Stellen-Ref: ' . $stellenRef . ($sonst !== '' ? ' | ' . $sonst : '')) : $sonst;

$zeile = array_fill_keys(BW_SPALTEN, '');
$zeile['kandidat_id'] = $id;
$zeile['beruf'] = $berufFinal;
$zeile['ort'] = $ort;
$zeile['umkreis_km'] = $umkreis;
$zeile['wunsch_gehalt_jahr'] = $gehaltZahl;
$zeile['verfuegbar_ab'] = $verf;
$zeile['einwilligung_datum'] = $jetzt->format('Y-m-d');
$zeile['einwilligung_weitergabe_an_arbeitgeber'] = 'nein';
$zeile['quelle'] = 'Landingpage projektex.de/bewerben/';
$zeile['status'] = 'neu';
$zeile['bereich'] = $bereich;
$zeile['berufserfahrung_jahre'] = $erfahrung;
$zeile['pruefstatus'] = 'offen';
$zeile['sonstiges'] = $sonstFinal;

$okCsv = bw_csv_anhaengen($dir . '/kandidaten_eingang.csv', BW_SPALTEN, array_values($zeile));
$okKontakt = bw_csv_anhaengen(
  $dir . '/kontakte.csv',
  ['kandidat_id', 'name', 'kontakt', 'kontakt_art', 'lebenslauf_datei', 'stellen_ref', 'eingang_zeit'],
  [$id, $name, $kontakt, $istMail ? 'email' : 'telefon', $cvName, $stellenRef, $jetzt->format('c')]
);
$okEinw = bw_csv_anhaengen(
  $dir . '/einwilligungen.csv',
  ['kandidat_id', 'einwilligung', 'zeitstempel', 'weg', 'text_version', 'zweck', 'text_sha256'],
  [$id, 'ja', $jetzt->format('c'), 'Formular /bewerben/', $version, BW_ZWECK, hash('sha256', BW_EINW_TEXT)]
);

if (!$okCsv || !$okKontakt || !$okEinw) {
  error_log('bewerbung.php: Speichern fehlgeschlagen fuer ' . $id);
  bw_ende(false, 500, [], 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal.', 'speicher');
}

bw_ende(true, 200, [], 'Gespeichert.', '', $id);
