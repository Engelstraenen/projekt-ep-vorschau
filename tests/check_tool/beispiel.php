<?php
// Erzeugt das Beispielergebnis für die Vorschau (erfundene Werte, Texte aus der echten Auswertung in inc/site-check.php).
// Aufruf: php tests/check_tool/beispiel.php > tools/check_tool/beispiel.json
require __DIR__ . '/../../inc/site-check.php';
$f = ['scheme' => 'https', 'zertfehler' => false, 'antwort' => ['headers' => ['content-encoding' => 'gzip', 'etag' => '"abc"'], 'zeit' => 2.1, 'ttfb' => 1.6, 'bytes' => 640000, 'gekappt' => false]];
$h = ['viewport' => 'width=device-width, initial-scale=1', 'title' => 'Willkommen', 'description' => '', 'h1' => 2, 'h1_text' => 'Willkommen bei uns', 'img' => 14, 'img_ohne_alt' => 9,
  'impressum' => true, 'datenschutz' => true, 'tel' => true, 'mail' => false, 'formular' => false, 'og_title' => true, 'og_desc' => false, 'og_image' => false, 'schema_typen' => []];
$punkte = sc_bewerte($f, $h, ['art' => 'offen', 'status' => 200], 'https');
$g = sc_gesamt($punkte);
echo json_encode(['ok' => true, 'beispiel' => true, 'url' => 'https://www.beispiel-betrieb.de/', 'host' => 'www.beispiel-betrieb.de', 'weiterleitungen' => 0, 'status' => 200, 'dauer_ms' => 0,
  'score' => $g['score'], 'urteil' => $g['urteil'], 'hebel' => $g['hebel'], 'punkte' => $punkte, 'hinweise' => []], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), "\n";
