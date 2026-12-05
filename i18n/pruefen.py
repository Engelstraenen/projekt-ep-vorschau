#!/usr/bin/env python3
"""Prüft die Sprachversionen (WS-29). Aufruf: python3 i18n/pruefen.py [--json bericht.json]
FEHLER: verbotene KI-Floskel, Wort aus „nicht verwenden“ (SEO-Wörterbuch), Title/Meta/H1 nicht 1:1 aus seo-texte.json, Preis in Überschriften von /preise, fehlendes noindex, fehlender Sprachumschalter oder hreflang auf deutschen Seiten, falsche Markenschreibung, fehlender Pflichtbegriff aus dem Glossar,
abweichende Preise gegenüber der deutschen Seite, fehlende/falsche hreflang-, lang- oder dir-Angaben,
interne Links ohne Ziel. HINWEIS: deutsche Reststellen (unübersetzte Textstücke)."""
import html, json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I = os.path.join(ROOT, 'i18n')
CFG = json.load(open(os.path.join(I, 'sprachen.json'), encoding='utf-8'))
Q = json.load(open(os.path.join(I, 'quellen.de.json'), encoding='utf-8'))
SEITEN = CFG['seiten']
sys.path.insert(0, I); import build as B
LANGS = B.LANGS; ALL = B.ALL
SEO = B.SEO
DOMAIN = 'https://projektex.de'
BLOCK = re.compile(r'<(script|style|svg)\b.*?</\1>', re.S | re.I)
NUM = r'\d{1,3}(?:[.,\u202f\u00a0 ]\d{3})*'
PRICE = re.compile(r'€\s?(' + NUM + r')(?!\d)|(?<![\d.,])(' + NUM + r')\s?€')

def tracked():
    out = subprocess.run(['git', '-C', ROOT, 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True).stdout.split('\n')
    files = set(out)
    for d, _, fs in os.walk(ROOT):
        if '/.git' in d: continue
        for f in fs: files.add(os.path.relpath(os.path.join(d, f), ROOT))
    return files
FILES = tracked()
SEO_WB = {}
for _c in [l['code'] for l in CFG['sprachen']]:
    _p = os.path.join(I, 'seo', 'woerterbuch-' + _c + '.json')
    if os.path.exists(_p): SEO_WB[_c] = json.load(open(_p, encoding='utf-8'))

def text_nodes(s):
    b = BLOCK.sub(' ', s[s.find('<body'):])
    return [html.unescape(' '.join(m.group(1).split())) for m in re.finditer(r'>([^<]+)<', b) if m.group(1).strip()]

def visible(s):
    t = text_nodes(s)
    for m in re.finditer(r'\b(?:alt|aria-label|placeholder|title)="([^"]*)"', BLOCK.sub(' ', s)): t.append(html.unescape(m.group(1)))
    for m in re.finditer(r'<title>(.*?)</title>|<meta name="description" content="([^"]*)"', s): t.append(html.unescape(m.group(1) or m.group(2)))
    return '\n'.join(t)

def prices(s):
    out = []
    for line in text_nodes(s):
        line = line.replace('\u200e', '').replace('\u200f', '')
        for m in PRICE.finditer(line):
            out.append(int(re.sub(r'\D', '', m.group(1) or m.group(2))))
    return sorted(out)

def target(href):
    p = href.split('#')[0].split('?')[0]
    if p == '': return True
    rel = p.lstrip('/')
    cands = [rel, rel + '.html', rel.rstrip('/') + '/index.html', rel + 'index.html'] if rel else ['index.html']
    return any(c in FILES for c in cands)

def main():
    errs, warns, rep = [], [], {}
    de_pages = {s: open(os.path.join(ROOT, s + '.html'), encoding='utf-8').read() for s in SEITEN}
    for l in LANGS:
        c = l['code']; g = json.load(open(os.path.join(I, 'glossar', c + '.json'), encoding='utf-8'))
        r = rep.setdefault(c, {})
        for s in SEITEN:
            f = B.out_file(l, s)
            if not os.path.exists(f): errs.append(f'{c}/{s}: Seite fehlt'); continue
            h = open(f, encoding='utf-8').read(); v = visible(h); vl = v.lower(); de_v = visible(de_pages[s])
            e0 = len(errs)
            # Floskeln
            for fl in g['verbotene_floskeln']:
                if fl.lower() in vl: errs.append(f'{c}/{s}: verbotene Floskel „{fl}“')
            # Marke
            if 'PROJEKT EX' not in v: errs.append(f'{c}/{s}: Marke PROJEKT EX fehlt')
            for bad in g['marke']['verboten']:
                if re.search(r'(?<![\w])' + re.escape(bad) + r'(?![\w])', v): errs.append(f'{c}/{s}: Markenschreibung „{bad}“')
            # Glossar-Pflichtbegriffe
            for de, tx in g['pruefbegriffe'].items():
                if de.lower() in de_v.lower() and tx.lower() not in vl:
                    errs.append(f'{c}/{s}: Glossarbegriff „{de}“ -> „{tx}“ fehlt')
            # Preise
            pd, pl = prices(de_pages[s]), prices(h)
            if pd != pl: errs.append(f'{c}/{s}: Preise weichen ab: de={pd} {c}={pl}')
            r.setdefault('preise', {})[s] = {'anzahl': len(pl), 'gleich': pd == pl, 'betraege_eur': sorted(set(pl))}
            # lang/dir, canonical, hreflang
            if f'<html lang="{l["hreflang"]}" dir="{l["dir"]}">' not in h: errs.append(f'{c}/{s}: lang/dir falsch')
            want = B.url(l, s)
            if '<meta name="robots" content="noindex' not in h: errs.append(f'{c}/{s}: noindex fehlt')
            # SEO-Texte 1:1
            sp = B.seo_page(c, s)
            if sp:
                if f'<title>{html.escape(sp["title"], quote=False)}</title>' not in h and f'<title>{html.escape(sp["title"])}</title>' not in h: errs.append(f'{c}/{s}: Title nicht 1:1 aus seo-texte.json')
                if f'<meta name="description" content="{html.escape(sp["meta"])}">' not in h: errs.append(f'{c}/{s}: Meta nicht 1:1')
                h1 = re.search(r'<h1\b[^>]*>(.*?)</h1>', h, re.S)
                h1t = html.unescape(re.sub(r'<[^>]+>', '', h1.group(1))) if h1 else ''
                if ' '.join(h1t.split()).replace(' ', '') != sp['h1'].replace(' ', ''): errs.append(f'{c}/{s}: H1 nicht 1:1 ({h1t[:40]})')
                h2s = [' '.join(html.unescape(re.sub(r'<[^>]+>', '', x)).split()) for x in re.findall(r'<h2\b[^>]*>(.*?)</h2>', h, re.S)]
                used = [x for x in sp['h2'] if x in h2s]
                r.setdefault('h2_aus_seo', {})[s] = {'gesetzt': used, 'ohne_passenden_abschnitt': [x for x in sp['h2'] if x not in h2s]}
                if s == 'preise':
                    for name, t in (('Title', sp['title']), ('Meta', sp['meta']), ('H1', sp['h1'])) + tuple(('H2', x) for x in used):
                        if re.search(r'\d\s?€|€\s?\d', t): errs.append(f'{c}/preise: Preis in {name}')
            else:
                warns.append(f'{c}/{s}: keine SEO-Texte geliefert, Platzhalter aus i18n/texte/{c}.json')
            # SEO-Wörterbuch „nicht verwenden“
            wb = SEO_WB.get(c, {})
            for item in wb.get('nicht_verwenden', []):
                for bad in [x.strip() for x in item['nicht'].split(' / ')]:
                    if not bad or '(' in bad or "'" in bad or len(bad) < 2: continue
                    if re.search(r'(?<!\w)' + re.escape(bad.lower()) + r'(?!\w)', vl): errs.append(f'{c}/{s}: SEO-Wörterbuch „nicht verwenden“: {bad}')
            if f'<link rel="canonical" href="{want}">' not in h: errs.append(f'{c}/{s}: canonical falsch')
            hl = dict(re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">', h))
            if len(hl) != len(ALL) + 1 or hl.get(l['hreflang']) != want or 'x-default' not in hl: errs.append(f'{c}/{s}: hreflang unvollständig ({len(hl)})')
            for code, u in hl.items():
                if not target(u.replace(DOMAIN, '')): errs.append(f'{c}/{s}: hreflang {code} -> {u} ohne Ziel')
            # interne Links
            for m in re.finditer(r'\b(?:href|src)="(/[^"]*)"', BLOCK.sub(' ', h)):
                if not target(m.group(1)): errs.append(f'{c}/{s}: Link ohne Ziel {m.group(1)}')
            # deutsche Reste
            rest = [t for t in Q['seg'].values() if len(t) > 14 and re.search(r'[a-zäöüß]{4} [a-zäöüß]{3}', t) and html.unescape(t) in v]
            if rest: warns.append(f'{c}/{s}: {len(rest)} deutsche Textstücke: ' + ' | '.join(x[:50] for x in rest[:5]))
            r.setdefault('fehler', {})[s] = len(errs) - e0
    # deutsche Seiten: Umschalter (Header + Mobilmenü) und hreflang auf übersetzten Seiten
    for rel in B.de_public_pages():
        h = open(os.path.join(ROOT, rel), encoding='utf-8').read()
        if '<header class="top">' not in h:
            continue  # Weiterleitungsseiten ohne Kopfzeile
        if 'class="lang-switch"' not in h:
            errs.append(f'de/{rel}: Sprachumschalter im Header fehlt')
        if '<div class="mega" id="mega"' in h and 'class="mega-langs"' not in h:
            errs.append(f'de/{rel}: Sprachumschalter im Mobilmenü fehlt')
        seite = B.seite_for_de(rel)
        if seite:
            want = B.url(B.DE, seite)
            hl = dict(re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">', h))
            if len(hl) != len(ALL) + 1 or hl.get('de') != want or 'x-default' not in hl:
                errs.append(f'de/{rel}: hreflang unvollständig ({len(hl)})')
            for code, u in hl.items():
                if not target(u.replace(DOMAIN, '')):
                    errs.append(f'de/{rel}: hreflang {code} -> {u} ohne Ziel')
        # Umschalter-Links
        for href in re.findall(r'<details class="lang-switch">.*?</details>', h, flags=re.S):
            for u in re.findall(r'href="([^"]+)"', href):
                if not target(u):
                    errs.append(f'de/{rel}: Umschalter-Link ohne Ziel {u}')
    sm = open(os.path.join(ROOT, 'sitemap.xml'), encoding='utf-8').read()
    for l in LANGS:
        for s in SEITEN:
            u = B.url(l, s)
            if f'<loc>{u}</loc>' not in sm: errs.append(f'sitemap: {u} fehlt')
    for w in warns: print('HINWEIS', w)
    for e in errs: print('FEHLER ', e)
    print(f'{len(errs)} Fehler, {len(warns)} Hinweise')
    if '--json' in sys.argv:
        json.dump({'fehler': errs, 'hinweise': warns, 'sprachen': rep}, open(sys.argv[sys.argv.index('--json') + 1], 'w'), ensure_ascii=False, indent=1)
    sys.exit(1 if errs else 0)
main()
