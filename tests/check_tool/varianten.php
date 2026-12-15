<?php
// Texte aller Prüfpunkte in "gut" und "schlecht" (für die Browser-Messung der Vorschau; Texte kommen aus inc/site-check.php).
// Aufruf: php tests/check_tool/varianten.php > tools/check_tool/varianten.json
require __DIR__ . '/../../inc/site-check.php';
$gutF = ['scheme' => 'https', 'zertfehler' => false, 'antwort' => ['headers' => ['content-encoding' => 'gzip', 'cache-control' => 'max-age=3600'], 'zeit' => 0.5, 'ttfb' => 0.3, 'bytes' => 100000, 'gekappt' => false]];
$gutH = ['viewport' => 'width=device-width, initial-scale=1', 'title' => 'Malerbetrieb Muster in Ratingen', 'description' => str_repeat('a', 120), 'h1' => 1, 'h1_text' => 'x', 'img' => 3, 'img_ohne_alt' => 0,
  'impressum' => true, 'datenschutz' => true, 'tel' => true, 'mail' => true, 'formular' => true, 'og_title' => true, 'og_desc' => true, 'og_image' => true, 'schema_typen' => ['LocalBusiness']];
$schlF = ['scheme' => 'http', 'zertfehler' => false, 'antwort' => ['headers' => [], 'zeit' => 6.0, 'ttfb' => 4.0, 'bytes' => 2000000, 'gekappt' => false]];
$schlH = ['viewport' => '', 'title' => '', 'description' => '', 'h1' => 0, 'h1_text' => '', 'img' => 4, 'img_ohne_alt' => 4,
  'impressum' => false, 'datenschutz' => false, 'tel' => false, 'mail' => false, 'formular' => false, 'og_title' => false, 'og_desc' => false, 'og_image' => false, 'schema_typen' => []];
$out = ['gut' => [], 'schlecht' => []];
foreach (sc_bewerte($gutF, $gutH, ['art' => 'weiter', 'status' => 301], 'https') as $p) $out['gut'][$p['id']] = ['gruppe' => $p['gruppe'], 'titel' => $p['titel'], 'soll' => $p['soll'], 'max' => $p['max'], 'bedeutung' => $p['bedeutung']];
foreach (sc_bewerte($schlF, $schlH, ['art' => 'offen', 'status' => 200], 'http') as $p) $out['schlecht'][$p['id']] = ['bedeutung' => $p['bedeutung']];
echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), "\n";
