#!/usr/bin/env python3
"""Baut aus den drei Versionen eine eigenständige Vorschau für GitHub Pages (Repo demo-getlayers-01, Ordner pex-pr-check-tool/).
GitHub Pages kann kein PHP. Darum läuft die Vorschau im Demo-Modus (tools/check_tool/check-tool-demo.js):
Seiten, die CORS erlauben, werden im Browser geprüft (eingeschränkt), sonst erscheint ein klar gekennzeichnetes Beispielergebnis.
Aufruf: python3 tools/check_tool/preview_bundle.py <ausgabeordner> <pfadpraefix>
Beispiel: ... /tmp/pex-pr-check-tool /demo-getlayers-01/pex-pr-check-tool
Interne Links (Menü, Fuß, Referenz-Unterseiten, Datenschutz) zeigen auf https://projektex.de/..., Bilder und Skripte kommen aus dem Bündel.
"""
import json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
out, prefix = sys.argv[1], sys.argv[2].rstrip('/')
LIVE = 'https://projektex.de'
BUNDLE_EXT = ('.css', '.js', '.webp', '.avif', '.png', '.jpg', '.jpeg', '.svg', '.json', '.woff2', '.mp4', '.vtt')
benoetigt = set()

def sammle_aus_css(pfad):
    t = open(os.path.join(ROOT, pfad), encoding='utf-8').read()
    for m in re.finditer(r'url\(\s*["\']?(/[^)"\'\s]+)', t):
        benoetigt.add(m.group(1).split('?')[0].split('#')[0])

def verarbeite(html):
    def ersetze(m):
        attr, url = m.group(1), m.group(2)
        pfad = url.split('?')[0].split('#')[0]
        if pfad.lower().endswith(BUNDLE_EXT) and os.path.isfile(os.path.join(ROOT, pfad.lstrip('/'))):
            benoetigt.add(pfad)
            return '%s="%s%s"' % (attr, prefix, url)
        if url.startswith('#') or url.startswith('//'):
            return m.group(0)
        return '%s="%s%s"' % (attr, LIVE, url)
    html = re.sub(r'\b(src|href|action)="(/[^"]*)"', ersetze, html)
    def srcset(m):
        teile = []
        for p in m.group(1).split(','):
            p = p.strip()
            if not p: continue
            u, *rest = p.split()
            if u.startswith('/'):
                benoetigt.add(u.split('?')[0]); u = prefix + u
            teile.append(' '.join([u] + rest))
        return 'srcset="%s"' % ', '.join(teile)
    return re.sub(r'srcset="([^"]+)"', srcset, html)

NAMEN = {'v1': 'V1', 'v2': 'V2', 'v3': 'V3'}
BANNER = ('<div style="background:#FFF4E5;color:#5C3300;font:14px/1.45 -apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif;padding:8px 16px;border-bottom:1px solid #F3D3A1;text-align:center">'
          '<b>Vorschau %s, nicht live.</b> Hier läuft keine Server-Prüfung (GitHub Pages kann kein PHP). Seiten, die den Abruf aus dem Browser erlauben, werden eingeschränkt geprüft, sonst erscheint ein Beispielergebnis mit erfundenen Werten. '
          '<a href="../" style="color:#5C3300;text-decoration:underline">Alle Versionen</a></div>')

demo = open(os.path.join(HERE, 'check-tool-demo.js'), encoding='utf-8').read()
demo = demo.replace('/*BEISPIEL*/null', json.dumps(json.load(open(os.path.join(HERE, 'beispiel.json'), encoding='utf-8')), ensure_ascii=False))
demo = demo.replace('/*VARIANTEN*/null', json.dumps(json.load(open(os.path.join(HERE, 'varianten.json'), encoding='utf-8')), ensure_ascii=False))

os.makedirs(out, exist_ok=True)
for v in ('v1', 'v2', 'v3'):
    h = open(os.path.join(ROOT, 'docs', 'check-varianten', v + '.html'), encoding='utf-8').read()
    h = h.replace('<meta name="robots" content="noindex">', '<meta name="robots" content="noindex, nofollow">')
    h = re.sub(r'<link rel="canonical"[^>]*>\n?', '', h)
    h = h.replace("connect-src 'self';", "connect-src * ;")   # Demo-Modus: Browser-Abruf fremder Seiten (nur Vorschau)
    h = h.replace('<div id="ct" ', '<div id="ct" data-demo="1" ')
    h = verarbeite(h)
    h = h.replace('<script src="%s/assets/check-tool.js" defer></script>' % prefix, '<script src="%s/assets/check-tool-demo.js" defer></script>\n<script src="%s/assets/check-tool.js" defer></script>' % (prefix, prefix))
    h = re.sub(r'(<body[^>]*>)', lambda m: m.group(1) + '\n' + BANNER % NAMEN[v], h, count=1)
    os.makedirs(os.path.join(out, v), exist_ok=True)
    open(os.path.join(out, v, 'index.html'), 'w', encoding='utf-8').write(h)

for css in [p for p in list(benoetigt) if p.endswith('.css')]:
    sammle_aus_css(css.lstrip('/'))
for css in [p for p in list(benoetigt) if p.endswith('.css')]:
    sammle_aus_css(css.lstrip('/'))

fehlend = []
for p in sorted(benoetigt):
    src = os.path.join(ROOT, p.lstrip('/'))
    if not os.path.isfile(src):
        fehlend.append(p); continue
    ziel = os.path.join(out, p.lstrip('/'))
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    shutil.copy2(src, ziel)
    if p.endswith('.css'):
        t = open(ziel, encoding='utf-8').read()
        t = re.sub(r'url\(\s*(["\']?)(/[^)"\'\s]+)', lambda m: 'url(%s%s%s' % (m.group(1), prefix, m.group(2)), t)
        open(ziel, 'w', encoding='utf-8').write(t)
os.makedirs(os.path.join(out, 'assets'), exist_ok=True)
# Vorschau: der Knopf 'Angebot anfragen' wird per Skript erzeugt; sein relativer Link muss auf die Live-Seite zeigen
_js = os.path.join(out, 'assets', 'check-tool.js')
if os.path.isfile(_js):
    _t = open(_js, encoding='utf-8').read().replace("a.href = '/kontakt'", "a.href = '%s/kontakt'" % LIVE)
    open(_js, 'w', encoding='utf-8').write(_t)
open(os.path.join(out, 'assets', 'check-tool-demo.js'), 'w', encoding='utf-8').write(demo)

index = '''<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vorschau Website-Check-Tool: drei Versionen | PROJEKT EX</title>
<style>body{font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Arial,sans-serif;color:#1D1D1F;max-width:720px;margin:0 auto;padding:48px 20px}h1{font-size:34px;letter-spacing:-.04em;line-height:1.1}a.k{display:block;margin:12px 0;padding:18px 20px;border-radius:18px;background:#F5F5F7;color:#1D1D1F;text-decoration:none}a.k:hover{background:#E8F2FC}a.k b{display:block;font-size:19px}a.k span{color:#515154;font-size:15px}p.n{color:#515154;font-size:14px;margin-top:28px}.t{background:#FFF4E5;border:1px solid #F3D3A1;border-radius:14px;padding:12px 16px;font-size:15px;color:#5C3300}</style></head>
<body><h1>Website-Check als Werkzeug: drei Versionen</h1>
<p>Besucher geben die Adresse ihrer Website ein, ein Programm prüft sie sofort und zeigt Punktzahl, Ampel und Klartext. Kein Rückruf, kein Termin.</p>
<p class="t"><b>Nur Vorschau.</b> GitHub Pages kann kein PHP. Darum prüft die Vorschau Seiten, die den Abruf aus dem Browser erlauben (zum Beispiel Seiten auf github.io), eingeschränkt im Browser. Bei allen anderen Adressen erscheint ein Beispielergebnis mit erfundenen Werten. Die echte Prüfung (alle 16 Punkte, auf dem Server) läuft erst auf projektex.de.</p>
<a class="k" href="v1/?ref=vorschau&amp;utm_source=test"><b>V1 (empfohlen): hell, Eingabe und Punktering</b><span>Ruhige Eingabe, großer Punktering, darunter Ampel-Liste mit Klartext</span></a>
<a class="k" href="v2/?ref=vorschau&amp;utm_source=test"><b>V2: dunkel, Prüfschritte laufen sichtbar durch</b><span>Der Besucher sieht, wie die 16 Punkte nacheinander geprüft werden</span></a>
<a class="k" href="v3/?ref=vorschau&amp;utm_source=test"><b>V3: hellblau, Vergleich mit guter Praxis</b><span>Tabelle: Ihre Seite gegen gute Praxis, Balken Ihre Punkte gegen 85+</span></a>
<p class="n">Zum Ausprobieren in der Vorschau: https://engelstraenen.github.io/edelmatt-wohnkonzepte/ (Browser-Prüfung) oder irgendeine andere Adresse (Beispielergebnis). Interne Links führen auf projektex.de. Stand Branch check-tool, nicht live.</p></body></html>
'''
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(index)
open(os.path.join(out, '.nojekyll'), 'w').write('')
print('Dateien im Bündel:', len(benoetigt) - len(fehlend), 'fehlend:', fehlend)
