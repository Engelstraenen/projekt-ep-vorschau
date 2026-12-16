#!/usr/bin/env python3
"""Baut die Bewerberseite /bewerben in drei Versionen aus den Bausteinen in diesem Ordner.
Aufruf: python3 build.py <ziel-repo-wurzel> [--vorschau]
--vorschau: Pfade auf /demo-getlayers-01/pex-bewerben/ umschreiben, Demo-Modus bleibt an.
Ohne --vorschau: Ablage unter docs/bewerben-varianten/ im Branch (nicht öffentlich, tools/docs gesperrt)."""
import sys, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
r = lambda n: open(os.path.join(HERE, n), encoding='utf-8').read()

ziel = sys.argv[1]
vorschau = '--vorschau' in sys.argv
head = r('head_top.html').split('\n')
basis = "\n".join(head[19:45])
kopf = '\n'.join(head[214:224])
meta_oben = '\n'.join(head[0:18]).replace('<style>', '')
links = '\n'.join(head[213:214]) + '\n' + '\n'.join(head[224:228])
body_top = r('body_top.html').replace('<body class="check check-v1">', '<body class="bw {{KLASSE}}">')
lang = r('lang.html')
body_top = body_top.replace('<a class="btn small" href="/kontakt">Angebot anfragen</a>', '<a class="btn small bw-kopf-cta" href="#bewerbung">Eintragen</a>')
body_top = body_top.replace('<div class="right">', '<div class="right">' + lang, 1)
tail = r('tail.html').replace('<script src="/assets/check-tool.js" defer></script>\n', '<script src="/assets/bewerben.js" defer></script>\n{{EXTRA_JS}}')
form = r('form.html')

def form_v3(f):
    f = f.replace('  <div class="bw-grid">\n', '  <ol class="bw-schritte" id="bw-schrittliste" aria-label="Fortschritt"><li>Kontakt</li><li>Stelle und Erfahrung</li><li>Einwilligung</li></ol>\n  <fieldset class="v3-teil" data-schritt="1"><legend class="visually-hidden">Schritt 1: Kontakt</legend><h3>Schritt 1: Kontakt</h3>\n  <div class="bw-grid">\n', 1)
    f = f.replace('    <div class="bw-feld">\n      <label for="bw-erfahrung">', '  </div>\n  </fieldset>\n  <fieldset class="v3-teil" data-schritt="2"><legend class="visually-hidden">Schritt 2: Stelle und Erfahrung</legend><h3>Schritt 2: Stelle und Erfahrung</h3>\n  <div class="bw-grid">\n    <div class="bw-feld">\n      <label for="bw-erfahrung">', 1)
    f = f.replace('  </div>' + chr(10) + chr(10) + '  </div>' + chr(10) + '  </fieldset>' + chr(10) + '  <fieldset class="v3-teil" data-schritt="3"', '  </div>' + chr(10) + '  </fieldset>' + chr(10) + '  <fieldset class="v3-teil" data-schritt="3"', 1)
    f = f.replace('  <div class="bw-hp"', '  </fieldset>\n  <fieldset class="v3-teil" data-schritt="3"><legend class="visually-hidden">Schritt 3: Einwilligung</legend><h3>Schritt 3: Einwilligung</h3>\n  <div class="bw-hp"', 1)
    f = f.replace('  <div class="bw-senden">\n    <button class="bw-btn" type="submit">Bewerbung senden</button>', '  </fieldset>\n  <div class="bw-nav"><button class="bw-btn bw-btn--leise" type="button" id="bw-zurueck">Zurück</button><button class="bw-btn" type="button" id="bw-weiter">Weiter</button></div>\n  <div class="bw-senden" id="bw-senden-wrap">\n    <button class="bw-btn" type="submit">Bewerbung senden</button>', 1)
    return f

VERSIONEN = {
  'v1': dict(klasse='v1', titel='Bewerben: neue Stelle direkt beim Arbeitgeber | PROJEKT EX', css='v1.css', main='v1-main.html', js=''),
  'v2': dict(klasse='v2', titel='Arbeit finden, direkt angestellt | PROJEKT EX', css='v2.css', main='v2-main.html', js=''),
  'v3': dict(klasse='v3', titel='Welche Arbeit suchen Sie? In drei Schritten eintragen | PROJEKT EX', css='v3.css', main='v3-main.html', js='<script src="/assets/bewerben-schritte.js" defer></script>\n'),
}
DESC = 'Bei PROJEKT EX in den Kandidatenpool eintragen: kostenlos für Bewerber, keine Zeitarbeit, direkte Festanstellung beim Arbeitgeber. Steuerkanzleien, Handwerk/Bau, Pflege, Logistik, Lager/Büro/Verkauf, Helfer.'

for v, c in VERSIONEN.items():
    m = meta_oben
    m = re.sub(r'<title>.*?</title>', '<title>' + c['titel'] + '</title>', m)
    m = re.sub(r'(<meta (?:property="og:")?name="description" content|property="og:description" content|<meta property="og:description" content)="[^"]*"', lambda x: x.group(1) + '="' + DESC + '"', m)
    m = re.sub(r'<meta property="og:title" content="[^"]*"', '<meta property="og:title" content="' + c['titel'] + '"', m)
    m = m.replace('https://projektex.de/check/', 'https://projektex.de/bewerben/')
    m = m.replace('<meta name="robots" content="noindex">', '<meta name="robots" content="noindex, nofollow">')
    f = form_v3(form) if v == 'v3' else form
    main = r(c['main']).replace('{{FORM}}', f)
    css = '<style>\n' + basis + '\n' + r('bw.css') + '\n' + r(c['css']) + '\n' + kopf.replace('<style>', '').replace('</style>', '') + '\n</style>\n'
    html = m + css + links + '\n</head>\n' + body_top.replace('{{KLASSE}}', c['klasse']) + main + tail.replace('{{EXTRA_JS}}', c['js'])
    if vorschau:
        html = html.replace('"/assets/', '"/demo-getlayers-01/pex-bewerben/assets/').replace('"/lab/', '"/demo-getlayers-01/pex-bewerben/lab/')
        html = html.replace('"/vorschau/', '"/demo-getlayers-01/pex-bewerben/vorschau/')
        html = html.replace('action="/bewerbung.php"', 'action="#"')
        out = os.path.join(ziel, 'pex-bewerben', v, 'index.html')
    else:
        out = os.path.join(ziel, 'docs', 'bewerben-varianten', v, 'index.html')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(html)
    print('geschrieben', out)
