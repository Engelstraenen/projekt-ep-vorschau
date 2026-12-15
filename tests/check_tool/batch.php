<?php
// Stapeltest der Prüflogik: php [-d auto_prepend_file=tests/check_tool/sandbox-dns.php] tests/check_tool/batch.php <datei mit Adressen> > ergebnis.jsonl
// Pro Zeile eine Adresse; Ausgabe pro Adresse eine JSON-Zeile (Ergebnis, Punkte, Dauer). Nur für Tests, nicht im Deploy-Paket.
require __DIR__ . '/../../inc/site-check.php';
foreach (file($argv[1], FILE_IGNORE_NEW_LINES) as $z) {
  if (trim($z) === '' || $z[0] === '#') continue;
  [$eingabe, $art] = array_pad(explode("\t", $z), 2, '');
  $t = microtime(true);
  $r = sc_pruefen($eingabe);
  $aus = ['eingabe' => $eingabe, 'art' => $art, 'ok' => $r['ok'], 'ms' => (int)round((microtime(true) - $t) * 1000)];
  if ($r['ok']) {
    $aus += ['url' => $r['url'], 'score' => $r['score'], 'urteil' => $r['urteil'], 'status' => $r['status'], 'weiterleitungen' => $r['weiterleitungen'], 'dauer_ms' => $r['dauer_ms']];
    $aus['punkte'] = array_map(fn($p) => [$p['id'], $p['status'], $p['punkte'], $p['max'], $p['ist']], $r['punkte']);
    $aus['hinweise'] = $r['hinweise'];
  } else {
    $aus['fehler'] = $r['fehler']; $aus['meldung'] = $r['meldung'] ?? '';
  }
  echo json_encode($aus, JSON_UNESCAPED_UNICODE), "\n";
}
