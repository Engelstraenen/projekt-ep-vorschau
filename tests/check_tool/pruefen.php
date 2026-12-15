<?php
// Test der Prüflogik ohne Webserver: php tests/check_tool/pruefen.php <adresse> [--json]
// und Selbsttest der SSRF-Sperren: php tests/check_tool/ssrf.php
require __DIR__ . '/../../inc/site-check.php';
$a = $argv[1] ?? '';
$r = sc_pruefen($a);
if (in_array('--json', $argv, true)) { echo json_encode($r, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n"; exit; }
if (!$r['ok']) { echo "FEHLER: {$r['fehler']}\n"; exit(1); }
printf("%s -> %s | Score %d (%s) | %d ms | HTTP %d | Weiterleitungen %d\n", $a, $r['url'], $r['score'], $r['urteil'], $r['dauer_ms'], $r['status'], $r['weiterleitungen']);
foreach ($r['punkte'] as $p) printf("  %-6s %4.1f/%-4.1f %-14s %s\n", $p['status'], $p['punkte'], $p['max'], $p['id'], $p['ist']);
foreach ($r['hinweise'] as $h) echo "  Hinweis: $h\n";
echo '  Hebel: ', implode(', ', $r['hebel']), "\n";
