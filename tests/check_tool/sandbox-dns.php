<?php
// Nur für Tests auf der Entwicklungsbox (dort liefert das DNS Adressen aus 198.18.0.0/15):
//   php -d auto_prepend_file=tests/check_tool/sandbox-dns.php ...
// Auf dem Webspace werden diese Konstanten nie gesetzt.
define('SC_TEST_SANDBOX_DNS', true);
// feste DNS-Antworten für die Test-Hosts (Gegenstelle: tests/check_tool/fixture.php auf 127.0.0.1:80)
define('SC_TEST_DNS', ['testseite.de' => '127.0.0.1', 'testweiterleitung.de' => '127.0.0.1', 'evil-intern.de' => '127.0.0.1', 'gibt-es-nicht-test.de' => '']);
// nur diese Hosts dürfen auf Loopback zeigen; evil-intern.de ist bewusst NICHT freigegeben und muss gesperrt werden
define('SC_TEST_LOOPBACK_HOSTS', ['testseite.de', 'testweiterleitung.de']);
