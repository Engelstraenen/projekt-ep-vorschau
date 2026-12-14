#!/usr/bin/env python3
"""Erzeugt die Check-Seite (/check/) in drei Versionen aus gemeinsamen Bausteinen.
Aufruf:  python3 tools/check_seite/build.py [--empfohlen V1|V2|V3]
Ergebnis:
  check/index.html                    = die empfohlene Version (wird deployt)
  docs/check-varianten/v1|v2|v3.html  = alle drei Versionen (docs/ wird nicht deployt und per .htaccess gesperrt)
Kopf, Menü, Fuß und die sieben Kundenprojekte werden aus kontakt.html bzw. index.html gelesen,
damit sie mit dem Rest der Seite übereinstimmen.
"""
import html, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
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

def kopf_html(cta_text):
    m = re.search(r'<header class="top">.*?</header>', KONTAKT, re.S).group(0)
    m = re.sub(r'<details class="lang-switch">.*?</details>', '', m, flags=re.S)  # Check-Seite nur Deutsch
    m = re.sub(r'<a class="btn small" href="/#kontakt">[^<]*</a>', '<a class="btn small" href="#anfrage">' + cta_text + '</a>', m)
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

def formular(kopf_tag='h2', titel='Rückruf anfordern', intro=''):
    return '''<div class="c-formwrap" id="anfrage">
  <div id="check-form-kopf"><%(t)s class="c-formtitel" id="h-anfrage">%(titel)s</%(t)s>%(intro)s</div>
  <p id="check-status" class="c-status" role="status" aria-live="polite"></p>
  <form class="c-form" id="check-form" action="/check-anfrage.php" method="post" accept-charset="utf-8" novalidate aria-labelledby="h-anfrage">
    <div class="c-field"><label for="c-name">Ihr Name <span aria-hidden="true">*</span></label>
      <input id="c-name" name="name" type="text" autocomplete="name" required maxlength="100" aria-describedby="e-name"><span class="c-err" id="e-name"></span></div>
    <div class="c-field"><label for="c-betrieb">Ihr Betrieb <span aria-hidden="true">*</span></label>
      <input id="c-betrieb" name="betrieb" type="text" autocomplete="organization" required maxlength="150" aria-describedby="e-betrieb"><span class="c-err" id="e-betrieb"></span></div>
    <div class="c-field"><label for="c-telefon">Telefon <span aria-hidden="true">*</span></label>
      <input id="c-telefon" name="telefon" type="tel" inputmode="tel" autocomplete="tel" required maxlength="30" aria-describedby="e-telefon"><span class="c-err" id="e-telefon"></span></div>
    <div class="c-field"><label for="c-webseite">Ihre Website <small>(wenn vorhanden)</small></label>
      <input id="c-webseite" name="webseite" type="text" inputmode="url" autocomplete="url" maxlength="200" placeholder="www.ihr-betrieb.de" aria-describedby="e-webseite"><span class="c-err" id="e-webseite"></span></div>
    <div class="c-field"><label for="c-wunschzeit">Wann passt ein Anruf?</label>
      <select id="c-wunschzeit" name="wunschzeit">
        <option value="flexibel">Egal, rufen Sie einfach an</option>
        <option value="vormittags">Vormittags (9–12 Uhr)</option>
        <option value="mittags">Mittags (12–14 Uhr)</option>
        <option value="nachmittags">Nachmittags (14–17 Uhr)</option>
        <option value="spaeter-nachmittag">Später Nachmittag (17–19 Uhr)</option>
      </select></div>
    <div class="c-check"><input id="c-einwilligung" name="einwilligung" type="checkbox" value="ja" required aria-describedby="e-einwilligung">
      <label for="c-einwilligung">Ich habe die <a href="/datenschutz#kontakt" target="_blank" rel="noopener">Datenschutzerklärung</a> gelesen und bin einverstanden, dass PROJEKT EX meine Angaben verarbeitet und mich unter der genannten Nummer zurückruft. <span aria-hidden="true">*</span></label>
      <span class="c-err" id="e-einwilligung"></span></div>
    <div class="c-hp" aria-hidden="true"><label for="c-hp">Bitte leer lassen</label><input id="c-hp" name="c_hp" type="text" tabindex="-1" autocomplete="off"></div>
    <input type="hidden" name="ts" value="">
    <input type="hidden" name="ref" value="">
    <input type="hidden" name="utm_source" value="">
    <input type="hidden" name="utm_medium" value="">
    <input type="hidden" name="utm_campaign" value="">
    <input type="hidden" name="utm_content" value="">
    <input type="hidden" name="utm_term" value="">
    <button class="c-btn c-btn--voll" type="submit">Rückruf anfordern</button>
    <p class="c-hinweis">Kostenlos und unverbindlich. Wir nutzen Ihre Angaben nur für den Rückruf und den Check. Gespeichert wird auch, über welchen Link Sie gekommen sind (zum Beispiel der Name der Aktion aus unserer E-Mail). Pflichtfelder sind mit * markiert. Das Angebot richtet sich an Unternehmen.</p>
  </form>
  <div class="c-danke" id="check-danke" hidden>
    <h2 class="c-formtitel">Danke, Ihre Rückrufbitte ist da.</h2>
    <p>Wir sehen uns Ihre Website an und rufen Sie zum gewünschten Zeitpunkt an. Meist melden wir uns innerhalb von zwei Werktagen. Eilig? Sie erreichen uns auch unter <a href="tel:+4915204388945">+49 1520 4388945</a> oder per Mail an <a href="mailto:kontakt@projektex.de">kontakt@projektex.de</a>.</p>
  </div>
  <div class="c-danke c-vorschau" id="check-vorschau" hidden>
    <h2 class="c-formtitel">Vorschau-Modus: nichts gesendet</h2>
    <p>Auf projektex.de geht diese Anfrage jetzt an unser Team. In dieser Vorschau wird nichts verschickt. Diese Felder würden mitgehen, auch die Herkunft aus dem Link:</p>
    <pre></pre>
  </div>
</div>''' % dict(t=kopf_tag, titel=titel, intro=intro)

PREISE = '''<div class="c-preise" data-gueltig-bis="2026-12-31">
  <div class="c-preis"><p class="c-preis-k">Website</p><p class="c-preis-z">500 €<small> netto</small></p><p class="c-preis-t">Pauschal, egal welches Design: One Pager, Website oder Shop.</p></div>
  <div class="c-preis"><p class="c-preis-k">App</p><p class="c-preis-z">700 €<small> netto</small></p><p class="c-preis-t">Für jede App, die wir für Ihren Betrieb bauen.</p></div>
</div>
<p class="c-preis-grund" data-gueltig-bis="2026-12-31">Gültig bis 31.12.2026. In der Weihnachtszeit sind wir bewusst im Preis heruntergegangen: Viele Betriebe halten im Januar ihr Geld zusammen, und wir sammeln Referenzen.</p>
<p class="c-preis-klein" data-gueltig-bis="2026-12-31">Alle Preise netto zuzüglich gesetzlicher Umsatzsteuer, nur für Unternehmen. Der Check selbst kostet nichts. Weitere Leistungen und Bedingungen stehen auf der <a href="/preise">Preisseite</a>.</p>
<p class="c-preis-grund" data-nach-ablauf="2026-12-31" hidden>Das Eröffnungsangebot ist beendet. Aktuelle Preise nennen wir Ihnen im Rückruf.</p>'''

PRUEFEN = [
  ('Ansicht auf dem Handy', 'Ob Ihre Seite auf dem Smartphone gut lesbar und bedienbar ist.'),
  ('Ladezeit', 'Wie schnell die Seite erscheint, bevor jemand wieder abspringt.'),
  ('Gefunden werden', 'Ob Ihr Betrieb bei Google unter Branche und Ort auftaucht und was in Titel und Beschreibung steht.'),
  ('Kontaktweg', 'Wie schnell Besucher anrufen, schreiben oder einen Termin anfragen können.'),
]
ABLAUF = [
  ('Rückruf anfordern', 'Das Formular dauert eine Minute: Name, Betrieb, Telefon.'),
  ('Wir sehen uns Ihre Seite an', 'Gibt es noch keine Website, schauen wir, was Kunden stattdessen über Ihren Betrieb finden.'),
  ('Wir rufen Sie an', 'Rund 15 Minuten, zum Wunschzeitpunkt. Sie erfahren drei konkrete Befunde. Danach entscheiden Sie, ob wir weitermachen.'),
]
PERSON = '''<div class="c-person"><img src="/img/team/eugen-kelberer-320.webp" alt="Eugen Kelberer, PROJEKT EX" width="320" height="320" loading="lazy" decoding="async">
<div><p class="c-person-n">Eugen Kelberer</p><p class="c-person-r">Head of Operations &amp; Business Development</p>
<p class="c-person-t">Hat zwölf Jahre lang selbst einen Betrieb geleitet, in der Spitze mit 17 Festangestellten. Er weiß, wie wenig Zeit im Tagesgeschäft für die Website bleibt.</p></div></div>'''

TITEL = 'Kostenloser Website-Check für Ihren Betrieb | PROJEKT EX'
BESCHR = 'Wir sehen uns Ihre Website an und rufen Sie zurück: kostenlos, unverbindlich, in rund 15 Minuten. Mit echten Kundenprojekten und den Eröffnungspreisen bis 31.12.2026.'

def kopfbereich(version, css_extra):
    return '''<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' ; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; manifest-src 'self'; worker-src 'self' blob:; upgrade-insecure-requests">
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
</style>
<link rel="stylesheet" href="/assets/nav.css">
<style>%(kopf)s</style>
<link rel="stylesheet" href="/assets/vendor/cookieconsent/cookieconsent.css">
<link rel="stylesheet" href="/assets/consent-theme.css">
<link rel="stylesheet" href="/assets/ep-fx.css?v=20261130">
<link rel="stylesheet" href="/assets/liquid-glass.css">
</head>
''' % dict(titel=TITEL, beschr=BESCHR, basis=basis_css(), gemeinsam=GEMEINSAM_CSS, extra=css_extra, kopf=kopf_css())

SKRIPTE = '''<script src="/assets/check.js" defer></script>
<script src="/assets/liquid-glass.js" defer></script>
<script src="/assets/nav.js" defer></script>
<script src="/assets/vendor/cookieconsent/cookieconsent.umd.js" defer></script>
<script src="/assets/consent.js" defer></script>
<script src="/assets/ep-fx.js" defer></script>
</body>
</html>
'''

GEMEINSAM_CSS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gemeinsam.css'), encoding='utf-8').read()

def seite(version, css, body, cta='Rückruf anfordern'):
    return (kopfbereich(version, css) + '<body class="check check-%s">\n<a class="skip" href="#main">Direkt zum Inhalt</a>\n' % version.lower()
            + kopf_html(cta) + '\n' + body + '\n' + fuss_html() + '\n' + SKRIPTE)

# ---------- Versionen ----------
def lade(name):
    return open(os.path.join(os.path.dirname(os.path.abspath(__file__)), name), encoding='utf-8').read()

def v1():
    karten = '\n'.join(karte(p) for p in PROJEKTE)
    pruefen = '\n'.join('<li><i aria-hidden="true">%d</i><b>%s</b><span>%s</span></li>' % (i + 1, E(a), E(b)) for i, (a, b) in enumerate(PRUEFEN))
    ablauf = '\n'.join('<li><i aria-hidden="true">%d</i><div><b>%s</b><span>%s</span></div></li>' % (i + 1, E(a), E(b)) for i, (a, b) in enumerate(ABLAUF))
    body = '''<main id="main">
<section class="v1-hero" aria-labelledby="h-hero"><div class="v1-in">
  <div class="v1-text">
    <p class="c-kicker">Für Betriebe aus Ratingen, Düsseldorf und NRW</p>
    <h1 id="h-hero">Kostenloser <span class="nb">Website-Check</span> <span class="mute">für Ihren Betrieb</span></h1>
    <p class="c-lead">Wir sehen uns Ihre Website an und rufen Sie zurück. In rund 15 Minuten wissen Sie, was Besucher heute vom Anfragen abhält und was sich mit wenig Aufwand ändern lässt.</p>
    <ul class="v1-punkte"><li>Kostenlos und unverbindlich</li><li>Drei konkrete Befunde zu Ihrer Seite</li><li>Rückruf zu Ihrer Wunschzeit</li></ul>
    <p class="v1-cta"><a class="c-btn c-btn--voll" href="#anfrage">Rückruf anfordern</a><a class="c-btn c-btn--leise" href="#referenzen">Kundenprojekte ansehen</a></p>
  </div>
  <div class="v1-form c-karte">''' + formular('h2', 'Rückruf anfordern', '<p class="c-formintro">Eine Minute, vier Angaben.</p>') + '''</div>
</div></section>

<section class="v1-sek" aria-labelledby="h-pruefen"><div class="v1-in v1-schmal">
  <h2 class="c-h2" id="h-pruefen">Vier Dinge, die über Anfragen entscheiden</h2>
  <ol class="v1-pruefen">''' + pruefen + '''</ol>
</div></section>

<section class="v1-sek v1-grau" id="referenzen" aria-labelledby="h-ref"><div class="v1-in v1-breit">
  <h2 class="c-h2" id="h-ref">Echte Kundenprojekte</h2>
  <p class="c-sub">Diese Websites haben wir für echte Betriebe gebaut. Alle Karten führen zu Kundenprojekten, nicht zu Musterseiten.</p>
  <ul class="v1-refs" role="list">''' + karten + '''</ul>
</div></section>

<section class="v1-sek" aria-labelledby="h-preis"><div class="v1-in v1-schmal">
  <h2 class="c-h2" id="h-preis">Eröffnungspreise bis 31.12.2026</h2>
  ''' + PREISE + '''
</div></section>

<section class="v1-sek v1-grau" aria-labelledby="h-ablauf"><div class="v1-in v1-schmal">
  <h2 class="c-h2" id="h-ablauf">Drei Schritte, kein Risiko</h2>
  <ol class="v1-ablauf">''' + ablauf + '''</ol>
  ''' + PERSON + '''
  <p class="v1-ende"><a class="c-btn c-btn--voll" href="#anfrage">Rückruf anfordern</a></p>
</div></section>
</main>'''
    return seite('V1', lade('v1.css'), body)

def v2():
    karten = '\n'.join(karte(p, cls='c-ref v2-ref', lazy=(i > 1)) for i, p in enumerate(PROJEKTE))
    ablauf = '\n'.join('<li><i aria-hidden="true">%d</i><b>%s</b><span>%s</span></li>' % (i + 1, E(a), E(b)) for i, (a, b) in enumerate(ABLAUF))
    pruefen = '\n'.join('<li><b>%s</b><span>%s</span></li>' % (E(a), E(b)) for a, b in PRUEFEN)
    body = '''<main id="main">
<section class="v2-hero" aria-labelledby="h-hero">
  <div class="v2-in">
    <p class="c-kicker">PROJEKT EX · Ratingen</p>
    <h1 id="h-hero">Kostenloser <span class="nb">Website-Check</span> <span>für Ihren Betrieb.</span></h1>
    <p class="c-lead">Wir sehen uns Ihre Website an und rufen Sie zurück. Kostenlos, unverbindlich, in rund 15 Minuten.</p>
    <p class="v2-cta"><a class="c-btn c-btn--voll" href="#anfrage">Rückruf anfordern</a><a class="c-btn c-btn--leise" href="#preise">Eröffnungspreise</a></p>
  </div>
  <div class="v2-reihe" aria-labelledby="h-ref"><div class="v2-in v2-reihenkopf"><h2 id="h-ref">Echte Kundenprojekte. Keine Musterseiten.</h2><p>Jede Karte öffnet eine Website, die wir für einen Betrieb gebaut haben.</p></div>
    <ul class="v2-band" role="list" tabindex="0" aria-label="Kundenprojekte, seitlich scrollbar">''' + karten + '''</ul></div>
</section>

<section class="v2-hell" aria-labelledby="h-pruefen"><div class="v2-in">
  <h2 class="v2-h2" id="h-pruefen">Das sehen wir uns an</h2>
  <ul class="v2-pruefen">''' + pruefen + '''</ul>
  <ol class="v2-ablauf">''' + ablauf + '''</ol>
</div></section>

<section class="v2-preise" id="preise" aria-labelledby="h-preis"><div class="v2-in">
  <p class="c-kicker">Eröffnungspreise bis 31.12.2026</p>
  <h2 class="v2-h2" id="h-preis">Der Check kostet nichts. Die Website danach 500 € netto.</h2>
  ''' + PREISE + '''
</div></section>

<section class="v2-hell v2-form" aria-labelledby="h-anfrage"><div class="v2-in v2-formgrid">
  <div class="v2-formtext"><h2 class="v2-h2">Wann dürfen wir anrufen?</h2>
  <p class="c-sub">Vier Angaben, eine Minute. Wir melden uns zum Wunschzeitpunkt.</p>''' + PERSON + '''</div>
  <div class="c-karte">''' + formular('h3', 'Rückruf anfordern') + '''</div>
</div></section>
</main>'''
    return seite('V2', lade('v2.css'), body)

def v3():
    zeilen = '\n'.join(zeile(p) for p in PROJEKTE)
    pruefen = '\n'.join('<li><b>%s</b><span>%s</span></li>' % (E(a), E(b)) for a, b in PRUEFEN)
    ablauf = '\n'.join('<li><i aria-hidden="true">%d</i><div><b>%s</b><span>%s</span></div></li>' % (i + 1, E(a), E(b)) for i, (a, b) in enumerate(ABLAUF))
    body = '''<main id="main">
<section class="v3-hero" aria-labelledby="h-hero"><div class="v3-in">
  <p class="c-kicker">Kostenlos · unverbindlich · 15 Minuten</p>
  <h1 id="h-hero">Kostenloser <span class="nb">Website-Check</span> für Ihren Betrieb</h1>
  <p class="c-lead">Sie schicken uns Ihre Telefonnummer. Wir sehen uns Ihre Website an und rufen Sie an, mit drei konkreten Befunden.</p>
  <p class="v3-cta"><a class="c-btn c-btn--voll" href="#anfrage">Rückruf anfordern</a></p>
  <ul class="v3-zahlen" aria-label="Auf einen Blick"><li><b>0 €</b><span>kostet der Check</span></li><li><b>15 Min.</b><span>dauert das Gespräch</span></li><li><b>2 Tage</b><span>meist bis zum Rückruf</span></li></ul>
</div></section>

<section class="v3-sek" aria-labelledby="h-pruefen"><div class="v3-in">
  <h2 class="c-h2" id="h-pruefen">Was wir uns ansehen</h2>
  <ul class="v3-pruefen">''' + pruefen + '''</ul>
  <h2 class="c-h2 v3-h2b" id="h-ablauf">So läuft es ab</h2>
  <ol class="v3-ablauf">''' + ablauf + '''</ol>
</div></section>

<section class="v3-sek v3-tint" id="referenzen" aria-labelledby="h-ref"><div class="v3-in v3-breit">
  <h2 class="c-h2" id="h-ref">Echte Kundenprojekte, keine Musterseiten</h2>
  <ul class="v3-refliste" role="list">''' + zeilen + '''</ul>
</div></section>

<section class="v3-sek" aria-labelledby="h-preis"><div class="v3-in">
  <h2 class="c-h2" id="h-preis">Eröffnungspreise bis 31.12.2026</h2>
  ''' + PREISE + '''
</div></section>

<section class="v3-sek v3-tint" aria-labelledby="h-anfrage"><div class="v3-in v3-formspalte">
  <div class="c-karte">''' + formular('h2', 'Rückruf anfordern', '<p class="c-formintro">Name, Betrieb, Telefon. Mehr brauchen wir nicht.</p>') + '''</div>
  ''' + PERSON + '''
</div></section>
</main>
<div class="v3-leiste is-weg" data-sticky-cta><span>Website-Check, kostenlos</span><a class="c-btn c-btn--voll" href="#anfrage">Rückruf anfordern</a></div>'''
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
