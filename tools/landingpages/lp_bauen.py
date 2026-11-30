#!/usr/bin/env python3
"""Landingpages aus den freigegebenen SEO-Texten bauen (Quelle: tools/landingpages/quellen/*.md, Stand SEO 23.11.2026).
Seitenrahmen (Kopf, Menü, Footer) kommt aus leistungen/websites.html, wie bei tools/branchen/bauen.py.
Aufruf: python3 tools/landingpages/lp_bauen.py   danach: python3 tools/saubere_links.py, python3 tools/csp.py"""
import os, re, json, html, glob
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = 'https://projektex.de'
STAND = '2026-11-30'
KICKER = {'/leistungen/ki-telefonassistent': 'Leistungen · KI-Telefonassistent', '/ki-agentur': 'KI-Agentur · Ratingen',
          '/website-kosten': 'Ratgeber · Website-Kosten', '/webdesign-ratingen': 'Webdesign · Ratingen', '/webdesign-duesseldorf': 'Webdesign · Düsseldorf'}
CRUMB = {'/leistungen/ki-telefonassistent': 'KI-Telefonassistent', '/ki-agentur': 'KI-Agentur', '/website-kosten': 'Website-Kosten',
         '/webdesign-ratingen': 'Webdesign Ratingen', '/webdesign-duesseldorf': 'Webdesign Düsseldorf'}
E_ = lambda t: html.escape(t, quote=True).replace('&#x27;', "'")

def rd(p): return open(os.path.join(ROOT, p), encoding='utf-8').read()

def shell(pre):
    s = rd('leistungen/websites.html')
    head = s[:s.index('</head>')]
    head = re.sub(r'<script type="application/ld\+json">.*?</script>\s*', '', head, flags=re.S)
    head = re.sub(r'<style>.*?</style>\s*', '', head, flags=re.S)
    head = re.sub(r'<link rel="stylesheet" href="[^"]*(tracking|showcase)\.css[^"]*">\s*', '', head)
    if 'themen.css' not in head: head += '<link rel="stylesheet" href="../assets/themen.css">\n'
    if 'branchen.css' not in head: head += '<link rel="stylesheet" href="../assets/branchen.css">\n'
    body = s[s.index('<body>'):s.index('<main id="main">')].replace(' aria-current="page"', '')
    foot = s[s.index('</main>') + 7:]; foot = foot[:foot.index('<script')]
    scripts = ''.join('<script src="../assets/' + x + '" defer></script>\n' for x in
                      ('nav.js', 'vendor/cookieconsent/cookieconsent.umd.js', 'consent.js', 'ep-fx.js', 'rubriken.js', 'branchen.js'))
    parts = [head, body, foot, scripts]
    if pre == '':  # Seite liegt im Wurzelordner: relative Pfade eine Ebene hoeher
        parts = [re.sub(r'((?:href|src|srcset|content|poster)="|, )\.\./', r'\1', x) for x in parts]
        parts = [re.sub(r'(srcset="[^"]*")', lambda m: m.group(1).replace('../', ''), x) for x in parts]
    return parts

def link(u, pre):
    if re.match(r'(https?:|mailto:|tel:|#)', u): return u
    path, _, frag = u.partition('#'); frag = ('#' + frag) if frag else ''
    if path == '/': return pre + 'index.html' + frag
    if path.endswith('/'): return pre + path.lstrip('/') + frag
    return pre + path.lstrip('/') + '.html' + frag

def inline(t, pre):
    t = E_(t).replace('&quot;', '"')
    t = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: '<a href="' + link(html.unescape(m.group(2)), pre) + '">' + m.group(1) + '</a>', t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', t)
    return t

def blocks(lines, pre):
    out = []; i = 0
    while i < len(lines):
        l = lines[i]
        if not l.strip(): i += 1; continue
        if l.startswith('### '): out.append('<h3>' + inline(l[4:].strip(), pre) + '</h3>'); i += 1; continue
        if l.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'): rows.append(lines[i]); i += 1
            cells = [[c.strip() for c in r.strip().strip('|').split('|')] for r in rows if not re.match(r'^\|[\s:|-]+\|?$', r.strip())]
            h, *b = cells
            out.append('<div class="lp-table"><table><thead><tr>' + ''.join('<th scope="col">' + inline(c, pre) + '</th>' for c in h) + '</tr></thead><tbody>' +
                       ''.join('<tr>' + ''.join(('<th scope="row">' if k == 0 else '<td>') + inline(c, pre) + ('</th>' if k == 0 else '</td>') for k, c in enumerate(r)) + '</tr>' for r in b) + '</tbody></table></div>')
            continue
        if re.match(r'^- ', l):
            items = []
            while i < len(lines) and re.match(r'^- ', lines[i]): items.append(lines[i][2:]); i += 1
            out.append('<ul class="lp-list">' + ''.join('<li>' + inline(x, pre) + '</li>' for x in items) + '</ul>'); continue
        if re.match(r'^\d+\. ', l):
            items = []
            while i < len(lines) and re.match(r'^\d+\. ', lines[i]): items.append(re.sub(r'^\d+\. ', '', lines[i])); i += 1
            out.append('<ol class="lp-list">' + ''.join('<li>' + inline(x, pre) + '</li>' for x in items) + '</ol>'); continue
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(### |\||- |\d+\. )', lines[i]): para.append(lines[i].strip()); i += 1
        out.append('<p>' + inline(' '.join(para), pre) + '</p>')
    return '\n'.join(out)

def mask(h1): return ' '.join('<span class="hw"><span style="--i:%d">%s</span></span>' % (i, E_(w)) for i, w in enumerate(h1.split(' ')))

def kontaktzeile(t):
    parts = []
    for x in [p.strip() for p in t.split('·')]:
        if x == 'kontakt@projektex.de': parts.append('<a href="mailto:kontakt@projektex.de">kontakt@projektex.de</a>')
        elif x.startswith('+49 1520 4388945'): parts.append('<a href="tel:+4915204388945">+49 1520 4388945</a>' + E_(x[len('+49 1520 4388945'):]))
        elif x == 'WhatsApp': parts.append('<a href="https://wa.me/4915204388945">WhatsApp</a>')
        else: parts.append(E_(x))
    return ' · '.join(parts)

def bau(md):
    s = open(md, encoding='utf-8').read()
    slug = re.search(r'\*\*URL-Slug:\*\* `([^`]+)`', s).group(1)
    title = re.search(r'\*\*Title \([^)]*\):\*\* (.+)', s).group(1).strip()
    meta = re.search(r'\*\*Meta-Description \([^)]*\):\*\* (.+)', s).group(1).strip()
    h1 = re.search(r'^- \*\*H1:\*\* (.+)$', s, re.M).group(1).strip()
    pre = '../' if slug.count('/') > 1 else ''
    voll = s[s.index('## Volltext'):]
    voll = voll[:voll.index('\n## CTA')]
    lines = voll.split('\n')[1:]
    while not lines[0].startswith('# '): lines.pop(0)
    assert lines[0][2:].strip() == h1, (md, lines[0])
    lines = lines[1:]
    # Lead = erster Absatz vor dem ersten H2 (ein evtl. *Stand*-Satz wird darunter gezeigt)
    pre_h2 = []
    while lines and not lines[0].startswith('## '): pre_h2.append(lines.pop(0))
    paras = [p for p in '\n'.join(pre_h2).split('\n\n') if p.strip()]
    stand = [p for p in paras if re.match(r'^\*Stand', p.strip())]
    paras = [p for p in paras if p not in stand]
    if paras: lead = inline(' '.join(paras[0].split('\n')).strip(), pre); rest_intro = paras[1:]
    else: lead = E_(meta); rest_intro = []  # kein Einleitungsabsatz: Meta-Text als Lead
    secs = []; cur = None
    for l in lines:
        if l.startswith('## '): cur = [l[3:].strip(), []]; secs.append(cur)
        elif cur: cur[1].append(l)
    out = []
    if stand or rest_intro:
        out.append('  <section class="block lp"><div class="split"><div></div><div>' + blocks('\n\n'.join(rest_intro + stand).split('\n'), pre) + '</div></div></section>')
    n = 0
    for name, body in secs:
        n += 1
        if name == 'Häufige Fragen':
            qs = []; q = None
            for l in body:
                if l.startswith('### '): q = [l[4:].strip(), []]; qs.append(q)
                elif q is not None: q[1].append(l)
            out.append('  <section class="block faq lp" id="fragen"><div class="split"><h2>Häufige Fragen</h2><div>' +
                       '\n'.join('<details><summary>' + inline(a, pre) + '</summary>' + blocks(b, pre) + '</details>' for a, b in qs) + '</div></div></section>')
            continue
        out.append('  <section class="block lp" aria-labelledby="lp-h%d"><div class="split"><h2 id="lp-h%d">%s</h2><div>%s</div></div></section>' % (n, n, inline(name, pre), blocks(body, pre)))
    cta = s[s.index('\n## CTA'):]; cta = cta[:cta.index('\n## ', 5)]
    g = lambda k: (re.search(r'\*\*' + k + r':\*\* (.+)', cta) or [None, None])[1]
    btns = re.findall(r'\*\*(?:Zweiter )?Button:\*\* (.+?) → `([^`]+)`', cta)
    ctab = ('  <section class="cta-band"><h2>' + E_(g('Überschrift')) + '</h2><p class="lp-cta-text">' + inline(g('Text'), pre) + '</p><div class="ctas">' +
            ''.join('<a class="btn%s" href="%s">%s</a>' % ('' if k == 0 else ' ghost', link(u, pre), E_(t)) for k, (t, u) in enumerate(btns)) + '</div>' +
            ('<p class="lp-cta-kontakt">' + kontaktzeile(g('Darunter')) + '</p>' if g('Darunter') else '') + '</section>')
    crumbs = '  <nav class="crumbs" aria-label="Brotkrumen"><a href="' + pre + 'index.html">Start</a> / <span aria-current="page">' + E_(CRUMB[slug]) + '</span></nav>'
    hero = ('  <section class="hero page-hero solo sc-hero th-hero">\n    <div>\n      <p class="kicker"><span></span><span>' + E_(KICKER[slug]) + '</span></p>\n'
            '      <h1 data-hw>' + mask(h1) + '</h1>\n      <p class="lead">' + lead + '</p>\n    </div>\n  </section>')
    main = crumbs + '\n' + hero + '\n' + '\n'.join(out) + '\n' + ctab
    ld = json.loads(re.search(r'## Schema\.org \(JSON-LD\)\s*```json\s*(.*?)```', s, re.S).group(1))
    for node in ld.get('@graph', []):
        if node.get('@type') == 'Article': node.setdefault('datePublished', STAND); node.setdefault('dateModified', STAND)
    url = SITE + slug
    head, body, foot, scripts = shell(pre)
    head = re.sub(r'<title>.*?</title>', '<title>' + E_(title) + '</title>', head)
    for k, v in (('name="description"', meta), ('property="og:title"', title), ('property="og:description"', meta), ('property="og:url"', url)):
        head = re.sub(r'<meta ' + k + r' content="[^"]*">', '<meta ' + k + ' content="' + E_(v) + '">', head)
    head = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="' + url + '">', head)
    head += '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(',', ':')) + '</script>\n'
    page = head + '</head>\n' + body + '<main id="main">\n' + main + '\n</main>' + foot + scripts + '</body>\n</html>\n'
    ziel = os.path.join(ROOT, slug.lstrip('/') + '.html')
    open(ziel, 'w', encoding='utf-8').write(page); print('gebaut', os.path.relpath(ziel, ROOT), len(title), len(meta))
    return slug

if __name__ == '__main__':
    for md in sorted(glob.glob(os.path.join(ROOT, 'tools/landingpages/quellen/*.md'))): bau(md)
