<?php
// Szenarien gegen tests/check_tool/fixture.php (siehe dort). Aufruf: php -d auto_prepend_file=tests/check_tool/sandbox-dns.php tests/check_tool/szenarien.php
require __DIR__ . '/../../inc/site-check.php';
$fail = 0;
function erwarte(string $name, string $url, string $fehler = '', ?callable $extra = null): void {
  global $fail;
  $t = microtime(true);
  $r = sc_pruefen($url);
  $ms = (int)((microtime(true) - $t) * 1000);
  $ok = $fehler === '' ? ($r['ok'] && (!$extra || $extra($r))) : (!$r['ok'] && $r['fehler'] === $fehler);
  $ist = $r['ok'] ? 'ok, Score ' . $r['score'] . ', Weiterleitungen ' . $r['weiterleitungen'] : 'Fehler ' . $r['fehler'];
  printf("%s %-34s erwartet %-16s ist %-34s %5d ms\n", $ok ? 'OK  ' : 'FAIL', $name, $fehler ?: 'ok', $ist, $ms);
  if (!$ok) $fail++;
}
erwarte('einfache Seite (nur http)', 'http://testseite.de/ok', '', fn($r) => $r['punkte'][0]['status'] === 'rot');
erwarte('3 Weiterleitungen erlaubt', 'http://testseite.de/r1', '', fn($r) => $r['weiterleitungen'] === 3);
erwarte('4 Weiterleitungen gesperrt', 'http://testseite.de/lang1', 'weiterleitungen');
erwarte('Weiterleitung auf internen Host', 'http://testseite.de/zu-intern', 'intern');
erwarte('Weiterleitung auf 169.254.169.254', 'http://testseite.de/zu-metadaten', 'ziel');
erwarte('Weiterleitung auf anderen Port', 'http://testseite.de/zu-port', 'ziel');
erwarte('Weiterleitung auf file://', 'http://testseite.de/zu-datei', 'ziel');
erwarte('evil-intern.de direkt', 'http://evil-intern.de/ok', 'intern');
erwarte('Domain nicht vorhanden (DNS)', 'https://gibt-es-nicht-test.de/', 'dns');
erwarte('Größenlimit 2 MB', 'http://testseite.de/gross', '', fn($r) => str_contains(json_encode($r['punkte'], JSON_UNESCAPED_UNICODE), 'größer als 2 MB'));
erwarte('Zeitlimit 8 s', 'http://testseite.de/langsam', 'zeit');
erwarte('PDF statt Seite', 'http://testseite.de/pdf', 'kein_html');
erwarte('Schutzseite (Bot-Schutz)', 'http://testseite.de/schutz', 'schutz');
erwarte('HTTP 503', 'http://testseite.de/fehler', 'status');
erwarte('gzip + Cache-Control', 'http://testseite.de/gzip', '', function ($r) { $m = []; foreach ($r['punkte'] as $p) $m[$p['id']] = $p['status']; return $m['kompression'] === 'gruen' && $m['caching'] === 'gruen'; });
erwarte('Port 22', 'http://testseite.de:22/', 'port');
erwarte('IP-Adresse', 'http://127.0.0.1/', 'adresse');
$p = sc_http_probe('testweiterleitung.de', 3.0);
printf("%s http->https Probe: %s\n", $p['art'] === 'weiter' ? 'OK  ' : 'FAIL', json_encode($p)); if ($p['art'] !== 'weiter') $fail++;
$p = sc_http_probe('testseite.de', 3.0);
printf("%s http ohne Weiterleitung: %s\n", $p['art'] === 'offen' ? 'OK  ' : 'FAIL', json_encode($p)); if ($p['art'] !== 'offen') $fail++;
echo $fail === 0 ? "ALLES OK\n" : "$fail FEHLER\n";
exit($fail === 0 ? 0 : 1);
