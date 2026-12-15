<?php
// Selbsttest: Adressprüfung und IP-Sperren (SSRF). Aufruf: php tests/check_tool/ssrf.php
require __DIR__ . '/../../inc/site-check.php';
$fail = 0;
function t(string $name, bool $ist): void { global $fail; echo ($ist ? 'OK   ' : 'FAIL ') . $name . "\n"; if (!$ist) $fail++; }
foreach (['127.0.0.1','10.1.2.3','172.16.0.1','172.31.255.255','192.168.1.1','169.254.169.254','100.64.0.1','0.0.0.0','224.0.0.1','255.255.255.255','198.18.0.1','192.0.2.5',
  '::1','::','fe80::1','fc00::1','fd12:3456::1','::ffff:127.0.0.1','::ffff:10.0.0.1','::ffff:169.254.169.254','64:ff9b::7f00:1','64:ff9b::a9fe:a9fe','2002:7f00:1::','2001:db8::1','ff02::1','::127.0.0.1','kein-ip'] as $ip)
  t("gesperrt: $ip", !sc_ip_public($ip));
foreach (['8.8.8.8','1.1.1.1','217.160.0.145','93.184.216.34','2606:4700:4700::1111','2a00:1450:4001:81a::200e','::ffff:8.8.8.8'] as $ip) t("erlaubt: $ip", sc_ip_public($ip));
foreach (['http://127.0.0.1/','https://localhost/','http://[::1]/','http://2130706433/','http://0x7f.0.0.1/','http://10.0.0.1/','ftp://example.org/','file:///etc/passwd','javascript:alert(1)',
  'http://user:pw@example.org/','https://example.org:8080/','https://example.org:22/','http://intranet/','http://foo.local/','http://x.internal/','https://example.org%00.evil.com/','gopher://example.org/','http://a b.de/','','   ',
  str_repeat('a', 400) . '.de','http://169.254.169.254/latest/meta-data/','http://metadata.google.internal/','https://example..org/','https://-bad.de/','data:text/html,x','//example.org'] as $u) {
  $r = sc_parse_url($u); t('abgelehnt: ' . substr($u, 0, 50), !$r['ok']);
}
foreach (['www.ihr-betrieb.de' => 'https://www.ihr-betrieb.de/', 'http://Beispiel.DE/Pfad?x=1#frag' => 'http://beispiel.de/Pfad?x=1', 'https://projektex.de:443/' => 'https://projektex.de/', 'example.org/a/b' => 'https://example.org/a/b', 'http://example.org:80' => 'http://example.org/'] as $in => $out) {
  $r = sc_parse_url($in); t("normalisiert: $in", $r['ok'] && $r['url'] === $out);
}
t('join relativ', sc_join_url('https://a.de/x/y', 'z') === 'https://a.de/x/z');
t('join absolut', sc_join_url('https://a.de/x/y', '/q') === 'https://a.de/q');
t('join schema-relativ', sc_join_url('https://a.de/', '//b.de/c') === 'https://b.de/c');
t('join javascript abgelehnt', sc_join_url('https://a.de/', 'javascript:x') === null);
t('join file abgelehnt', sc_join_url('https://a.de/', 'file:///etc/passwd') === null);
t('dns localhost-Name abgelehnt', !sc_parse_url('http://localhost')['ok']);
echo $fail === 0 ? "ALLES OK\n" : "$fail FEHLER\n";
exit($fail === 0 ? 0 : 1);
