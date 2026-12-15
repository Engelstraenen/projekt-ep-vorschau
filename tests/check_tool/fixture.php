<?php
// Test-Gegenstelle für die Prüflogik (nur lokal, nie im Deploy: tests/ wird nicht hochgeladen).
// Start: sudo php -S 127.0.0.1:80 tests/check_tool/fixture.php   (Hosts testseite.de, evil-intern.de -> 127.0.0.1 in /etc/hosts)
$host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$html = '<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Testseite</title></head><body><h1>Test</h1><img src="a.png"><p>Hallo</p></body></html>';
if ($host === 'testweiterleitung.de') { header('Location: https://testweiterleitung.de/', true, 301); exit; }
switch ($path) {
  case '/': case '/ok': echo $html; break;
  case '/r1': header('Location: /r2', true, 302); break;
  case '/r2': header('Location: /r3', true, 302); break;
  case '/r3': header('Location: /ok', true, 302); break;
  case '/lang1': header('Location: /lang2', true, 302); break;
  case '/lang2': header('Location: /lang3', true, 302); break;
  case '/lang3': header('Location: /lang4', true, 302); break;
  case '/lang4': header('Location: /ok', true, 302); break;
  case '/zu-intern': header('Location: http://evil-intern.de/ok', true, 302); break;
  case '/zu-metadaten': header('Location: http://169.254.169.254/latest/meta-data/', true, 302); break;
  case '/zu-port': header('Location: http://testseite.de:8080/ok', true, 302); break;
  case '/zu-datei': header('Location: file:///etc/passwd', true, 302); break;
  case '/gross': header('Content-Type: text/html'); echo '<html><head><title>x</title></head><body>'; for ($i = 0; $i < 3000; $i++) echo str_repeat('<p>Fuellung Fuellung Fuellung Fuellung</p>', 25), "\n"; break;
  case '/langsam': sleep(12); echo $html; break;
  case '/pdf': header('Content-Type: application/pdf'); echo "%PDF-1.4 test"; break;
  case '/gzip': ob_start('ob_gzhandler'); header('Cache-Control: max-age=3600'); echo str_repeat($html, 40); break;
  case '/schutz': echo '<!DOCTYPE html><html><head><meta charset="utf8"><title>Einen Moment bitte …</title><script>setTimeout(function(){location.reload()},5000)</script></head><body><div id="text">Einen Moment bitte</div></body></html>'; break;
  case '/fehler': http_response_code(503); echo 'down'; break;
  default: http_response_code(404); echo 'nicht da';
}
