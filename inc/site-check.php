<?php
/**
 * PROJEKT EX – Website-Check: Prüflogik (IONOS Webhosting, PHP 8.x, cURL + DOM)
 * Wird von check-api.php eingebunden. Keine Ausgabe, keine Sitzung, keine Speicherung von Adressen oder Inhalten.
 *
 * Schutz (SSRF und Missbrauch):
 *  - nur http/https, nur Port 80/443, keine Zugangsdaten in der Adresse, nur Domainnamen (keine IP-Adressen)
 *  - DNS wird selbst aufgelöst; private, Loopback-, Link-Local-, Carrier-NAT-, Dokumentations- und Multicast-Adressen
 *    (IPv4 und IPv6, auch eingebettet in ::ffff:/NAT64/6to4) werden gesperrt, bei jeder Weiterleitung erneut
 *  - die geprüfte Adresse wird per CURLOPT_RESOLVE festgenagelt (kein zweites DNS = kein DNS-Rebinding)
 *  - höchstens 3 Weiterleitungen (selbst verfolgt), Gesamtzeit 8 s, höchstens 2 MB Antwort
 */
declare(strict_types=1);

const SC_MAX_BYTES = 2 * 1024 * 1024;
const SC_MAX_REDIRECTS = 3;
const SC_TOTAL_SECONDS = 8.0;
const SC_UA = 'PROJEKT-EX-Website-Check/1.0 (+https://projektex.de/check/)';

/* ---------- Adresse prüfen ---------- */

/** @return array{ok:bool, fehler?:string, scheme?:string, host?:string, port?:int, pfad?:string, url?:string} */
function sc_parse_url(string $eingabe, bool $standardHttps = true): array {
  $u = trim($eingabe);
  if ($u === '' || strlen($u) > 300 || preg_match('/[\x00-\x20\x7f]/', $u)) return ['ok' => false, 'fehler' => 'adresse'];
  if (!preg_match('~^[a-z][a-z0-9+.\-]*://~i', $u)) {
    if (preg_match('~^[a-z][a-z0-9+.\-]*:~i', $u) && !preg_match('~^[^/?#]+\.[^/?#]*:\d+~', $u)) return ['ok' => false, 'fehler' => 'schema'];
    $u = ($standardHttps ? 'https://' : 'http://') . $u;
  }
  $p = parse_url($u);
  if ($p === false || empty($p['host']) || empty($p['scheme'])) return ['ok' => false, 'fehler' => 'adresse'];
  $scheme = strtolower((string)$p['scheme']);
  if ($scheme !== 'http' && $scheme !== 'https') return ['ok' => false, 'fehler' => 'schema'];
  if (isset($p['user']) || isset($p['pass'])) return ['ok' => false, 'fehler' => 'adresse'];
  $port = isset($p['port']) ? (int)$p['port'] : ($scheme === 'https' ? 443 : 80);
  if ($port !== 80 && $port !== 443) return ['ok' => false, 'fehler' => 'port'];
  $host = strtolower(rtrim((string)$p['host'], '.'));
  if (preg_match('/[^\x00-\x7f]/', $host)) {
    if (!function_exists('idn_to_ascii')) return ['ok' => false, 'fehler' => 'adresse'];
    $a = idn_to_ascii($host, IDNA_DEFAULT, INTL_IDNA_VARIANT_UTS46);
    if (!is_string($a) || $a === '') return ['ok' => false, 'fehler' => 'adresse'];
    $host = $a;
  }
  if (strlen($host) > 253 || !preg_match('/^(?:[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9\-]{2,59})$/', $host)) {
    return ['ok' => false, 'fehler' => 'adresse'];   // IP-Adressen, "localhost", Hosts ohne Punkt: abgelehnt
  }
  if (preg_match('/\.(local|localhost|internal|intranet|lan|corp|home|test|invalid|onion|arpa)$/', $host)) return ['ok' => false, 'fehler' => 'intern'];
  $pfad = ($p['path'] ?? '') === '' ? '/' : (string)$p['path'];
  if (isset($p['query']) && $p['query'] !== '') $pfad .= '?' . $p['query'];
  if (strlen($pfad) > 255) return ['ok' => false, 'fehler' => 'adresse'];
  $std = $scheme === 'https' ? 443 : 80;
  $url = $scheme . '://' . $host . ($port !== $std ? ':' . $port : '') . $pfad;
  return ['ok' => true, 'scheme' => $scheme, 'host' => $host, 'port' => $port, 'pfad' => $pfad, 'url' => $url];
}

/** Relative Weiterleitung gegen die aktuelle Adresse auflösen */
function sc_join_url(string $base, string $loc): ?string {
  $loc = trim($loc);
  if ($loc === '' || preg_match('/[\x00-\x20\x7f]/', $loc)) return null;
  if (preg_match('~^[a-z][a-z0-9+.\-]*:~i', $loc)) return preg_match('~^https?://~i', $loc) ? $loc : null;
  $b = parse_url($base);
  if (!$b || empty($b['scheme']) || empty($b['host'])) return null;
  $origin = $b['scheme'] . '://' . $b['host'] . (isset($b['port']) ? ':' . $b['port'] : '');
  if (str_starts_with($loc, '//')) return $b['scheme'] . ':' . $loc;
  if ($loc[0] === '/') return $origin . $loc;
  if ($loc[0] === '?') return $origin . ($b['path'] ?? '/') . $loc;
  if ($loc[0] === '#') return $base;
  $dir = preg_replace('~/[^/]*$~', '/', $b['path'] ?? '/');
  return $origin . $dir . $loc;
}

/* ---------- IP-Prüfung ---------- */

/** @param array<int,array{0:string,1:int}> $netze */
function sc_in_netze(string $bin, array $netze): bool {
  foreach ($netze as [$netz, $bits]) {
    $n = inet_pton($netz);
    if ($n === false || strlen($n) !== strlen($bin)) continue;
    $voll = intdiv($bits, 8);
    if ($voll > 0 && substr($bin, 0, $voll) !== substr($n, 0, $voll)) continue;
    $rest = $bits % 8;
    if ($rest > 0) {
      $mask = (0xFF << (8 - $rest)) & 0xFF;
      if ((ord($bin[$voll]) & $mask) !== (ord($n[$voll]) & $mask)) continue;
    }
    return true;
  }
  return false;
}

/** true nur für öffentlich routbare Adressen */
function sc_ip_public(string $ip): bool {
  $bin = @inet_pton($ip);
  if ($bin === false) return false;
  if (strlen($bin) === 4) {
    static $v4 = [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
      ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
      ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]];
    // Nur für Tests in der Sandbox der Entwicklungsbox: dort liefert das DNS Adressen aus 198.18.0.0/15. Auf dem Webspace ist die Konstante nie gesetzt.
    if (defined('SC_TEST_SANDBOX_DNS') && SC_TEST_SANDBOX_DNS === true && str_starts_with($ip, '198.18.')) return true;
    return !sc_in_netze($bin, $v4);
  }
  if (strlen($bin) !== 16) return false;
  // eingebettete IPv4-Adressen (::ffff:a.b.c.d, NAT64 64:ff9b::/96, 6to4 2002::/16, ::a.b.c.d) einzeln prüfen
  if (sc_in_netze($bin, [['::ffff:0:0', 96], ['64:ff9b::', 96], ['::', 96]])) {
    if ($bin === str_repeat("\0", 16) || $bin === str_repeat("\0", 15) . "\1") return false;
    return sc_ip_public(inet_ntop(substr($bin, 12, 4)));
  }
  if (sc_in_netze($bin, [['2002::', 16]])) return sc_ip_public(inet_ntop(substr($bin, 2, 4)));
  static $v6 = [['::', 128], ['::1', 128], ['100::', 64], ['2001::', 32], ['2001:db8::', 32], ['2001:10::', 28], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8]];
  if (sc_in_netze($bin, $v6)) return false;
  return true;
}

/** @return array{ok:bool, ips?:array<int,string>, fehler?:string} alle Antworten müssen öffentlich sein */
function sc_resolve(string $host): array {
  $ips = [];
  if (defined('SC_TEST_DNS') && isset(SC_TEST_DNS[$host])) {   // nur Tests: feste DNS-Antworten; Loopback nur für ausdrücklich freigegebene Testhosts
    $ip = SC_TEST_DNS[$host];
    if ($ip === '') return ['ok' => false, 'fehler' => 'dns'];   // nur Tests: Domain existiert nicht (NXDOMAIN)
    if (!sc_ip_public($ip) && !(defined('SC_TEST_LOOPBACK_HOSTS') && in_array($host, (array)SC_TEST_LOOPBACK_HOSTS, true))) return ['ok' => false, 'fehler' => 'intern'];
    return ['ok' => true, 'ips' => [$ip]];
  }
  $rec = @dns_get_record($host, DNS_A + DNS_AAAA);
  if (is_array($rec)) foreach ($rec as $r) {
    if (!empty($r['ip'])) $ips[] = (string)$r['ip'];
    if (!empty($r['ipv6'])) $ips[] = (string)$r['ipv6'];
  }
  if (!$ips) { $g = @gethostbynamel($host); if (is_array($g)) $ips = $g; }
  $ips = array_values(array_unique($ips));
  if (!$ips) return ['ok' => false, 'fehler' => 'dns'];
  foreach ($ips as $ip) {
    if (!sc_ip_public($ip)) return ['ok' => false, 'fehler' => 'intern'];
  }
  usort($ips, fn($a, $b) => (int)str_contains($a, ':') <=> (int)str_contains($b, ':'));   // IPv4 zuerst
  return ['ok' => true, 'ips' => $ips];
}

/* ---------- Abruf ---------- */

/**
 * Ein einzelner Abruf ohne automatisches Folgen von Weiterleitungen.
 * @return array<string,mixed>
 */
function sc_request(string $url, string $ip, int $port, string $host, float $zeit, bool $nurKopf = false, bool $zertPruefen = true): array {
  $res = ['status' => 0, 'headers' => [], 'body' => '', 'gekappt' => false, 'fehler' => '', 'curl' => 0, 'zeit' => 0.0, 'ttfb' => 0.0, 'bytes' => 0];
  $ch = curl_init($url);
  if ($ch === false) { $res['fehler'] = 'curl'; return $res; }
  $res_ip = str_contains($ip, ':') ? '[' . $ip . ']' : $ip;
  $kopf = [];
  $body = '';
  $gekappt = false;
  curl_setopt_array($ch, [
    CURLOPT_RESOLVE => [$host . ':' . $port . ':' . $res_ip],
    CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
    CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_MAXREDIRS => 0,
    CURLOPT_TIMEOUT_MS => max(500, (int)($zeit * 1000)),
    CURLOPT_CONNECTTIMEOUT_MS => max(500, (int)(min($zeit, 4.0) * 1000)),
    CURLOPT_USERAGENT => SC_UA,
    CURLOPT_HTTPHEADER => ['Accept: text/html,application/xhtml+xml;q=0.9,*/*;q=0.5', 'Accept-Language: de-DE,de;q=0.9,en;q=0.5'],
    CURLOPT_ENCODING => '',
    CURLOPT_SSL_VERIFYPEER => $zertPruefen,
    CURLOPT_SSL_VERIFYHOST => $zertPruefen ? 2 : 0,
    CURLOPT_NOBODY => $nurKopf,
    CURLOPT_HEADERFUNCTION => function ($c, string $z) use (&$kopf): int {
      if (strlen($z) > 8192 || count($kopf) > 200) return 0;
      if (preg_match('~^HTTP/\S+\s+(\d{3})~', $z, $m)) { $kopf = ['_status' => $m[1]]; return strlen($z); }
      if (strpos($z, ':') !== false) { [$k, $v] = explode(':', $z, 2); $kopf[strtolower(trim($k))] = trim($v); }
      return strlen($z);
    },
    CURLOPT_WRITEFUNCTION => function ($c, string $d) use (&$body, &$gekappt): int {
      $body .= $d;
      if (strlen($body) > SC_MAX_BYTES) { $body = substr($body, 0, SC_MAX_BYTES); $gekappt = true; return 0; }
      return strlen($d);
    },
  ]);
  curl_exec($ch);
  $errno = curl_errno($ch);
  $res['curl'] = $errno;
  $res['status'] = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
  $res['zeit'] = (float)curl_getinfo($ch, CURLINFO_TOTAL_TIME);
  $res['ttfb'] = (float)curl_getinfo($ch, CURLINFO_STARTTRANSFER_TIME);
  $res['bytes'] = strlen($body);
  curl_close($ch);
  $res['headers'] = $kopf;
  $res['body'] = $body;
  $res['gekappt'] = $gekappt;
  if ($errno !== 0 && !($gekappt && $errno === 23)) $res['fehler'] = 'curl' . $errno;
  return $res;
}

/**
 * Seite abrufen: Weiterleitungen selbst verfolgen (höchstens 3), jedes Ziel neu prüfen.
 * @return array<string,mixed>
 */
function sc_fetch_chain(string $startUrl, float $ende): array {
  $url = $startUrl;
  $kette = [];
  $zertFehler = false;
  for ($hop = 0; $hop <= SC_MAX_REDIRECTS; $hop++) {
    $rest = $ende - microtime(true);
    if ($rest < 0.8) return ['ok' => false, 'fehler' => 'zeit', 'kette' => $kette];
    $pu = sc_parse_url($url, true);
    if (!$pu['ok']) return ['ok' => false, 'fehler' => $hop === 0 ? ($pu['fehler'] ?? 'adresse') : 'ziel', 'kette' => $kette];
    $dns = sc_resolve($pu['host']);
    if (!$dns['ok']) return ['ok' => false, 'fehler' => $dns['fehler'] === 'intern' ? 'intern' : 'dns', 'kette' => $kette];
    $ip = $dns['ips'][0];
    $r = sc_request($pu['url'], $ip, $pu['port'], $pu['host'], $rest, false, !$zertFehler);
    if (in_array($r['curl'], [35, 51, 58, 59, 60, 64, 66, 77, 82, 83, 90, 91], true) && !$zertFehler && $pu['scheme'] === 'https') {
      $zertFehler = true;   // Zertifikat fehlerhaft: einmal ohne Prüfung weitermachen und als Befund melden
      $r = sc_request($pu['url'], $ip, $pu['port'], $pu['host'], max(0.8, $ende - microtime(true)), false, false);
    }
    $kette[] = ['url' => $pu['url'], 'status' => $r['status']];
    if ($r['fehler'] !== '' || $r['status'] === 0) {
      return ['ok' => false, 'fehler' => ($r['curl'] === 28 ? 'zeit' : ($zertFehler ? 'zertifikat' : 'verbindung')), 'kette' => $kette, 'zertfehler' => $zertFehler];
    }
    if ($r['status'] >= 300 && $r['status'] < 400 && !empty($r['headers']['location'])) {
      if ($hop === SC_MAX_REDIRECTS) return ['ok' => false, 'fehler' => 'weiterleitungen', 'kette' => $kette];
      $next = sc_join_url($pu['url'], (string)$r['headers']['location']);
      if ($next === null) return ['ok' => false, 'fehler' => 'ziel', 'kette' => $kette];
      $url = $next;
      continue;
    }
    return ['ok' => true, 'antwort' => $r, 'url' => $pu['url'], 'host' => $pu['host'], 'scheme' => $pu['scheme'], 'kette' => $kette, 'zertfehler' => $zertFehler, 'weiterleitungen' => $hop];
  }
  return ['ok' => false, 'fehler' => 'weiterleitungen', 'kette' => $kette];
}

/** Aufruf über http:// (nur Kopfzeilen): führt er auf https? @return array{art:string, status:int} art = weiter|offen|zu */
function sc_http_probe(string $host, float $zeit): array {
  $dns = sc_resolve($host);
  if (!$dns['ok'] || $zeit < 0.6) return ['art' => 'zu', 'status' => 0];
  $r = sc_request('http://' . $host . '/', $dns['ips'][0], 80, $host, min($zeit, 3.0), true, true);
  if ($r['status'] === 0) return ['art' => 'zu', 'status' => 0];
  $loc = (string)($r['headers']['location'] ?? '');
  if ($r['status'] >= 300 && $r['status'] < 400 && $loc !== '') {
    $n = sc_join_url('http://' . $host . '/', $loc);
    return ['art' => ($n !== null && str_starts_with(strtolower($n), 'https://')) ? 'weiter' : 'offen', 'status' => $r['status']];
  }
  return ['art' => 'offen', 'status' => $r['status']];
}

/* ---------- HTML auswerten ---------- */

function sc_kurz(string $s, int $max = 160): string {
  $s = trim(preg_replace('/\s+/u', ' ', $s) ?? '');
  return mb_strlen($s) > $max ? mb_substr($s, 0, $max - 1) . '…' : $s;
}

/** @return array<string,mixed> */
function sc_parse_html(string $html, string $contentType): array {
  $charset = '';
  if (preg_match('/charset=([\w\-]+)/i', $contentType, $m)) $charset = strtolower($m[1]);
  elseif (preg_match('/<meta[^>]+charset=["\']?([\w\-]+)/i', substr($html, 0, 4096), $m)) $charset = strtolower($m[1]);
  if ($charset !== '' && $charset !== 'utf-8' && $charset !== 'utf8') {
    $conv = @mb_convert_encoding($html, 'UTF-8', $charset === 'iso-8859-1' ? 'Windows-1252' : $charset);
    if (is_string($conv)) $html = $conv;
  } elseif (!mb_check_encoding($html, 'UTF-8')) {
    $html = (string)mb_convert_encoding($html, 'UTF-8', 'Windows-1252');
  }
  // Der Text ist jetzt UTF-8. Eine alte Meta-Angabe (z. B. windows-1252) würde libxml sonst ein zweites Mal umwandeln (Umlaute kaputt).
  $html = (string)preg_replace('/(<meta\b[^>]*?charset\s*=\s*["\']?)[\w\-:]+/i', '$1utf-8', $html, 2);
  $prev = libxml_use_internal_errors(true);
  $dom = new DOMDocument();
  $dom->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING | LIBXML_COMPACT);
  libxml_clear_errors();
  libxml_use_internal_errors($prev);
  $xp = new DOMXPath($dom);
  $lc = fn(string $attr) => "translate($attr,'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')";
  $meta = function (string $attr, string $name) use ($xp, $lc): string {
    $n = $xp->query('//meta[' . $lc('@' . $attr) . "='" . $name . "']/@content");
    return ($n && $n->length) ? trim((string)$n->item(0)->nodeValue) : '';
  };
  $out = [];
  $t = $xp->query('//head//title | //title');
  $out['title'] = ($t && $t->length) ? sc_kurz((string)$t->item(0)->textContent, 200) : '';
  $out['description'] = sc_kurz($meta('name', 'description'), 400);
  $out['viewport'] = sc_kurz($meta('name', 'viewport'), 200);
  $out['h1'] = $xp->query('//h1')->length;
  $h = $xp->query('//h1');
  $out['h1_text'] = ($h && $h->length) ? sc_kurz((string)$h->item(0)->textContent, 120) : '';
  $imgs = $xp->query('//img');
  $out['img'] = $imgs ? $imgs->length : 0;
  $out['img_ohne_alt'] = $xp->query('//img[not(@alt)]')->length;
  $links = $xp->query('//a[@href]');
  $imp = false; $dat = false; $tel = false; $mail = false;
  if ($links) foreach ($links as $a) {
    /** @var DOMElement $a */
    $href = strtolower(trim($a->getAttribute('href')));
    $txt = strtolower(trim(preg_replace('/\s+/u', ' ', $a->textContent) ?? ''));
    $hay = $href . ' ' . $txt . ' ' . strtolower($a->getAttribute('title'));
    if (preg_match('/impressum|imprint|legal[ -]?notice|anbieterkennzeichnung/', $hay)) $imp = true;
    if (preg_match('/datenschutz|privacy|data-protection|dsgvo/', $hay)) $dat = true;
    if (str_starts_with($href, 'tel:')) $tel = true;
    if (str_starts_with($href, 'mailto:')) $mail = true;
  }
  $impB = false; $datB = false;
  $knoepfe = $xp->query('//button | //*[@role="button"] | //a[not(@href)] | //*[@onclick]');
  if ($knoepfe) foreach ($knoepfe as $k) {
    $kt = strtolower(trim(preg_replace('/\s+/u', ' ', $k->textContent) ?? ''));
    if ($kt === '' || mb_strlen($kt) > 60) continue;
    if (preg_match('/impressum|imprint|legal notice/', $kt)) $impB = true;
    if (preg_match('/datenschutz|privacy/', $kt)) $datB = true;
  }
  $out['impressum'] = $imp; $out['datenschutz'] = $dat; $out['tel'] = $tel; $out['mail'] = $mail;
  $out['impressum_knopf'] = !$imp && $impB; $out['datenschutz_knopf'] = !$dat && $datB;
  $out['formular'] = false;
  $forms = $xp->query('//form');
  if ($forms) foreach ($forms as $fo) {
    /** @var DOMElement $fo */
    $kennung = strtolower($fo->getAttribute('role') . ' ' . $fo->getAttribute('action') . ' ' . $fo->getAttribute('id') . ' ' . $fo->getAttribute('class') . ' ' . $fo->getAttribute('name'));
    if (preg_match('/search|suche|suchen|find|query/', $kennung)) continue;
    if ($xp->query('.//input[' . $lc('@type') . "='search']", $fo)->length) continue;
    if ($xp->query('.//textarea', $fo)->length) { $out['formular'] = true; break; }
    $felder = 0;
    foreach ($xp->query('.//input[not(@type) or ' . $lc('@type') . "='text' or " . $lc('@type') . "='email' or " . $lc('@type') . "='tel']", $fo) as $in) {
      /** @var DOMElement $in */
      if (preg_match('/^(q|s|search|suche|suchbegriff|query|keyword|term)$/i', $in->getAttribute('name'))) continue;
      $felder++;
    }
    if ($felder >= 2) { $out['formular'] = true; break; }   // ein einzelnes E-Mail-Feld ist eine Newsletter-Anmeldung, kein Kontaktformular
  }
  $out['og_title'] = $meta('property', 'og:title') !== '';
  $out['og_desc'] = $meta('property', 'og:description') !== '';
  $out['og_image'] = $meta('property', 'og:image') !== '';
  $types = [];
  $ld = $xp->query('//script[' . $lc('@type') . "='application/ld+json']");
  if ($ld) foreach ($ld as $s) {
    $j = json_decode((string)$s->textContent, true);
    if (is_array($j)) sc_sammle_typen($j, $types, 0);
  }
  $md = $xp->query('//*[@itemtype]/@itemtype');
  if ($md) foreach ($md as $n) $types[] = basename(rtrim((string)$n->nodeValue, '/'));
  $out['schema_typen'] = array_values(array_unique(array_slice($types, 0, 30)));
  $body = $xp->query('//body');
  $text = ($body && $body->length) ? preg_replace('/\s+/u', ' ', (string)$body->item(0)->textContent) : '';
  $out['tel_text'] = !$tel && (bool)preg_match('/(?:tel(?:efon)?|fon|mobil|handy|anruf\w*|ruf)[\s.:]*(?:\+49|0049|\(?0\)?)[\s\d()\/.\-]{7,}/iu', (string)$text);
  $out['mail_text'] = !$mail && (bool)preg_match('/[A-Za-z0-9._%+\-]+\s?(?:@|\[at\]|\(at\))\s?[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/u', (string)$text);
  $out['textlaenge'] = mb_strlen(trim((string)$text));
  $out['skripte'] = $xp->query('//script')->length;
  $out['links'] = $links ? $links->length : 0;
  $out['canonical'] = $xp->query('//link[' . $lc('@rel') . "='canonical']")->length > 0;
  $out['lang'] = ($dom->documentElement && $dom->documentElement->hasAttribute('lang'));
  return $out;
}

function sc_sammle_typen($j, array &$typen, int $tiefe): void {
  if ($tiefe > 6 || !is_array($j)) return;
  if (isset($j['@type'])) foreach ((array)$j['@type'] as $t) if (is_string($t)) $typen[] = $t;
  foreach ($j as $v) if (is_array($v)) sc_sammle_typen($v, $typen, $tiefe + 1);
}

/* ---------- Bewertung ---------- */

const SC_LOKAL = ['localbusiness', 'store', 'restaurant', 'foodestablishment', 'cafeorcoffeeshop', 'bakery', 'barorpub', 'hotel', 'lodgingbusiness',
  'autorepair', 'autodealer', 'automotivebusiness', 'dentist', 'physician', 'medicalbusiness', 'medicalclinic', 'healthandbeautybusiness', 'hairsalon', 'beautysalon',
  'dayspa', 'gym', 'sportsactivitylocation', 'legalservice', 'attorney', 'notary', 'accountingservice', 'financialservice', 'insuranceagency', 'realestateagent',
  'homeandconstructionbusiness', 'electrician', 'plumber', 'roofingcontractor', 'locksmith', 'generalcontractor', 'housepainter', 'movingcompany', 'professionalservice',
  'childcare', 'veterinarycare', 'pharmacy', 'optician', 'florist', 'shoestore', 'clothingstore', 'furniturestore', 'grocerystore', 'travelagency', 'drivingschool', 'cleaningservice'];

function sc_status(float $punkte, float $max): string {
  if ($max <= 0) return 'info';
  $q = $punkte / $max;
  return $q >= 0.8 ? 'gruen' : ($q >= 0.4 ? 'gelb' : 'rot');
}

/** Ein Prüfpunkt. $texte: status => [ist, bedeutung]. */
function sc_punkt(string $id, string $gruppe, string $titel, string $soll, float $punkte, float $max, string $ist, string $bedeutung, string $status = ''): array {
  return ['id' => $id, 'gruppe' => $gruppe, 'titel' => $titel, 'soll' => $soll, 'punkte' => round($punkte, 1), 'max' => $max,
    'status' => $status !== '' ? $status : sc_status($punkte, $max), 'ist' => $ist, 'bedeutung' => $bedeutung];
}

/**
 * Alle Prüfpunkte aus Abruf-Ergebnis und HTML.
 * @param array<string,mixed> $f Ergebnis von sc_fetch_chain (ok = true)
 * @param array{art:string,status:int} $probe
 * @return array<int,array<string,mixed>>
 */
function sc_bewerte(array $f, array $h, array $probe, string $startScheme): array {
  $r = $f['antwort'];
  $hd = $r['headers'];
  $c = [];
  $sek = fn(float $s) => str_replace('.', ',', number_format($s, 1)) . ' s';
  $kb = fn(int $b) => $b >= 1048576 ? str_replace('.', ',', number_format($b / 1048576, 1)) . ' MB' : number_format((int)round($b / 1024), 0, ',', '.') . ' KB';

  // 1 Sicherheit
  if ($f['scheme'] === 'https' && empty($f['zertfehler'])) {
    $c[] = sc_punkt('https', 'Sicherheit', 'Verschlüsselte Verbindung (HTTPS)', 'Immer HTTPS mit gültigem Zertifikat', 12, 12, 'Die Seite läuft über HTTPS.', 'Besucher sehen das Schloss-Symbol statt einer Warnung. Google bevorzugt gesicherte Seiten.');
  } elseif ($f['scheme'] === 'https') {
    $c[] = sc_punkt('https', 'Sicherheit', 'Verschlüsselte Verbindung (HTTPS)', 'Immer HTTPS mit gültigem Zertifikat', 4, 12, 'HTTPS ist eingerichtet, aber das Zertifikat wird nicht akzeptiert.', 'Browser zeigen eine Sicherheitswarnung, bevor die Seite erscheint. Viele Besucher brechen dann ab.', 'rot');
  } else {
    $c[] = sc_punkt('https', 'Sicherheit', 'Verschlüsselte Verbindung (HTTPS)', 'Immer HTTPS mit gültigem Zertifikat', 0, 12, 'Die Seite ist nur ohne Verschlüsselung erreichbar.', 'Browser markieren sie als „Nicht sicher“. Das kostet Vertrauen, und Eingaben in Formularen sind nicht geschützt.');
  }
  if ($probe['art'] === 'weiter') {
    $c[] = sc_punkt('weiterleitung', 'Sicherheit', 'Weiterleitung von http auf https', 'http:// leitet automatisch auf https:// um', 5, 5, 'Der Aufruf mit http:// führt automatisch auf die gesicherte Seite.', 'Wer die Adresse ohne https eintippt oder einem alten Link folgt, landet trotzdem auf der sicheren Version.');
  } elseif ($probe['art'] === 'offen') {
    $c[] = sc_punkt('weiterleitung', 'Sicherheit', 'Weiterleitung von http auf https', 'http:// leitet automatisch auf https:// um', 0, 5, 'Unter http:// wird die Seite ohne Weiterleitung ausgeliefert.', 'Alte Links und Eingaben ohne https landen auf einer ungesicherten Version. Google sieht zwei Fassungen derselben Seite.');
  } else {
    $c[] = sc_punkt('weiterleitung', 'Sicherheit', 'Weiterleitung von http auf https', 'http:// leitet automatisch auf https:// um', 2, 5, 'Unter http:// konnten wir die Seite nicht erreichen.', 'Wer die Adresse ohne https eintippt, landet womöglich bei einer Fehlermeldung statt bei Ihrer Website.', 'gelb');
  }

  // 2 Geschwindigkeit
  $z = (float)$r['zeit'];
  $p = $z < 1.0 ? 9 : ($z < 2.5 ? 5 : ($z < 5 ? 2 : 0));
  $c[] = sc_punkt('ladezeit', 'Geschwindigkeit', 'Antwortzeit der Seite', 'Unter 1 Sekunde bis die Seite beim Besucher ankommt', $p, 9,
    'Die Seite kam nach ' . $sek($z) . ' an (erste Antwort nach ' . $sek((float)$r['ttfb']) . '). Gemessen wurde nur der Seitentext, Bilder und Videos kommen noch dazu.',
    $p >= 9 ? 'Die Seite reagiert flott. Besucher müssen nicht warten.' : ($p >= 5 ? 'Das geht schneller. Jede zusätzliche Sekunde kostet Besucher, besonders am Handy.' : 'Das ist langsam. Viele Besucher warten nicht und gehen zum nächsten Betrieb.'));
  $b = (int)$r['bytes'];
  if ($r['gekappt']) { $p = 0; $ist = 'Der Seitentext ist größer als 2 MB. Mehr wurde nicht geladen.'; }
  else { $p = $b < 500000 ? 4 : ($b < 1500000 ? 2 : 0); $ist = 'Der Seitentext ist ' . $kb($b) . ' groß (ohne Bilder und Videos).'; }
  $c[] = sc_punkt('groesse', 'Geschwindigkeit', 'Größe der Seite (HTML)', 'Unter 500 KB', $p, 4, $ist,
    $p >= 4 ? 'Schlank. Das lädt auch bei schwachem Mobilfunk zügig.' : ($p >= 2 ? 'Etwas schwer. Bei schlechtem Empfang dauert der Aufbau spürbar.' : 'Sehr schwer. Auf dem Handy bei schlechtem Netz dauert das lange und verbraucht Datenvolumen.'));
  $enc = strtolower((string)($hd['content-encoding'] ?? ''));
  $komp = in_array($enc, ['gzip', 'br', 'deflate', 'zstd'], true);
  $c[] = sc_punkt('kompression', 'Geschwindigkeit', 'Komprimierte Übertragung', 'gzip oder Brotli eingeschaltet', $komp ? 4 : ($b < 2000 ? 4 : 0), 4,
    $komp ? 'Die Seite wird komprimiert (' . ['br' => 'Brotli', 'gzip' => 'gzip', 'deflate' => 'deflate', 'zstd' => 'zstd'][$enc] . ') übertragen.' : 'Die Seite wird unkomprimiert übertragen.',
    $komp ? 'Weniger Daten, schnellere Anzeige, besonders im Mobilfunknetz.' : 'Der Server schickt mehr Daten als nötig. Mit einer Einstellung am Server wird die Seite spürbar schneller.');
  $cc = strtolower((string)($hd['cache-control'] ?? ''));
  $hatAlter = (bool)preg_match('/(?<![\w\-])max-age=([1-9]\d*)/', $cc) || (!empty($hd['expires']) && !preg_match('/no-store|no-cache|max-age=0/', $cc));
  $verbot = (bool)preg_match('/no-store/', $cc);
  $hatVal = !empty($hd['etag']) || !empty($hd['last-modified']);
  $p = $hatAlter ? 3 : ($verbot ? 0 : ($hatVal ? 2 : 0));
  $c[] = sc_punkt('caching', 'Geschwindigkeit', 'Zwischenspeicher (Caching)', 'Cache-Control mit Laufzeit gesetzt', $p, 3,
    $hatAlter ? 'Der Server gibt eine Cache-Dauer vor.' : ($verbot ? 'Der Server verbietet das Zwischenspeichern der Seite.' : ($hatVal ? 'Der Server nennt keine feste Speicherdauer. Bei jedem Besuch muss der Browser erst nachfragen, ob sich etwas geändert hat.' : ($cc !== '' ? 'Der Server erlaubt kein dauerhaftes Zwischenspeichern.' : 'Es sind keine Cache-Angaben gesetzt.'))),
    $hatAlter ? 'Wiederkehrende Besucher laden die Seite deutlich schneller.' : ($hatVal && !$verbot ? 'Das funktioniert, ist aber langsamer als nötig. Mit einer Speicherdauer für Bilder und Gestaltung laden wiederkehrende Besucher spürbar schneller.' : 'Wiederkehrende Besucher laden jedes Mal alles neu. Das ist unnötig langsam.'));

  // 3 Handy
  $vp = strtolower($h['viewport']);
  if ($vp !== '' && str_contains($vp, 'width=device-width')) $c[] = sc_punkt('viewport', 'Handy', 'Darstellung auf dem Handy', 'Viewport-Angabe mit width=device-width', 10, 10, 'Die Seite meldet sich als handytauglich an (Viewport gesetzt).', 'Auf Smartphones wird die Seite in passender Größe angezeigt, nicht als winziges Desktop-Bild.');
  elseif ($vp !== '') $c[] = sc_punkt('viewport', 'Handy', 'Darstellung auf dem Handy', 'Viewport-Angabe mit width=device-width', 4, 10, 'Eine Viewport-Angabe gibt es, aber ohne width=device-width.', 'Auf dem Handy kann die Seite verkleinert oder verzerrt erscheinen. Das lässt sich meist mit einer Zeile beheben.', 'gelb');
  else $c[] = sc_punkt('viewport', 'Handy', 'Darstellung auf dem Handy', 'Viewport-Angabe mit width=device-width', 0, 10, 'Es fehlt die Angabe für Handys (Viewport).', 'Smartphones zeigen die Seite als winzige Desktop-Ansicht. Besucher müssen zoomen, und die meisten gehen.');

  // 4 Gefunden werden
  $tl = mb_strlen($h['title']);
  if ($tl === 0) $c[] = sc_punkt('titel', 'Gefunden werden', 'Seitentitel', '15 bis 65 Zeichen, mit Leistung und Ort', 0, 6, 'Die Seite hat keinen Titel.', 'Google erfindet dann selbst einen Titel. Das wirkt unprofessionell und bringt weniger Klicks.');
  elseif ($tl >= 15 && $tl <= 65) $c[] = sc_punkt('titel', 'Gefunden werden', 'Seitentitel', '15 bis 65 Zeichen, mit Leistung und Ort', 6, 6, 'Titel: „' . $h['title'] . '“ (' . $tl . ' Zeichen).', 'Der Titel passt in die Google-Anzeige und kann Ihre Leistung und Ihren Ort nennen.');
  else $c[] = sc_punkt('titel', 'Gefunden werden', 'Seitentitel', '15 bis 65 Zeichen, mit Leistung und Ort', 3, 6, 'Titel: „' . sc_kurz($h['title'], 90) . '“ (' . $tl . ' Zeichen).', $tl < 15 ? 'Der Titel ist sehr kurz. Er sagt Google und Besuchern zu wenig über Ihren Betrieb.' : 'Der Titel ist zu lang und wird bei Google abgeschnitten.', 'gelb');
  $dl = mb_strlen($h['description']);
  if ($dl === 0) $c[] = sc_punkt('beschreibung', 'Gefunden werden', 'Beschreibung für Google', '70 bis 160 Zeichen', 0, 6, 'Es gibt keine Meta-Beschreibung.', 'Google zeigt irgendeinen Textschnipsel unter Ihrem Eintrag. Eine gute Beschreibung bringt mehr Klicks.');
  elseif ($dl >= 70 && $dl <= 165) $c[] = sc_punkt('beschreibung', 'Gefunden werden', 'Beschreibung für Google', '70 bis 160 Zeichen', 6, 6, 'Beschreibung vorhanden (' . $dl . ' Zeichen).', 'Sie bestimmen selbst, was unter Ihrem Eintrag bei Google steht.');
  else $c[] = sc_punkt('beschreibung', 'Gefunden werden', 'Beschreibung für Google', '70 bis 160 Zeichen', 3, 6, 'Beschreibung vorhanden, aber ' . $dl . ' Zeichen lang.', $dl < 70 ? 'Zu kurz, um bei Google zu überzeugen.' : 'Zu lang, Google schneidet sie ab.', 'gelb');
  if ($h['h1'] === 1) $c[] = sc_punkt('h1', 'Gefunden werden', 'Hauptüberschrift (H1)', 'Genau eine H1 mit dem Kernthema', 5, 5, 'Genau eine Hauptüberschrift: „' . $h['h1_text'] . '“.', 'Besucher und Google erkennen sofort, worum es auf der Seite geht.');
  elseif ($h['h1'] > 1) $c[] = sc_punkt('h1', 'Gefunden werden', 'Hauptüberschrift (H1)', 'Genau eine H1 mit dem Kernthema', 2.5, 5, 'Es gibt ' . $h['h1'] . ' Hauptüberschriften.', 'Das Thema der Seite wird unklar. Eine klare Hauptüberschrift hilft Google und Besuchern.', 'gelb');
  else $c[] = sc_punkt('h1', 'Gefunden werden', 'Hauptüberschrift (H1)', 'Genau eine H1 mit dem Kernthema', 0, 5, 'Es fehlt eine Hauptüberschrift (H1).', 'Weder Besucher noch Google sehen auf einen Blick, was Sie anbieten.');
  if ($h['img'] === 0) $c[] = sc_punkt('alt', 'Gefunden werden', 'Bilder mit Alternativtext', 'Jedes Bild hat einen alt-Text', 7, 7, 'Im Seitentext wurden keine Bilder gefunden.', 'Hier gibt es nichts zu verbessern.', 'info');
  else {
    $q = $h['img_ohne_alt'] / $h['img'];
    $p = $h['img_ohne_alt'] === 0 ? 7 : ($q <= 0.25 ? 4 : 0);
    $c[] = sc_punkt('alt', 'Gefunden werden', 'Bilder mit Alternativtext', 'Jedes Bild hat einen alt-Text', $p, 7,
      $h['img_ohne_alt'] === 0 ? 'Alle ' . $h['img'] . ' Bilder haben einen alt-Text.' : $h['img_ohne_alt'] . ' von ' . $h['img'] . ' Bildern haben keinen alt-Text.',
      $h['img_ohne_alt'] === 0 ? 'Blinde Besucher und Google verstehen Ihre Bilder. Das hilft auch bei der Bildersuche.' : 'Google und Screenreader können diese Bilder nicht deuten. Sie verschenken Sichtbarkeit in der Bildersuche und sind weniger barrierefrei.');
  }

  // 5 Vertrauen und Kontakt
  $c[] = sc_punkt('impressum', 'Vertrauen', 'Link zum Impressum', 'Impressum von jeder Seite erreichbar', $h['impressum'] ? 6 : ($h['impressum_knopf'] ? 3 : 0), 6,
    $h['impressum'] ? 'Ein Impressum-Link ist vorhanden.' : ($h['impressum_knopf'] ? 'Das Impressum öffnet sich über eine Schaltfläche, einen normalen Link dafür gibt es nicht.' : 'Es wurde kein Impressum-Link gefunden.'),
    $h['impressum'] ? 'Die Anbieterkennzeichnung ist auffindbar, das schafft Vertrauen.' : ($h['impressum_knopf'] ? 'Besucher finden es, Suchmaschinen und Prüfprogramme aber schlechter. Ein echter Link im Fuß der Seite ist sicherer.' : 'Für Websites von Betrieben in Deutschland ist das Impressum Pflicht. Fehlt es, drohen Abmahnungen, und Kunden zweifeln an der Seriosität.'));
  $c[] = sc_punkt('datenschutz', 'Vertrauen', 'Link zur Datenschutzerklärung', 'Datenschutzerklärung von jeder Seite erreichbar', $h['datenschutz'] ? 6 : ($h['datenschutz_knopf'] ? 3 : 0), 6,
    $h['datenschutz'] ? 'Ein Link zur Datenschutzerklärung ist vorhanden.' : ($h['datenschutz_knopf'] ? 'Die Datenschutzerklärung öffnet sich über eine Schaltfläche, einen normalen Link dafür gibt es nicht.' : 'Es wurde kein Link zur Datenschutzerklärung gefunden.'),
    $h['datenschutz'] ? 'Besucher finden die Angaben zum Datenschutz auf einen Klick.' : ($h['datenschutz_knopf'] ? 'Besucher finden sie, Suchmaschinen und Prüfprogramme aber schlechter. Ein echter Link im Fuß der Seite ist sicherer.' : 'Eine Datenschutzerklärung ist in Deutschland fast immer Pflicht, schon wegen der Server-Logs. Ohne sie drohen Abmahnungen.'));
  $n = (int)($h['tel'] || $h['tel_text']) + (int)($h['mail'] || $h['mail_text']) + (int)$h['formular'];
  $arten = array_filter([$h['tel'] ? 'Telefon-Link' : ($h['tel_text'] ? 'Telefonnummer (nicht anklickbar)' : ''), $h['mail'] ? 'E-Mail-Link' : ($h['mail_text'] ? 'E-Mail-Adresse (nicht anklickbar)' : ''), $h['formular'] ? 'Formular' : '']);
  $c[] = sc_punkt('kontakt', 'Vertrauen', 'Kontaktmöglichkeit', 'Mindestens zwei Wege: Telefon, E-Mail oder Formular', $n >= 2 ? 8 : ($n === 1 ? 5 : 0), 8,
    $n === 0 ? 'Auf dieser Seite wurde kein Telefon-Link, keine E-Mail-Adresse und kein Formular gefunden.' : 'Gefunden: ' . implode(', ', $arten) . '.',
    $n >= 2 ? 'Interessenten können sich so melden, wie es ihnen passt. Am Handy reicht ein Tipp auf die Nummer.' : ($n === 1 ? ($h['tel_text'] ? 'Es gibt einen Weg, aber die Nummer lässt sich am Handy nicht antippen. Mit einem Telefon-Link reicht ein Tipp. Ein zweiter Kanal holt zusätzliche Anfragen.' : 'Es gibt einen Weg. Ein zweiter Kanal holt zusätzliche Anfragen, weil nicht jeder anrufen oder schreiben mag.') : 'Wer Interesse hat, findet keinen schnellen Weg zu Ihnen. Jede Anfrage, die hier verloren geht, geht an die Konkurrenz.'));

  // 6 Auftritt bei Google und in sozialen Netzwerken
  $og = (int)$h['og_title'] + (int)$h['og_desc'] + (int)$h['og_image'];
  $c[] = sc_punkt('opengraph', 'Auftritt', 'Vorschau beim Teilen (Open Graph)', 'og:title, og:description und og:image gesetzt', $og === 3 ? 4 : ($og > 0 ? 2 : 0), 4,
    $og === 3 ? 'Titel, Beschreibung und Bild für die Vorschau sind gesetzt.' : ($og > 0 ? 'Die Vorschau ist unvollständig (' . $og . ' von 3 Angaben).' : 'Es gibt keine Angaben für die Link-Vorschau.'),
    $og === 3 ? 'Wird Ihre Seite per WhatsApp oder in sozialen Netzwerken geteilt, erscheint eine saubere Karte mit Bild.' : 'Beim Teilen per WhatsApp oder auf Facebook erscheint eine unschöne oder leere Vorschau. Das wirkt weniger vertrauenswürdig.');
  $typen = array_map('strtolower', $h['schema_typen']);
  $lokal = array_values(array_intersect($typen, SC_LOKAL));
  if ($lokal) $c[] = sc_punkt('schema', 'Auftritt', 'Strukturierte Daten (schema.org)', 'LocalBusiness mit Adresse, Telefon und Öffnungszeiten', 5, 5, 'Angaben zu einem lokalen Betrieb sind vorhanden.', 'Google kann Name, Adresse und Öffnungszeiten Ihres Betriebs eindeutig lesen. Das hilft bei „in der Nähe“-Suchen.');
  elseif ($typen) $c[] = sc_punkt('schema', 'Auftritt', 'Strukturierte Daten (schema.org)', 'LocalBusiness mit Adresse, Telefon und Öffnungszeiten', 2, 5, 'Es sind Daten für Suchmaschinen eingebaut, aber nichts zu Ihrem Betrieb (Adresse, Öffnungszeiten).', 'Google erkennt die Seite, aber nicht Ihren Standort und Ihre Öffnungszeiten. Das kostet Sichtbarkeit bei lokalen Suchen.', 'gelb');
  else $c[] = sc_punkt('schema', 'Auftritt', 'Strukturierte Daten (schema.org)', 'LocalBusiness mit Adresse, Telefon und Öffnungszeiten', 0, 5, 'Es wurden keine strukturierten Daten gefunden.', 'Google muss Adresse und Öffnungszeiten aus dem Fließtext raten. Mit strukturierten Daten erscheinen Sie eher mit allen Angaben bei lokalen Suchen.');
  return $c;
}

/** @param array<int,array<string,mixed>> $punkte @return array<string,mixed> */
function sc_gesamt(array $punkte): array {
  $sum = 0.0; $max = 0.0;
  foreach ($punkte as $p) { $sum += $p['punkte']; $max += $p['max']; }
  $score = $max > 0 ? (int)round($sum / $max * 100) : 0;
  $urteil = $score >= 85 ? 'Sehr gut' : ($score >= 70 ? 'Gut' : ($score >= 50 ? 'Ausbaufähig' : 'Dringend nachbessern'));
  $hebel = array_values(array_filter($punkte, fn($p) => $p['status'] === 'rot' || $p['status'] === 'gelb'));
  usort($hebel, fn($a, $b) => ($b['max'] - $b['punkte']) <=> ($a['max'] - $a['punkte']));
  return ['score' => $score, 'urteil' => $urteil, 'hebel' => array_map(fn($p) => $p['id'], array_slice($hebel, 0, 3))];
}

/**
 * Komplette Prüfung einer Adresse. @return array<string,mixed> ok:true + Ergebnis oder ok:false + fehler
 */
function sc_pruefen(string $eingabe): array {
  $start = microtime(true);
  $ende = $start + SC_TOTAL_SECONDS;
  $pu = sc_parse_url($eingabe, true);
  if (!$pu['ok']) return ['ok' => false, 'fehler' => $pu['fehler']];
  $dns = sc_resolve($pu['host']);
  if (!$dns['ok']) return ['ok' => false, 'fehler' => $dns['fehler'] === 'intern' ? 'intern' : 'dns'];
  // Zuerst http:// (nur Kopf), damit die Weiterleitung auf https beurteilt werden kann
  $probe = sc_http_probe($pu['host'], min(2.5, $ende - microtime(true) - 3.0));
  $f = sc_fetch_chain($pu['url'], $ende);
  if (!$f['ok'] && $pu['scheme'] === 'https' && in_array($f['fehler'], ['verbindung'], true) && $ende - microtime(true) > 1.5) {
    $f = sc_fetch_chain('http://' . $pu['host'] . $pu['pfad'], $ende);   // läuft die Seite nur ohne https?
  }
  if (!$f['ok']) return ['ok' => false, 'fehler' => $f['fehler']];
  $r = $f['antwort'];
  if ($r['status'] >= 400) return ['ok' => false, 'fehler' => !empty($f['zertfehler']) ? 'zertifikat' : 'status', 'status' => $r['status']];
  $ct = strtolower((string)($r['headers']['content-type'] ?? ''));
  if ($ct !== '' && !str_contains($ct, 'html') && !str_contains($ct, 'xml') && !str_contains($ct, 'text/plain')) return ['ok' => false, 'fehler' => 'kein_html'];
  $h = sc_parse_html($r['body'], $ct);
  // Bot-Schutz oder "Einen Moment bitte": dann sehen wir nicht die echte Seite und bewerten nichts
  if (preg_match('/einen moment|just a moment|checking your browser|attention required|bitte warten|access denied|verifying you are human|are you a robot|ddos/i', $h['title'])
      || ($h['links'] === 0 && $h['h1'] === 0 && $h['textlaenge'] < 300 && $r['bytes'] < 30000)) return ['ok' => false, 'fehler' => 'schutz'];
  $punkte = sc_bewerte($f, $h, $probe, $pu['scheme']);
  $g = sc_gesamt($punkte);
  $hinweise = [];
  if ($h['textlaenge'] < 300 && $h['skripte'] > 0) $hinweise[] = 'Die Seite scheint ihre Inhalte erst im Browser per JavaScript aufzubauen. Dieser Check sieht nur den Text, den der Server liefert; Suchmaschinen sehen unter Umständen mehr, aber nicht immer alles.';
  if ($f['weiterleitungen'] > 0) $hinweise[] = 'Die Adresse wurde ' . $f['weiterleitungen'] . '-mal weitergeleitet. Geprüft wurde die Seite ' . $f['url'] . '.';
  return ['ok' => true, 'url' => $f['url'], 'host' => $f['host'], 'weiterleitungen' => $f['weiterleitungen'], 'status' => $r['status'],
    'dauer_ms' => (int)round((microtime(true) - $start) * 1000), 'score' => $g['score'], 'urteil' => $g['urteil'], 'hebel' => $g['hebel'],
    'punkte' => $punkte, 'hinweise' => $hinweise];
}

/* ---------- Google PageSpeed Insights (optional, kostenlos, mit Limit) ---------- */

/** @return array<string,mixed> */
function sc_psi(string $url): array {
  $pu = sc_parse_url($url, true);
  if (!$pu['ok']) return ['ok' => false, 'fehler' => 'adresse'];
  $dns = sc_resolve($pu['host']);
  if (!$dns['ok']) return ['ok' => false, 'fehler' => 'dns'];
  $api = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance&locale=de&url=' . rawurlencode($pu['url']);
  $key = getenv('PEX_PSI_KEY');
  if (is_string($key) && $key !== '') $api .= '&key=' . rawurlencode($key);
  $ch = curl_init($api);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 40, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_FOLLOWLOCATION => false, CURLOPT_USERAGENT => SC_UA, CURLOPT_ENCODING => '']);
  $raw = curl_exec($ch);
  $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
  curl_close($ch);
  if (!is_string($raw) || $code !== 200 || strlen($raw) > 4000000) return ['ok' => false, 'fehler' => $code === 429 ? 'limit' : 'psi'];
  $j = json_decode($raw, true);
  $s = $j['lighthouseResult']['categories']['performance']['score'] ?? null;
  if (!is_numeric($s)) return ['ok' => false, 'fehler' => 'psi'];
  return sc_psi_auswerten($j);
}

/** @param array<string,mixed> $j Antwort der PageSpeed-API @return array<string,mixed> */
function sc_psi_auswerten(array $j): array {
  $s = $j['lighthouseResult']['categories']['performance']['score'] ?? null;
  if (!is_numeric($s)) return ['ok' => false, 'fehler' => 'psi'];
  $a = $j['lighthouseResult']['audits'] ?? [];
  $wert = fn(string $k) => isset($a[$k]['displayValue']) ? sc_kurz((string)$a[$k]['displayValue'], 30) : '';
  $score = (int)round(((float)$s) * 100);
  return ['ok' => true, 'score' => $score, 'status' => $score >= 90 ? 'gruen' : ($score >= 50 ? 'gelb' : 'rot'),
    'fcp' => $wert('first-contentful-paint'), 'lcp' => $wert('largest-contentful-paint'), 'tbt' => $wert('total-blocking-time'), 'cls' => $wert('cumulative-layout-shift')];
}

/* ---------- Rate-Limit und Zähler (ohne Adressen, ohne Inhalte) ---------- */

function sc_state_dir(): string {
  $d = defined('SC_STATE_DIR') ? (string)SC_STATE_DIR : rtrim(sys_get_temp_dir(), '/') . '/ep-ratelimit';
  if (!is_dir($d)) @mkdir($d, 0700, true);
  return $d;
}

/** Gleitendes Fenster (1 h). true = erlaubt (und gezählt), false = Limit erreicht. IP nur als Hash. */
function sc_rate(string $art, string $ip, int $max, int &$warten = 0): bool {
  $dir = sc_state_dir();
  $saltFile = $dir . '/.salt';
  if (!is_file($saltFile)) { @file_put_contents($saltFile, bin2hex(random_bytes(32)), LOCK_EX); @chmod($saltFile, 0600); }
  $salt = (string)@file_get_contents($saltFile);
  if ($salt === '') $salt = __FILE__ . php_uname('n');
  $f = $dir . '/tool-' . $art . '-' . substr(hash_hmac('sha256', $ip, $salt), 0, 40);
  $jetzt = time();
  $fh = @fopen($f, 'c+');
  if ($fh === false) return true;   // Ablage nicht beschreibbar: nicht blockieren
  flock($fh, LOCK_EX);
  $zeiten = array_filter(array_map('intval', explode("\n", (string)stream_get_contents($fh))), fn($t) => $t > $jetzt - 3600);
  $ok = count($zeiten) < $max;
  if ($ok) $zeiten[] = $jetzt; else $warten = max(1, (int)(min($zeiten) + 3600 - $jetzt));
  ftruncate($fh, 0); rewind($fh); fwrite($fh, implode("\n", $zeiten)); fflush($fh); flock($fh, LOCK_UN); fclose($fh);
  foreach (glob($dir . '/tool-*') ?: [] as $x) { if (@filemtime($x) < $jetzt - 7200) @unlink($x); }
  return $ok;
}

/** Tageszähler ohne Personenbezug: nur Anzahl und Punktebereich. */
function sc_zaehle(int $score): void {
  $f = sc_state_dir() . '/zaehler-' . date('Y-m') . '.json';
  $fh = @fopen($f, 'c+');
  if ($fh === false) return;
  flock($fh, LOCK_EX);
  $j = json_decode((string)stream_get_contents($fh), true);
  if (!is_array($j)) $j = [];
  $tag = date('Y-m-d');
  $band = $score >= 85 ? '85-100' : ($score >= 70 ? '70-84' : ($score >= 50 ? '50-69' : '0-49'));
  $j[$tag]['pruefungen'] = ($j[$tag]['pruefungen'] ?? 0) + 1;
  $j[$tag]['bereich'][$band] = ($j[$tag]['bereich'][$band] ?? 0) + 1;
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($j)); fflush($fh); flock($fh, LOCK_UN); fclose($fh);
}
