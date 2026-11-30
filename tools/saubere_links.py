#!/usr/bin/env python3
"""Interne Links der Hauptseiten ohne .html setzen (SEO-Lauf 28.11.2026, Befund „interne Linkziele auf .html-Doppel“).
/faq.html -> /faq, index.html -> ./ bzw. ../, referenzen/index.html -> referenzen/ . Relativ bleibt relativ (Vorschau auf GitHub Pages funktioniert weiter).
Betrifft nur Links auf Hauptseiten (Wurzel-*.html, leistungen/, branchen/, referenzen/index.html) und nur in diesen Seiten.
Referenz-Websites, Demos und Vorschauen bleiben unverändert. Die .htaccess leitet *.html dieser Seiten per 301 um.
Aufruf: python3 tools/saubere_links.py [--pruefen]   (--pruefen: nichts schreiben, nur zählen; Exitcode 1, wenn noch .html-Links da sind)"""
import os, re, sys, glob, posixpath
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
AUSNAHMEN = {'404.html', 'leistungen/ki-automatisierung.html', 'leistungen/ki-werbeclips.html'}
def hauptseiten():
    f = [p for p in glob.glob('*.html')] + glob.glob('leistungen/*.html') + glob.glob('branchen/*.html') + ['referenzen/index.html']
    return sorted(set(p for p in f if os.path.exists(p)))
SEITEN = set(hauptseiten()) | {'index.html'}
ATTR = re.compile(r'((?:href|data-bx-branche)=")([^"]+)(")')
def sauber(datei, u):
    if re.match(r'([a-z][a-z0-9+.-]*:|//|#)', u, re.I): return u
    pfad, sep, frag = u.partition('#'); pfad, qs, q = pfad.partition('?')
    if not pfad.endswith('.html'): return u
    ziel = posixpath.normpath(posixpath.join(posixpath.dirname(datei), pfad))
    if ziel not in SEITEN or ziel in AUSNAHMEN: return u
    basis = posixpath.dirname(datei) or '.'
    if ziel == 'index.html': neu = posixpath.relpath('.', basis) + '/'
    elif ziel.endswith('/index.html'): neu = posixpath.relpath(posixpath.dirname(ziel), basis) + '/'
    else: neu = posixpath.relpath(ziel[:-5], basis)
    if neu == '.': neu = '../' + posixpath.basename(ziel[:-5])  # branchen.html aus branchen/: nicht auf den Ordner zeigen
    if neu == './' and datei == 'index.html' and frag: neu = ''  # index.html#x auf der Startseite -> #x
    return neu + (qs + q if qs else '') + (sep + frag if sep else '')
def main():
    pruefen = '--pruefen' in sys.argv; rest = 0; geaendert = 0
    for d in hauptseiten():
        if d in AUSNAHMEN: continue
        s = open(d, encoding='utf-8').read()
        n = ATTR.sub(lambda m: m.group(1) + sauber(d, m.group(2)) + m.group(3), s)
        rest += sum(1 for m in ATTR.finditer(n) if sauber(d, m.group(2)) != m.group(2))
        if n != s:
            geaendert += 1
            if not pruefen: open(d, 'w', encoding='utf-8').write(n)
    print(('zu ändern: ' if pruefen else 'saubere Links: ') + str(geaendert) + ' Seiten')
    if pruefen and geaendert: sys.exit(1)
if __name__ == '__main__': main()
