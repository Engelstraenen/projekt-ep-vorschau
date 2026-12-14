#!/usr/bin/env python3
"""Baut aus den drei Versionen eine kleine, eigenständige Vorschau für GitHub Pages
(Repo demo-getlayers-01, Ordner pex-pr-check-seite/). Nur die Dateien, die die Seiten wirklich brauchen.
Aufruf: python3 tools/check_seite/preview_bundle.py <ausgabeordner> <pfadpraefix>
Beispiel: ... /tmp/pex-pr-check-seite /demo-getlayers-01/pex-pr-check-seite
Interne Links (Menü, Fuß, Referenz-Unterseiten, Datenschutz) zeigen auf https://projektex.de/..., Bilder und Skripte kommen aus dem Bündel.
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out, prefix = sys.argv[1], sys.argv[2].rstrip('/')
LIVE = 'https://projektex.de'
BUNDLE_EXT = ('.css', '.js', '.webp', '.avif', '.png', '.jpg', '.jpeg', '.svg', '.json', '.woff2', '.mp4', '.vtt')
benoetigt = set()

def sammle_aus_css(pfad):
    t = open(os.path.join(ROOT, pfad), encoding='utf-8').read()
    for m in re.finditer(r'url\(\s*["\']?(/[^)"\'\s]+)', t):
        benoetigt.add(m.group(1).split('?')[0].split('#')[0])

def verarbeite(html, tief):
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
    # srcset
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
    html = re.sub(r'srcset="([^"]+)"', srcset, html)
    # Formular: in der Vorschau geht nichts raus (check.js erkennt den Host), Aktion trotzdem auf die Live-Adresse
    return html

os.makedirs(out, exist_ok=True)
for v in ('v1', 'v2', 'v3'):
    quelle = os.path.join(ROOT, 'docs', 'check-varianten', v + '.html')
    h = open(quelle, encoding='utf-8').read()
    h = h.replace('<meta name="robots" content="noindex">', '<meta name="robots" content="noindex, nofollow">')
    h = re.sub(r'<link rel="canonical"[^>]*>\n?', '', h)
    h = verarbeite(h, 1)
    h = h.replace('action="%s/check-anfrage.php"' % LIVE, 'action="%s/check-anfrage.php"' % LIVE)
    os.makedirs(os.path.join(out, v), exist_ok=True)
    open(os.path.join(out, v, 'index.html'), 'w', encoding='utf-8').write(h)

# CSS-Dateien nach url()-Verweisen durchsuchen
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

index = '''<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vorschau Check-Seite: drei Versionen | PROJEKT EX</title>
<style>body{font:17px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Arial,sans-serif;color:#1D1D1F;max-width:720px;margin:0 auto;padding:48px 20px}h1{font-size:34px;letter-spacing:-.04em;line-height:1.1}a.k{display:block;margin:12px 0;padding:18px 20px;border-radius:18px;background:#F5F5F7;color:#1D1D1F;text-decoration:none}a.k:hover{background:#E8F2FC}a.k b{display:block;font-size:19px}a.k span{color:#515154;font-size:15px}p.n{color:#515154;font-size:14px;margin-top:28px}</style></head>
<body><h1>Check-Seite /check/: drei Versionen</h1><p>Nur Vorschau, nichts wird gesendet. Mit ?ref=test&amp;utm_source=mail an die Adresse hängen, um die Herkunftsfelder zu sehen.</p>
<a class="k" href="v1/?ref=vorschau&amp;utm_source=test"><b>V1 (empfohlen): hell, Formular neben dem Versprechen</b><span>Formular schon im ersten Bild, Referenzen als Raster</span></a>
<a class="k" href="v2/?ref=vorschau&amp;utm_source=test"><b>V2: dunkel, Kundenprojekte zuerst</b><span>Große Referenzreihe direkt unter dem Versprechen, Formular am Ende</span></a>
<a class="k" href="v3/?ref=vorschau&amp;utm_source=test"><b>V3: hellblau, mobil zuerst</b><span>Eine Spalte, feste Rückruf-Leiste am Handy, Referenzen als Liste</span></a>
<p class="n">Interne Links führen auf projektex.de. Stand Branch check-seite, nicht live.</p></body></html>
'''
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(index)
open(os.path.join(out, '.nojekyll'), 'w').write('')
print('Dateien im Bündel:', len(benoetigt) - len(fehlend), 'fehlend:', fehlend)
