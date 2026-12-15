<?php
// Regressionstests der HTML-Auswertung mit kleinen Beispielseiten (Fälle aus dem Handabgleich vom 15.12.2026).
// Aufruf: php tests/check_tool/html-faelle.php
require __DIR__ . '/../../inc/site-check.php';
$fehler = 0;
function ist(string $name, $erwartet, $ist): void {
  global $fehler;
  $ok = $erwartet === $ist;
  if (!$ok) $fehler++;
  echo ($ok ? 'OK   ' : 'FEHLER '), str_pad($name, 58), $ok ? '' : ' erwartet ' . json_encode($erwartet, JSON_UNESCAPED_UNICODE) . ' ist ' . json_encode($ist, JSON_UNESCAPED_UNICODE), "\n";
}
$kopf = '<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Test</title></head><body>';
$ende = '</body></html>';

// 1 Altes Windows-1252-Dokument (Meta-Angabe, kein Zeichensatz im Header): Umlaute müssen stimmen
$alt = mb_convert_encoding('<html><head><meta http-equiv="Content-Type" content="text/html; charset=WINDOWS-1252"><title>Rosenkränzer Bedachungen</title></head><body><h1>Dächer</h1></body></html>', 'Windows-1252', 'UTF-8');
$h = sc_parse_html($alt, 'text/html');
ist('Windows-1252 per Meta: Titel mit Umlaut', 'Rosenkränzer Bedachungen', $h['title']);
ist('Windows-1252 per Meta: H1 mit Umlaut', 'Dächer', $h['h1_text']);
$h = sc_parse_html(mb_convert_encoding('<html><head><title>Müller</title></head><body></body></html>', 'ISO-8859-1', 'UTF-8'), 'text/html; charset=ISO-8859-1');
ist('ISO-8859-1 per Header: Titel', 'Müller', $h['title']);

// 2 Formulare: Suche und Newsletter sind kein Kontaktformular
$h = sc_parse_html($kopf . '<form action="/suche/" role="search"><input name="suchbegriff"></form>' . $ende, '');
ist('Suchformular zählt nicht', false, $h['formular']);
$h = sc_parse_html($kopf . '<form><input type="email" name="mail"><button>Anmelden</button></form>' . $ende, '');
ist('Newsletter (ein E-Mail-Feld) zählt nicht', false, $h['formular']);
$h = sc_parse_html($kopf . '<form action="/senden"><input name="name"><input type="email" name="mail"><textarea name="text"></textarea></form>' . $ende, '');
ist('Kontaktformular mit Textfeld zählt', true, $h['formular']);
$h = sc_parse_html($kopf . '<form action="/senden"><input name="name"><input type="email" name="mail"></form>' . $ende, '');
ist('Formular mit Name + E-Mail zählt', true, $h['formular']);

// 3 Impressum und Datenschutz
$h = sc_parse_html($kopf . '<a href="/rechtliches/imprint.html">Rechtliches</a><a href="#">Datenschutzerklärung</a>' . $ende, '');
ist('Impressum über imprint im Pfad', true, $h['impressum']);
ist('Datenschutz über Linktext', true, $h['datenschutz']);
$h = sc_parse_html($kopf . '<footer><button type="button">Impressum</button></footer>' . $ende, '');
ist('Impressum nur als Schaltfläche', [false, true], [$h['impressum'], $h['impressum_knopf']]);
$h = sc_parse_html($kopf . '<a href="/impressum">Impressum</a>' . $ende, '');
ist('Impressum-Link: Schaltflächen-Flag aus', [true, false], [$h['impressum'], $h['impressum_knopf']]);

// 4 Kontakt: Telefonnummer und E-Mail als reiner Text
$h = sc_parse_html($kopf . '<p>Telefon: 02102 123456<br>E-Mail: info@beispiel-betrieb.de</p>' . $ende, '');
ist('Telefonnummer im Text erkannt', true, $h['tel_text']);
ist('E-Mail im Text erkannt', true, $h['mail_text']);
$h = sc_parse_html($kopf . '<p>Seit 1998 in Ratingen, 12345 Bilder</p>' . $ende, '');
ist('Zahlen ohne Telefonwort: keine Telefonnummer', false, $h['tel_text']);

// 5 Strukturierte Daten: JSON-LD in @graph, Microdata
$ld = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"x"},{"@type":["Organization","Dentist"],"name":"Praxis"}]}</script>';
$h = sc_parse_html($kopf . $ld . $ende, '');
ist('JSON-LD in @graph: Typ Dentist gefunden', true, in_array('Dentist', $h['schema_typen'], true));
$h = sc_parse_html($kopf . '<div itemscope itemtype="https://schema.org/Restaurant"></div>' . $ende, '');
ist('Microdata Restaurant gefunden', true, in_array('Restaurant', $h['schema_typen'], true));

// 6 Bilder: auskommentierte Bilder zählen nicht, alt="" (dekorativ) ist in Ordnung, fehlendes alt zählt, Lazy-Load ebenso
$h = sc_parse_html($kopf . '<!-- <img src="alt.jpg"> --><img src="a.jpg" alt=""><img src="b.jpg" alt="Team"><img data-src="c.jpg" loading="lazy" class="lazy">' . $ende, '');
ist('Bilder: gesamt / ohne alt-Attribut', [3, 1], [$h['img'], $h['img_ohne_alt']]);

// 7 Großschreibung (alte Seiten)
$h = sc_parse_html('<HTML><HEAD><TITLE>Alt</TITLE><META NAME="Description" CONTENT="Beschreibung"><META name="viewport" content="width=device-width"></HEAD><BODY><H1>Hallo</H1></BODY></HTML>', '');
ist('Großgeschriebene Tags: Titel, Beschreibung, H1', ['Alt', 'Beschreibung', 1], [$h['title'], $h['description'], $h['h1']]);

// 8 Cache-Kopfzeilen
function cache_ist(array $hd): string {
  $f = ['ok' => true, 'url' => 'https://x.de/', 'host' => 'x.de', 'scheme' => 'https', 'kette' => [], 'zertfehler' => false, 'weiterleitungen' => 0,
        'antwort' => ['status' => 200, 'headers' => $hd, 'body' => '<html></html>', 'bytes' => 3000, 'zeit' => 0.5, 'ttfb' => 0.3, 'gekappt' => false, 'curl' => 0, 'fehler' => '']];
  $h = sc_parse_html($f['antwort']['body'], '');
  foreach (sc_bewerte($f, $h, ['art' => 'weiter', 'status' => 301], 'https') as $p) if ($p['id'] === 'caching') return $p['status'] . ': ' . $p['ist'];
  return '';
}
ist('Cache: max-age=86400', 'gruen', explode(':', cache_ist(['cache-control' => 'public, max-age=86400']))[0]);
ist('Cache: nur s-maxage zählt nicht (CDN)', 'rot', explode(':', cache_ist(['cache-control' => 'public, max-age=0, s-maxage=90']))[0]);
ist('Cache: no-store + altes Expires zählt nicht', 'rot', explode(':', cache_ist(['cache-control' => 'no-store, no-cache', 'expires' => 'Wed, 17 Aug 2005 00:00:00 GMT', 'last-modified' => 'Tue, 15 Dec 2026 14:02:19 GMT']))[0]);
ist('Cache: max-age=0 mit ETag = keine feste Dauer', 'gelb', explode(':', cache_ist(['cache-control' => 'public,max-age=0,must-revalidate', 'etag' => '"abc"']))[0]);

echo $fehler === 0 ? "ALLES OK\n" : "FEHLER: $fehler\n";
exit($fehler === 0 ? 0 : 1);
