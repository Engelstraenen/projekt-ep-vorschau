#!/usr/bin/env python3
"""Erzeugt die Website-Check-Seite (/check/) in drei Versionen aus gemeinsamen Bausteinen.
Aufruf:  python3 tools/check_tool/build.py [--empfohlen V1|V2|V3]
Ergebnis:
  check/index.html                    = die empfohlene Version (wird deployt)
  docs/check-varianten/v1|v2|v3.html  = alle drei Versionen (docs/ wird nicht deployt)
Kopf, Menü, Fuß und die Kundenprojekte werden aus kontakt.html bzw. index.html gelesen, damit sie mit dem Rest der Seite übereinstimmen.
Das Werkzeug selbst: assets/check-tool.js (Browser) und check-api.php + inc/site-check.php (Server).
"""
import html, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EMPFOHLEN = 'V1'
if '--empfohlen' in sys.argv:
    EMPFOHLEN = sys.argv[sys.argv.index('--empfohlen') + 1].upper()

def lies(p):
    return open(os.path.join(ROOT, p), encoding='utf-8').read()

KONTAKT = lies('kontakt.html')
INDEX = lies('index.html')
WEBSITES = lies('leistungen/websites.html')

# ---------- Bausteine aus der bestehenden Seite ----------
def basis_css():
    """Grundstile (Farben, Kopfzeile, Marke, Fußzeile) aus dem ersten Style-Block von kontakt.html (klammerbewusst)."""
    blk = re.search(r'<style>(.*?)</style>', KONTAKT, re.S).group(1)
    regeln, tiefe, start = [], 0, 0
    for i, ch in enumerate(blk):
        if ch == '{':
            tiefe += 1
        elif ch == '}':
            tiefe -= 1
            if tiefe == 0:
                regeln.append(blk[start:i + 1].strip())
                start = i + 1
    ok = (':root', '*', 'html', 'body', 'a', 'a:hover', ':focus-visible', '.skip', '.skip:focus', '.visually-hidden',
          'header.top', '.brand', '.brand:hover', '.brand b', '.brand i', '.brand i::after',
          'footer', 'footer span:first-child', 'footer a')
    out = []
    for r in regeln:
        sel = r.split('{', 1)[0].strip()
        if sel in ok or r.startswith('@media (prefers-reduced-motion: reduce) { html'):
            out.append(r)
    return '\n'.join(out)

def kopf_css():
    blocks = re.findall(r'<style>(.*?)</style>', KONTAKT, re.S)
    return blocks[1]  # Kopfzeile mit Menü

def kopf_html(cta_text='Angebot anfragen'):
    m = re.search(r'<header class="top">.*?</header>', KONTAKT, re.S).group(0)
    m = m.replace(' aria-current="page"', '')  # kontakt.html markiert dort eine andere Seite
    m = re.sub(r'<details class="lang-switch">.*?</details>', '', m, flags=re.S)  # Check-Seite nur Deutsch
    m = re.sub(r'<a class="btn small" href="/#kontakt">[^<]*</a>', '<a class="btn small" href="/kontakt">' + cta_text + '</a>', m)
    mega = re.search(r'<div class="scrollbar".*?(?=\n<main)', KONTAKT, re.S).group(0)
    mega = re.sub(r'<nav class="mega-langs".*?</nav>', '', mega, flags=re.S)
    return m + '\n' + mega

def fuss_html():
    return re.search(r'<footer class="epf".*?</footer>', KONTAKT, re.S).group(0)

def projekte():
    sec = re.search(r'<section class="kr" id="kundenreferenzen".*?</section>', INDEX, re.S).group(0)
    kurz = {}
    for m in re.finditer(r'<a class="bx-link" href="([^"]+)"([^>]*)>', WEBSITES):
        a = m.group(2)
        if 'Kundenprojekt' in a:
            k = re.search(r'data-bx-kurz="([^"]*)"', a)
            kurz[m.group(1)] = html.unescape(k.group(1)) if k else ''
    out = []
    for li in re.findall(r'<li class="kr-card">(.*?)</li>', sec, re.S):
        assert 'Kundenprojekt' in li
        href = re.search(r'href="([^"]+)"', li).group(1)
        img = re.search(r'<img src="([^"]+)"', li).group(1)
        name = html.unescape(re.search(r'<b>(.*?)</b>', li).group(1))
        label = html.unescape(re.search(r'<small>(.*?)</small>', li).group(1))
        out.append(dict(href=href, img=img, name=name, label=label, kurz=kurz.get(href, ''), extern=href.startswith('http')))
    return out

PROJEKTE = projekte()
E = html.escape

def karte(p, cls='c-ref', lazy=True, eager_attr=''):
    ext = ' target="_blank" rel="noopener"'
    bild = '<img src="%s" alt="" width="960" height="600" %sdecoding="async">' % (p['img'], 'loading="lazy" ' if lazy else 'fetchpriority="high" ')
    return ('<li class="%s"><a href="%s"%s>'
            '<span class="c-ref-img" aria-hidden="true">%s</span>'
            '<span class="c-ref-t"><b>%s</b><small>%s</small></span><span class="c-ref-badge">Kundenprojekt</span><span class="visually-hidden"> (öffnet in neuem Tab)</span></a></li>'
            % (cls, E(p['href']), ext, bild, E(p['name']), E(p['label'])))

def zeile(p):
    return ('<li class="v3-ref"><a href="%s" target="_blank" rel="noopener">'
            '<span class="v3-ref-img" aria-hidden="true"><img src="%s" alt="" width="960" height="600" loading="lazy" decoding="async"></span>'
            '<span class="v3-ref-t"><b>%s</b><small>%s</small><span>%s</span><span class="c-ref-badge v3-badge">Kundenprojekt</span></span><span class="visually-hidden"> (öffnet in neuem Tab)</span></a></li>'
            % (E(p['href']), p['img'], E(p['name']), E(p['label']), E(p['kurz'])))


def lade(name):
    return open(os.path.join(HERE, name), encoding='utf-8').read()

GEMEINSAM_CSS = lade('gemeinsam.css')

TITEL = 'Kostenloser Website-Check: Ihre Seite in 10 Sekunden prüfen | PROJEKT EX'
BESCHR = 'Adresse eingeben, Ergebnis sofort: Punktzahl, Ampel und Klartext zu HTTPS, Ladezeit, Handy-Ansicht, Google-Grundlagen, Impressum und Kontakt. Kostenlos, ohne Anmeldung, ohne Rückruf.'

GEPRUEFT = [
  ('Sicherheit', 'HTTPS und die Weiterleitung von http auf https.'),
  ('Geschwindigkeit', 'Antwortzeit, Größe der Seite, Komprimierung und Zwischenspeicher.'),
  ('Handy', 'Ob die Seite für Smartphones eingerichtet ist.'),
  ('Gefunden werden', 'Titel, Beschreibung, Hauptüberschrift und Beschreibungen der Bilder.'),
  ('Vertrauen und Kontakt', 'Impressum, Datenschutzerklärung und Wege, Sie zu erreichen.'),
  ('Auftritt', 'Vorschau beim Teilen und strukturierte Daten für lokale Suchen.'),
]
GRENZEN = 'Was der Check nicht kann: Er sieht die Adresse, die Sie eingeben, und nur den Text, den der Server liefert. Gestaltung, Inhalte und Fotos beurteilt er nicht, und welchen Platz Ihre Seite bei Google hat, sagt er auch nicht.'
PRIVAT = 'Wir speichern weder Ihre Adresse noch das Ergebnis. Der Abruf der Seite läuft über unseren Server, mehr dazu in der <a href="/datenschutz#website-check">Datenschutzerklärung</a>.'

def formular(label='Adresse Ihrer Website'):
    return '''<form class="ct-form" id="ct-form" novalidate autocomplete="off" aria-label="Website-Check">
      <label for="ct-url">%s</label>
      <input id="ct-url" name="url" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="300" placeholder="www.ihr-betrieb.de" aria-describedby="ct-status ct-privat" required>
      <button class="c-btn c-btn--voll" id="ct-los" type="submit">Jetzt prüfen</button>
      <p class="ct-status" id="ct-status" role="alert"></p>
      <p class="ct-privat" id="ct-privat">%s</p>
    </form>''' % (E(label), PRIVAT)

def geprueft():
    return '<ul class="ct-geprueft">' + ''.join('<li><b>%s</b><span>%s</span></li>' % (E(a), E(b)) for a, b in GEPRUEFT) + '</ul><p class="c-sub">' + E(GRENZEN) + '</p>'

PREISBAND = '''<p class="ct-preisband" data-gueltig-bis="2026-12-31"><span><b>Eröffnungsangebot bis 31.12.2026:</b> Website pauschal <b>500 € netto</b>, App <b>700 € netto</b>.</span><a href="/preise">Zur Preisseite</a></p>
<p class="ct-preisband" data-nach-ablauf="2026-12-31" hidden><span>Das Eröffnungsangebot ist beendet. Aktuelle Preise stehen auf der Preisseite.</span><a href="/preise">Zur Preisseite</a></p>'''

ENDE_CTA = '''<p class="ct-endcta"><a class="ct-cta-btn" href="/kontakt" data-herkunft>Angebot anfragen</a><span>Antwort schriftlich per E-Mail. Kein Anruf, kein Termin.</span></p>'''

def streifen():
    return '<ul class="ct-streifen" role="list" tabindex="0" aria-label="Kundenprojekte">' + '\n'.join(karte(p) for p in PROJEKTE) + '</ul>'

def werkzeug_root(variante, inhalt):
    return '<div id="ct" data-variante="%s" data-api="/check-api.php">%s</div>' % (variante, inhalt)

ERG = '<div id="ct-ergebnis" class="ct-ergebnis" hidden tabindex="-1"></div>'

def kopfbereich(css_extra):
    return '''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; manifest-src 'self'; worker-src 'self' blob:; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>%(titel)s</title>
<meta name="description" content="%(beschr)s">
<meta property="og:type" content="website">
<meta property="og:site_name" content="PROJEKT EX">
<meta property="og:locale" content="de_DE">
<meta property="og:url" content="https://projektex.de/check/">
<meta property="og:title" content="%(titel)s">
<meta property="og:description" content="%(beschr)s">
<link rel="canonical" href="https://projektex.de/check/">
<link rel="icon" href="data:image/svg+xml,%%3Csvg xmlns=%%27http://www.w3.org/2000/svg%%27 viewBox=%%270 0 32 32%%27%%3E%%3Ccircle cx=%%2716%%27 cy=%%2716%%27 r=%%2714%%27 fill=%%27none%%27 stroke=%%27%%230071E3%%27 stroke-width=%%273%%27/%%3E%%3C/svg%%3E">
<style>
%(basis)s
%(gemeinsam)s
%(extra)s
.ct-endcta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; margin-top: 28px; font-size: 15px; color: #515154; }
</style>
<link rel="stylesheet" href="/assets/nav.css">
<style>%(kopf)s</style>
<link rel="stylesheet" href="/assets/vendor/cookieconsent/cookieconsent.css">
<link rel="stylesheet" href="/assets/consent-theme.css">
<link rel="stylesheet" href="/assets/ep-fx.css?v=20261130">
<link rel="stylesheet" href="/assets/liquid-glass.css">
</head>
''' % dict(titel=TITEL, beschr=BESCHR, basis=basis_css(), gemeinsam=GEMEINSAM_CSS, extra=css_extra, kopf=kopf_css())

SKRIPTE = '''<script src="/assets/check-tool.js" defer></script>
<script src="/assets/liquid-glass.js" defer></script>
<script src="/assets/nav.js" defer></script>
<script src="/assets/vendor/cookieconsent/cookieconsent.umd.js" defer></script>
<script src="/assets/consent.js" defer></script>
<script src="/assets/ep-fx.js" defer></script>
</body>
</html>
'''

def seite(version, css, body):
    return (kopfbereich(css) + '<body class="check check-%s">\n<a class="skip" href="#main">Direkt zum Inhalt</a>\n' % version.lower()
            + kopf_html() + '\n' + body + '\n' + fuss_html() + '\n' + SKRIPTE)

# ---------- Versionen ----------
def v1():
    mock = '''<div class="v1-mock" aria-hidden="true">
    <p class="v1-mock-k"><span>So sieht das Ergebnis aus</span><span>Beispiel</span></p>
    <div class="ct-kopf"><div class="ct-ring ct-gelb"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke-width="10" class="ct-ring-bg"/><circle cx="60" cy="60" r="52" fill="none" stroke-width="10" stroke-linecap="round" class="ct-ring-fg" stroke-dasharray="326.7" stroke-dashoffset="91.5" transform="rotate(-90 60 60)"/></svg><div class="ct-ring-zahl"><b>72</b><span>von 100</span></div></div>
    <div class="ct-kopf-t"><p class="ct-ergebnis-h" style="font-size:26px">Gut</p><p class="ct-adresse">www.beispiel-betrieb.de</p></div></div>
    <ul class="v1-mock-liste"><li>HTTPS <span class="ct-ampel ct-gruen"><i></i><b>Gut</b></span></li><li>Handy-Ansicht <span class="ct-ampel ct-gruen"><i></i><b>Gut</b></span></li><li>Beschreibung für Google <span class="ct-ampel ct-gelb"><i></i><b>Verbesserbar</b></span></li><li>Impressum <span class="ct-ampel ct-rot"><i></i><b>Schwach</b></span></li></ul></div>'''
    body = '''<main id="main">
''' + werkzeug_root('v1', '''
<section class="v1-hero" aria-labelledby="h-hero"><div class="v1-in">
  <div class="v1-text">
        <h1 id="h-hero">Wie gut ist Ihre <span class="nb">Website?</span> <span class="mute">Sie sehen es in 10 Sekunden.</span></h1>
    <p class="c-lead">Tragen Sie Ihre Adresse ein. Ein Programm ruft die Seite ab und prüft sie sofort. Sie bekommen eine Punktzahl, eine Ampel pro Punkt und zu jedem Befund einen Satz, was er für Ihren Betrieb bedeutet.</p>
    ''' + formular() + '''
  </div>
  ''' + mock + '''
</div></section>
<section class="v1-erg" aria-label="Ergebnis"><div class="v1-in">''' + ERG + '''</div></section>''') + '''
<section class="v1-sek" aria-labelledby="h-pruefen"><div class="v1-in v1-schmal">
  <h2 class="c-h2" id="h-pruefen">Das prüft der Check</h2>
  ''' + geprueft() + '''
</div></section>
<section class="v1-sek v1-grau" id="referenzen" aria-labelledby="h-ref"><div class="v1-in">
  <h2 class="c-h2" id="h-ref">Echte Kundenprojekte</h2>
  <p class="c-sub">Diese Websites haben wir für Betriebe gebaut. Alle Karten führen zu Kundenprojekten, nicht zu Musterseiten.</p>
  ''' + streifen() + PREISBAND + ENDE_CTA + '''
</div></section>
</main>'''
    return seite('V1', lade('v1.css'), body)

def v2():
    body = '''<main id="main">
''' + werkzeug_root('v2', '''
<section class="v2-tool" aria-labelledby="h-hero"><div class="v2-in">
    <h1 id="h-hero">Ihre Website, <span>live geprüft.</span></h1>
  <p class="c-lead">Adresse eintragen und zusehen: Das Programm geht 16 Punkte durch, von HTTPS bis zum Kontaktweg. Am Ende steht eine Punktzahl und zu jedem Befund ein Satz in Klartext.</p>
  ''' + formular() + '''
  <div class="v2-erg">''' + ERG + '''</div>
</div></section>''') + '''
<section class="v2-hell" aria-labelledby="h-pruefen"><div class="v2-in">
  <h2 class="c-h2" id="h-pruefen">Diese 16 Punkte gehen wir durch</h2>
  ''' + geprueft() + '''
</div></section>
<section class="v2-grau" id="referenzen" aria-labelledby="h-ref"><div class="v2-in">
  <h2 class="c-h2" id="h-ref">Echte Kundenprojekte</h2>
  <p class="c-sub">Diese Websites haben wir für Betriebe gebaut. Alle Karten führen zu Kundenprojekten, nicht zu Musterseiten.</p>
  ''' + streifen() + PREISBAND + ENDE_CTA + '''
</div></section>
</main>'''
    return seite('V2', lade('v2.css'), body)

def v3():
    body = '''<main id="main">
''' + werkzeug_root('v3', '''
<section class="v3-hero" aria-labelledby="h-hero"><div class="v3-in">
    <h1 id="h-hero">Ihre Website gegen gute Praxis.</h1>
  <p class="c-lead">Adresse eintragen. Sie sehen Punkt für Punkt, was Ihre Seite bietet, was gute Seiten haben und was die Lücke für Ihren Betrieb heißt.</p>
  ''' + formular() + '''
  <ul class="v3-vs" aria-label="Auf einen Blick"><li><b>16</b><span>Prüfpunkte</span></li><li><b>Sekunden</b><span>bis zum Ergebnis</span></li><li><b>0 €</b><span>kostet der Check</span></li></ul>
</div></section>
<section class="v3-erg" aria-label="Ergebnis"><div class="v3-in">''' + ERG + '''</div></section>''') + '''
<section class="v3-sek" aria-labelledby="h-pruefen"><div class="v3-in">
  <h2 class="c-h2" id="h-pruefen">Das prüft der Check</h2>
  ''' + geprueft() + '''
</div></section>
<section class="v3-sek v3-tint" id="referenzen" aria-labelledby="h-ref"><div class="v3-in">
  <h2 class="c-h2" id="h-ref">Echte Kundenprojekte</h2>
  <p class="c-sub">Diese Websites haben wir für Betriebe gebaut. Alle Karten führen zu Kundenprojekten, nicht zu Musterseiten.</p>
  ''' + streifen() + PREISBAND + ENDE_CTA + '''
</div></section>
</main>'''
    return seite('V3', lade('v3.css'), body)

def schreibe(pfad, inhalt):
    p = os.path.join(ROOT, pfad)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(inhalt)

if __name__ == '__main__':
    teile = {'V1': v1(), 'V2': v2(), 'V3': v3()}
    for k, v in teile.items():
        schreibe('docs/check-varianten/%s.html' % k.lower(), v)
    schreibe('check/index.html', teile[EMPFOHLEN])
    print('Projekte:', len(PROJEKTE), [p['name'] for p in PROJEKTE])
    print('check/index.html =', EMPFOHLEN)
    # Das Repo prüft CSP-Hashes und Kopfzeile mit tools/csp.py (Deploy-Workflow: git diff --exit-code): gleich mitziehen
    import subprocess
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'csp.py')], check=True, stdout=subprocess.DEVNULL)
