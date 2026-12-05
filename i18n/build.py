#!/usr/bin/env python3
"""Sprachversionen von projektex.de bauen (WS-29).

Quelle: die deutschen Seiten (index, preise, kontakt). Inhalt und Design bleiben, es kommen nur Sprachumschalter (Header und Mobilmenü) und auf Seiten mit Übersetzung hreflang dazu.
Je Sprache entsteht /<code>/index.html und /<code>/<slug>.html (Slugs in i18n/sprachen.json, aus SEOs seo-texte.json).
  i18n/texte/<code>.json    Fließtext (seg), Sätze mit Auszeichnung (html), Skripttexte (skript), UI (ui)
  i18n/seo/seo-texte.json   Title, Meta, H1, H2 von SEO & SICHTBARKEIT – werden 1:1 übernommen, nie übersetzt
  i18n/quellen.de.json      deutsche Textstücke mit ID, H2-Zuordnung
  i18n/glossar/<code>.json  Wörterbuch (wird von pruefen.py kontrolliert)
hreflang nur für Seiten, die es in der Sprache gibt, + de + x-default (deutsch); zusätzlich in sitemap.xml.
Inline-Skripte: relative Pfade auf die Wurzel + übersetzte UI-Texte; CSP-Hashes werden neu berechnet
(Meta je Seite und .htaccess, gleiche Regel wie tools/csp.py). Aufruf:  python3 i18n/build.py
"""
import base64, hashlib, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I18N = os.path.join(ROOT, 'i18n')
DOMAIN = 'https://projektex.de'
CFG = json.load(open(os.path.join(I18N, 'sprachen.json'), encoding='utf-8'))
QUELLE = json.load(open(os.path.join(I18N, 'quellen.de.json'), encoding='utf-8'))
SEO = json.load(open(os.path.join(I18N, 'seo', 'seo-texte.json'), encoding='utf-8'))
SEITEN = CFG['seiten']; DE = CFG['de']
LANGS = [l for l in CFG['sprachen'] if os.path.exists(os.path.join(I18N, 'texte', l['code'] + '.json'))]
ALL = [DE] + LANGS
BLOCK = re.compile(r'(<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>)', re.S | re.I)
ATTRS = ('alt', 'aria-label', 'placeholder', 'title')
NEW_HASHES = []


def rel_path(l, seite):
    s = l['slugs'][seite]
    return ('/' + l['code'] if l['code'] != 'de' else '') + '/' + s if s else ('/' + l['code'] + '/' if l['code'] != 'de' else '/')


def url(l, seite):
    return DOMAIN + rel_path(l, seite)


def out_file(l, seite):
    s = l['slugs'][seite]
    return os.path.join(ROOT, l['code'], (s or 'index') + '.html')


def hreflang_links(seite):
    out = [f'<link rel="alternate" hreflang="{l["hreflang"]}" href="{url(l, seite)}">' for l in ALL]
    out.append(f'<link rel="alternate" hreflang="x-default" href="{url(DE, seite)}">')
    return '\n'.join(out) + '\n'


def switch_lis(cur, seite):
    return ''.join(f'<li><a href="{rel_path(l, seite)}" hreflang="{l["hreflang"]}" lang="{l["hreflang"]}"'
                   + (' aria-current="true"' if l['code'] == cur['code'] else '') + f'>{l["name"]}</a></li>' for l in ALL)


def de_href(rel):
    rel = rel.replace('\\', '/')
    if rel in ('index.html', ''):
        return '/'
    return '/' + (rel[:-5] if rel.endswith('.html') else rel)


def seite_for_de(rel):
    name = rel.replace('\\', '/')
    if name == 'index.html':
        return 'index'
    stem = name[:-5] if name.endswith('.html') else name
    return stem if stem in SEITEN else None


def switch_lis_de(rel):
    seite = seite_for_de(rel)
    href_de = de_href(rel)
    out = []
    for l in ALL:
        href = href_de if l['code'] == 'de' else (rel_path(l, seite) if seite else rel_path(l, 'index'))
        cur = ' aria-current="true"' if l['code'] == 'de' else ''
        out.append(f'<li><a href="{href}" hreflang="{l["hreflang"]}" lang="{l["hreflang"]}"{cur}>{l["name"]}</a></li>')
    return ''.join(out)


def de_public_pages():
    out = []
    for pat in ('*.html', 'leistungen/*.html', 'branchen/*.html'):
        import glob
        for f in glob.glob(os.path.join(ROOT, pat)):
            rel = os.path.relpath(f, ROOT).replace('\\', '/')
            out.append(rel)
    return sorted(out)


def strip_de_i18n(s):
    s = re.sub(r'\n?<!--i18n:hreflang-->.*?<!--/i18n:hreflang-->\n?', '\n', s, flags=re.S)
    s = re.sub(r'\n?<link rel="stylesheet" href="/assets/i18n.css">\n?', '\n', s)
    s = re.sub(r'<details class="lang-switch">.*?</details>', '', s, flags=re.S)
    s = re.sub(r'<nav class="mega-langs"[^>]*>.*?</nav>', '', s, flags=re.S)
    return s


def inject_de(rel, s):
    """Sprachumschalter und (nur bei übersetzten Seiten) hreflang in eine deutsche Seite einsetzen. Inhalt unverändert."""
    s = strip_de_i18n(s)
    if '<header class="top">' not in s:
        return s  # Weiterleitungsseiten ohne Kopfzeile bleiben unverändert
    seite = seite_for_de(rel)
    if seite:
        block = '<!--i18n:hreflang-->\n' + hreflang_links(seite) + '<!--/i18n:hreflang-->\n'
        s, n = re.subn(r'(<link rel="canonical" href="[^"]*">\n)', lambda m: m.group(1) + block, s, count=1)
        if n != 1:
            sys.exit(f'{rel}: canonical für hreflang nicht gefunden')
    if '</head>' not in s:
        sys.exit(f'{rel}: </head> fehlt')
    s = s.replace('</head>', '<link rel="stylesheet" href="/assets/i18n.css">\n</head>', 1)
    lis = switch_lis_de(rel)
    sw = (f'<details class="lang-switch"><summary aria-label="Sprache: Deutsch"><span aria-hidden="true">DE</span></summary><ul>{lis}</ul></details>')
    if re.search(r'<div class="right">', s):
        s, n = re.subn(r'(<header class="top">.*?<div class="right">)', lambda m: m.group(1) + sw, s, count=1, flags=re.S)
        if n != 1:
            sys.exit(f'{rel}: Header-.right nicht eindeutig')
    elif re.search(r'<header class="top">', s):
        s, n = re.subn(r'(<header class="top">\s*<a class="brand"[^>]*>.*?</a>)', lambda m: m.group(1) + sw, s, count=1, flags=re.S)
        if n != 1:
            sys.exit(f'{rel}: 404-Header für Umschalter nicht gefunden')
    else:
        sys.exit(f"{rel}: header.top ohne einsetzbare Stelle")
    if re.search(r'<div class="mega" id="mega"', s):
        s, n = re.subn(r'(<div class="mega" id="mega"[^>]*>\n?)', lambda m: m.group(1) + f'<nav class="mega-langs" aria-label="Sprache"><ul>{lis}</ul></nav>', s, count=1)
        if n != 1:
            sys.exit(f'{rel}: mega-Menü nicht eindeutig')
    return s


def write_de_pages():
    n = 0
    for rel in de_public_pages():
        p = os.path.join(ROOT, rel)
        src = open(p, encoding='utf-8').read()
        out = inject_de(rel, src)
        if out != src:
            open(p, 'w', encoding='utf-8').write(out)
        n += 1
    print('de-seiten mit Umschalter:', n)


def esc(t):
    return html.escape(t, quote=False)


def seo_page(code, seite):
    return SEO['sprachen'].get(code, {}).get('seiten', {}).get(CFG['seo_schluessel'][seite])


def render_html(T, code, seite):
    h = T.get('html', {}); out = {}; sp = seo_page(code, seite)
    h1 = sp['h1'] if sp else None
    def split_blue(t):
        for sep in (' – ', ', ', '、', '، ', ' - '):
            if sep in t:
                a, b = t.split(sep, 1); return a + sep, b
        return t, ''
    if seite == 'index':
        if h1:
            a, b = split_blue(h1); out['home_h1'] = f'<h1>{esc(a)}<span class="blue">{esc(b)}</span></h1>'
        else:
            a, bl, c = (esc(x) for x in h['home_h1']); out['home_h1'] = f'<h1>{a}<span class="blue">{bl}</span>{c}</h1>'
        a, ln, c = (esc(x) for x in h['home_lead'])
        kw = T.get('ui', {}).get('lead_kw')
        if kw: a = esc(kw) + ('' if code in ('zh', 'ja') else ' ') + a
        out['home_lead'] = f'<p class="lead">{a}<a href="/webdesign-ratingen">{ln}</a>{c}</p>'
    if seite == 'preise':
        out['preise_h1'] = f'<h1>{esc(h1 or h.get("preise_h1", ""))}</h1>'
    if seite == 'kontakt':
        words = (h1.split(' ') if (h1 and ' ' in h1) else [h1]) if h1 else h['kontakt_h1'][0] + h['kontakt_h1'][1]
        sep = ' ' if (h1 and ' ' in h1) or not h1 else ''
        spans = sep.join(f'<span class="hw"><span style="--i:{i}">{esc(w)}</span></span>' for i, w in enumerate(words))
        out['kontakt_h1'] = f'<h1 data-hw>{spans}</h1>'
        a, ds, b, agb, c = (esc(x) for x in h['privacy_hint'])
        out['privacy_hint'] = (f'<p class="privacy-hint">{a}<a href="/datenschutz#kontakt">{ds}</a>{b}'
                               f'<a href="/rechtliches#agb">{agb}</a>{c}</p>')
    return out


def replace_h2(s, code, seite):
    sp = seo_page(code, seite)
    if not sp: return s
    for idx, de in QUELLE.get('h2_zuordnung', {}).get(seite, {}).items():
        i = int(idx)
        if i >= len(sp['h2']): continue
        def rep(m):
            if ' '.join(re.sub(r'<[^>]+>', '', m.group(2)).split()) == de:
                return m.group(1) + esc(sp['h2'][i]) + m.group(3)
            return m.group(0)
        s = re.sub(r'(<h2\b[^>]*>)(.*?)(</h2>)', rep, s, flags=re.S)
    return s


def translate_text(chunk, seg):
    def tx(m):
        raw = m.group(1); key = ' '.join(raw.split())
        if key in seg:
            return '>' + raw[:len(raw) - len(raw.lstrip())] + seg[key] + raw[len(raw.rstrip()):] + '<'
        return m.group(0)
    chunk = re.sub(r'>([^<]+)<', tx, chunk)
    seg_attr = {k: v.replace('"', '&quot;') for k, v in seg.items()}
    def tag(m):
        t = m.group(0)
        for a in ATTRS:
            t = re.sub(r'(\b' + a + r')="([^"]*)"', lambda mm: mm.group(1) + '="' + seg_attr.get(mm.group(2).strip(), mm.group(2)) + '"', t)
        return t
    return re.sub(r'<[a-zA-Z][^>]*>', tag, chunk)


def rewrite_links(s, l):
    pre = '/' + l['code']
    def h(m):
        v = m.group(2)
        if v and not re.match(r'(/|#|[a-z]+:|\.\./)', v): v = '/' + v
        if v == '/' or v.startswith('/#'):
            v = pre + v
        else:
            mm = re.match(r'/(preise|kontakt)(#.*)?$', v)
            if mm: v = rel_path(l, mm.group(1)) + (mm.group(2) or '')
        return m.group(1) + '="' + v + '"'
    s = re.sub(r'(\bhref)="([^"]*)"', h, s)
    return s.replace('class="brand" href="/"', f'class="brand" href="{pre}/"')


def fix_script(block, T):
    if not block.lower().startswith('<script'): return block
    block = re.sub(r'(["\'`])\./assets/', r'\1/assets/', block)
    block = re.sub(r'(["\'`])(img/kapitel/|video/agenturfilm/)', r'\1/\2', block)
    for k, de in QUELLE.get('skript', {}).items():
        tx = T.get('skript', {}).get(k)
        if not tx: continue
        tx = tx.replace('\\', '').replace("'", "\\'")
        if k in ('sk09', 'sk10'): block = block.replace('>' + de + '<', '>' + esc(tx) + '<')
        else: block = block.replace("'" + de + "'", "'" + tx + "'")
    return block


def schema(l, seite, T):
    sp = seo_page(l['code'], seite) or {}
    u = url(l, seite); site = DOMAIN + '/' + l['code'] + '/#website'
    org = {"@id": DOMAIN + "/#organisation"}
    page = {"@type": "ContactPage" if seite == 'kontakt' else "WebPage", "@id": u + "#webpage", "url": u,
            "name": sp.get('title', T['seo'][seite]['title']), "description": sp.get('meta', T['seo'][seite]['description']),
            "inLanguage": l['hreflang'], "isPartOf": {"@id": site}, "about": org, "publisher": org}
    g = [page, {"@type": "WebSite", "@id": site, "url": DOMAIN + '/' + l['code'] + '/', "name": "PROJEKT EX", "inLanguage": l['hreflang'], "publisher": org},
         {"@type": ["Organization", "ProfessionalService"], "@id": DOMAIN + "/#organisation", "name": "PROJEKT EX", "url": DOMAIN + "/",
          "availableLanguage": [("zh-Hans" if c == "zh" else c) for c in CFG['available_language']]}]
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False) + '</script>'


SCRIPT_RE = re.compile(r'<script(?P<attrs>[^>]*)>(?P<body>.*?)</script>', re.S)
CSP_BASE = ["default-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:",
            "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
            "manifest-src 'self'", "worker-src 'self' blob:", "upgrade-insecure-requests"]


def csp_hashes(s):
    out = []
    for m in SCRIPT_RE.finditer(s):
        a = m.group('attrs')
        if 'src=' in a or 'application/ld+json' in a or 'text/plain' in a: continue
        out.append("'sha256-" + base64.b64encode(hashlib.sha256(m.group('body').encode('utf-8')).digest()).decode() + "'")
    return out


def csp_meta(s):
    hs = csp_hashes(s); p = list(CSP_BASE); p.insert(1, "script-src 'self' " + ' '.join(sorted(set(hs))))
    s, n = re.subn(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '<meta http-equiv="Content-Security-Policy" content="' + '; '.join(p) + '">', s, count=1)
    assert n == 1
    NEW_HASHES.extend(hs); return s


def build_lang(l, seite, src, T):
    code = l['code']; sp = seo_page(code, seite); fb = T['seo'][seite]
    title, desc = (sp['title'], sp['meta']) if sp else (fb['title'], fb['description'])
    seg = {QUELLE['seg'][k]: esc(v) for k, v in T['seg'].items() if k in QUELLE['seg'] and v}
    if seite == 'index' and T['ui'].get('eeat'):
        k = 'Ihr sprecht direkt mit uns, vom ersten Gespräch bis zum fertigen Ergebnis.'
        seg[k] = seg.get(k, k) + ' ' + esc(T['ui']['eeat'])
    if seite == 'preise' and T['ui'].get('preise_intro'):
        seg[QUELLE['seg']['s263']] = esc(T['ui']['preise_intro'])
    s = replace_h2(src, code, seite)
    H = render_html(T, code, seite); held = {}
    for k, de in QUELLE['html'].items():
        if de in s:
            if k not in H: sys.exit(f'{code}: html-Stelle {k} fehlt')
            s = s.replace(de, f'<!--HTML:{k}-->'); held[k] = H[k]
    s = s.replace('<html lang="de">', f'<html lang="{l["hreflang"]}" dir="{l["dir"]}">', 1)
    def meta(pattern, val):
        nonlocal s
        s, n = re.subn(pattern, lambda m: m.group(1) + html.escape(val, quote=True) + m.group(2), s, count=1)
    meta(r'(<title>).*?(</title>)', title)
    meta(r'(<meta name="description" content=")[^"]*(">)', desc)
    meta(r'(<meta property="og:title" content=")[^"]*(">)', title)
    meta(r'(<meta property="og:description" content=")[^"]*(">)', desc)
    meta(r'(<meta property="og:image:alt" content=")[^"]*(">)', fb.get('og_image_alt', 'PROJEKT EX'))
    meta(r'(<meta property="og:locale" content=")[^"]*(">)', l['og'])
    meta(r'(<meta property="og:url" content=")[^"]*(">)', url(l, seite))
    meta(r'(<link rel="canonical" href=")[^"]*(">)', url(l, seite))
    alt = ''.join(f'<meta property="og:locale:alternate" content="{x["og"]}">\n' for x in ALL if x['code'] != code)
    s = re.sub(r'(<meta property="og:locale" content="[^"]*">\n)', lambda m: m.group(1) + alt, s, count=1)
    s, n = re.subn(r'(<link rel="canonical" href="[^"]*">\n)', lambda m: m.group(1) + hreflang_links(seite), s, count=1); assert n == 1
    s = re.sub(r'<script type="application/ld\+json">.*?</script>', '', s, flags=re.S)
    s, n = re.subn(r'</head>', schema(l, seite, T) + '\n<link rel="stylesheet" href="/assets/i18n.css">\n</head>', s, count=1); assert n == 1
    b0 = s.index('<body'); head, body = s[:b0], s[b0:]
    blocks = []
    def hold(m):
        blocks.append(fix_script(m.group(0), T)); return f'<!--BLOCK{len(blocks) - 1}-->'
    body = BLOCK.sub(hold, body)
    body = rewrite_links(translate_text(body, seg), l)
    body = re.sub(r'<!--BLOCK(\d+)-->', lambda m: blocks[int(m.group(1))], body)
    body = re.sub(r'<!--HTML:(\w+)-->', lambda m: rewrite_links(held[m.group(1)], l), body)
    body = body.replace('action="kontakt.php"', 'action="/kontakt.php"')
    if 'id="contact-form"' in body:
        tx2de = {esc(v): QUELLE['seg'][k] for k, v in T['seg'].items() if k in QUELLE['seg'] and v}
        def chip(m):
            de = tx2de.get(m.group(2).strip())
            return m.group(0) if de is None else m.group(1) + f' data-value="{html.unescape(de)}">' + m.group(2) + '</button>'
        body = re.sub(r'<div class="chips"[^>]*data-chips="[^"]*"[^>]*>.*?</div>',
                      lambda m: re.sub(r'(<button\b[^>]*?)>([^<]*)</button>', chip, m.group(0)), body, flags=re.S)
        body = body.replace('id="contact-form"', 'id="contact-form" data-i18n="' + html.escape(json.dumps(T['ui']['formular'], ensure_ascii=False), quote=True) + '"', 1)
        if code == 'ar': body = body.replace('id="f-email"', 'id="f-email" dir="ltr"', 1)
    body = body.replace('src="/assets/kontakt.js"', 'src="/assets/kontakt-i18n.js"')
    if code in ('fr', 'ru', 'uk'):
        parts = BLOCK.split(body)
        for i in range(0, len(parts), 2):
            parts[i] = re.sub(r'(?<=\d) (?=\d{3}\b)', '\u202f', parts[i]); parts[i] = re.sub(r'(?<=\d) €', '\u00a0€', parts[i])
        body = ''.join(parts)
    lis = switch_lis(l, seite)
    sw = (f'<details class="lang-switch"><summary aria-label="{l["label"]}: {l["name"]}"><span aria-hidden="true">{code.upper()}</span></summary><ul>{lis}</ul></details>')
    body, n = re.subn(r'(<header class="top">.*?<div class="right">)', lambda m: m.group(1) + sw, body, count=1, flags=re.S); assert n == 1
    body, n = re.subn(r'(<div class="mega" id="mega"[^>]*>\n?)', lambda m: m.group(1) + f'<nav class="mega-langs" aria-label="{l["label"]}"><ul>{lis}</ul></nav>', body, count=1); assert n == 1
    body, n = re.subn(r'(<p class="epf-hours">.*?</p>\n)', lambda m: m.group(1) + (f'    <p class="epf-hours epf-lang">{esc(T["ui"]["beratung"])}</p>\n' if T['ui'].get('beratung') else ''), body, count=1, flags=re.S)
    foot = (f'<nav class="epf-langs" aria-label="{l["label"]}"><ul>{lis}</ul></nav><p class="epf-legal-note">{T["ui"]["rechtshinweis"]}</p>\n')
    body, n = re.subn(r'(<p class="epf-legal">.*?</p>\n)', lambda m: m.group(1) + foot, body, count=1, flags=re.S); assert n == 1
    return csp_meta(head + body)


def update_htaccess(stale):
    p = os.path.join(ROOT, '.htaccess')
    if not os.path.exists(p): print('WARNUNG: .htaccess fehlt'); return
    s = open(p, encoding='utf-8').read()
    m = re.search(r"(script-src 'self' )((?:'sha256-[^']+' ?)+)", s)
    have = set(re.findall(r"'sha256-[^']+'", m.group(2)))
    allh = sorted((have - stale) | set(NEW_HASHES))
    s = s[:m.start(2)] + ' '.join(allh) + (' ' if m.group(2).endswith(' ') else '') + s[m.end(2):]
    open(p, 'w', encoding='utf-8').write(s)


def old_lang_hashes():
    old, de = set(), set()
    for seite in SEITEN:
        de |= set(csp_hashes(open(os.path.join(ROOT, seite + '.html'), encoding='utf-8').read()))
    for l in CFG['sprachen']:
        d = os.path.join(ROOT, l['code'])
        if os.path.isdir(d):
            for f in os.listdir(d):
                if f.endswith('.html'): old |= set(csp_hashes(open(os.path.join(d, f), encoding='utf-8').read()))
    return old - de


def write_sitemap():
    p = os.path.join(ROOT, 'sitemap.xml'); s = open(p, encoding='utf-8').read()
    s = re.sub(r'\s*<!--i18n:sitemap-->.*?<!--/i18n:sitemap-->', '', s, flags=re.S)
    s = re.sub(r'<xhtml:link [^>]*/>', '', s)
    if 'xmlns:xhtml' not in s:
        s = s.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">', 1)
    rows = []
    for seite in SEITEN:
        alts = ''.join(f'<xhtml:link rel="alternate" hreflang="{l["hreflang"]}" href="{url(l, seite)}"/>' for l in ALL) + f'<xhtml:link rel="alternate" hreflang="x-default" href="{url(DE, seite)}"/>'
        s = re.sub(r'(<url><loc>' + re.escape(url(DE, seite)) + r'</loc>(?:<lastmod>[^<]*</lastmod>)?)(</url>)', lambda m: m.group(1) + alts + m.group(2), s, count=1)
        for l in LANGS:
            rows.append(f'  <url><loc>{url(l, seite)}</loc><lastmod>2026-12-04</lastmod>{alts}</url>')
    s = s.replace('\n</urlset>', '\n  <!--i18n:sitemap-->\n' + '\n'.join(rows) + '\n  <!--/i18n:sitemap-->\n</urlset>', 1)
    open(p, 'w', encoding='utf-8').write(s)


def main():
    stale = old_lang_hashes()
    for l in CFG['sprachen']:
        d = os.path.join(ROOT, l['code'])
        if os.path.isdir(d):
            for f in os.listdir(d):
                if f.endswith('.html'): os.remove(os.path.join(d, f))
    for seite in SEITEN:
        src = strip_de_i18n(open(os.path.join(ROOT, seite + '.html'), encoding='utf-8').read())
        for l in LANGS:
            T = json.load(open(os.path.join(I18N, 'texte', l['code'] + '.json'), encoding='utf-8'))
            out = build_lang(l, seite, src, T)
            os.makedirs(os.path.join(ROOT, l['code']), exist_ok=True)
            open(out_file(l, seite), 'w', encoding='utf-8').write(out)
    write_de_pages()
    update_htaccess(stale); write_sitemap()
    # Abschluss mit dem CI-Werkzeug, damit `python3 tools/csp.py && git diff --exit-code` grün bleibt
    import subprocess
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'csp.py')], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)
    print('ok:', ', '.join(l['code'] for l in LANGS))


if __name__ == '__main__':
    main()
