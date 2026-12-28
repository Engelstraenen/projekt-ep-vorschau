#!/usr/bin/env python3
"""Deploy-Paket für https://projektex.de (IONOS) bauen – ändert NICHTS im Repo.

Sammelt nur öffentliche, von Git verfolgte Dateien in einem Zielordner (Standard: ../ep-launch/dist)
und stellt dort von "GitHub-Pages-Vorschau" auf "Launch" um:
  - noindex aus allen Seiten der sitemap.xml entfernen (404, Demos, Referenzen und Alt-Adressen bleiben noindex)
  - robots.txt: Allow + Sitemap-Zeile
  - Canonical/og:url/sitemap prüfen (müssen auf https://projektex.de/ zeigen)
  - Rechtstexte: Abschnitte für NICHT genutzte Dienste ausblenden (Kategorien unten, Standard: chat, tracking;
    optional: zahlung). Die Vorschau-Quelle bleibt unverändert, die Abschnitte sind so später wieder einsetzbar.
  - Prüft, dass alle Inline-Skript-Hashes in der CSP der .htaccess stehen.

Aufruf:  python3 tools/launch_build.py [--out PFAD] [--entfernen chat,tracking[,zahlung]]
"""
import argparse, base64, hashlib, os, re, shutil, subprocess, sys
# Von Eugen am 17.11.2026 freigegeben: externe Demo-Links bleiben
DEMO_LINK = re.compile(r'https://[a-z0-9-]+\.github\.io(?:/(?!projekt-ep-vorschau)[^"\'\s<>;]*|(?=[;"\'\s<>]))')
DEMO_LINK_B = re.compile(rb'https://[a-z0-9-]+\.github\.io(?:/(?!projekt-ep-vorschau)[^"\'\s<>;]*|(?=[;"\'\s<>]))')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOMAIN = 'https://projektex.de'

# Nicht öffentlich: Repo-, Werkzeug- und Doku-Dateien, interne Vorschauen
EXCLUDE_PREFIX = ('.github/', 'docs/', 'tools/', 'tests/', 'i18n/',  # i18n/: Quellen, Glossare, Prüfskripte der Sprachversionen (WS-29), nicht öffentlich
                  'node_modules/', 'steak-seite/', 'hq-showcase/',
                  # interne Vorschauen/Werkzeuge (nicht von öffentlichen Seiten verlinkt, Vollcheck 17.11.2026)
                  'agentur/', 'vorschau/rechtspruefung/', 'vorschau/projektex-bestellprozess/', 'vorschau/cursory/',
                  'vorschau/jonas-tempo/', 'vorschau/stimmen-frau/', 'vorschau/agenturfilm-social/', 'vorschau/orbit/')
EXCLUDE_FILES = {'_config.yml', '.nojekyll', 'package.json', 'package-lock.json', '.gitignore',
                 # unverlinkt, internes Showreel – Entscheidung Eugen 02.11.: nicht ins Deploy-Paket
                 'video/portfolio/effekte-showreel-720.mp4'}
# Nachweislich unverlinkt (Prüfung 02.11.: Dateiname bzw. Stamm in keiner HTML/CSS/JS/JSON-Datei) – nur aus dem Paket, nicht aus dem Repo
EXCLUDE_RE = re.compile(r'^(img/portfolio/effekte-showreel-[^/]+'
                        r'|lab/(campaign|game|print)-gallery(-\d+)?\.webp'
                        r'|img/seite/start-prozess-moodboard-[^/]+'
                        r'|img/logo/(physio-kern|waermewerk)-weiss\.svg'
                        r'|assets/vendor/three/build/three\.(core|module)\.js)$')  # Startseite nutzt three.module.min.js
EXCLUDE_SUFFIX = ('.md', '.py', '.sh', '.log', '.bak', '.orig')

ROBOTS = """User-agent: *
Allow: /
Disallow: /kontakt.php

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: https://projektex.de/sitemap.xml
Sitemap: https://projektex.de/ki/sitemap.xml
"""

S = re.S

# Tracking (nur mit --tracking ga4,ads,meta,tiktok). Je Dienst: ID-Schlüssel in assets/consent.js,
# Überschrift des Datenschutz-Abschnitts und CSP-Freigaben (Quelle: Google-/Meta-/TikTok-Doku zu CSP).
TRACKERS = {
  'ga4':    {'key': 'ga4', 'h3': 'Google Analytics 4',
             'script-src': ['https://www.googletagmanager.com'],
             'connect-src': ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com'],
             'img-src': ['https://*.google-analytics.com', 'https://*.googletagmanager.com']},
  'ads':    {'key': 'googleAds', 'h3': 'Google Ads und Conversion-Tracking',
             'script-src': ['https://www.googletagmanager.com', 'https://www.googleadservices.com', 'https://googleads.g.doubleclick.net'],
             'connect-src': ['https://www.google.com', 'https://*.doubleclick.net', 'https://www.googleadservices.com', 'https://pagead2.googlesyndication.com'],
             'img-src': ['https://www.google.com', 'https://www.google.de', 'https://*.doubleclick.net', 'https://www.googleadservices.com'],
             'frame-src': ['https://td.doubleclick.net', 'https://www.googletagmanager.com']},
  'meta':   {'key': 'metaPixel', 'h3': 'Meta-Pixel (Facebook/Instagram)',
             'script-src': ['https://connect.facebook.net'],
             'connect-src': ['https://www.facebook.com', 'https://connect.facebook.net'],
             'img-src': ['https://www.facebook.com']},
  'tiktok': {'key': 'tiktokPixel', 'h3': 'TikTok-Pixel',
             'script-src': ['https://analytics.tiktok.com'],
             'connect-src': ['https://analytics.tiktok.com', 'https://*.tiktok.com'],
             'img-src': ['https://analytics.tiktok.com']},
}

def csp_extend(policy, add):
    parts = [p.strip() for p in policy.split(';') if p.strip()]
    names = [p.split()[0] for p in parts]
    for d, srcs in add.items():
        if d in names:
            i = names.index(d); have = parts[i].split()
            parts[i] = ' '.join(have + [x for x in srcs if x not in have])
        else:
            parts.insert(len(parts) - 1, d + " 'self' " + ' '.join(srcs)); names = [p.split()[0] for p in parts]
    return '; '.join(parts)
# (Kategorie, Datei, Muster (Regex), Ersatz). Jedes Muster MUSS genau einmal passen, sonst Abbruch
# (so fällt auf, wenn sich der Quelltext geändert hat).
RULES = [
  # Leer seit Vollcheck 17.11.2026: Datenschutz, AGB und FAQ sind bereits als Launch-Fassung geschrieben
  # (kein Chat-Widget, kein Tracking, Zahlung per Rechnung/Überweisung). Neue Regeln nur bei echten Umschaltungen.
]

def tracked_files():
    out = subprocess.run(['git', '-C', ROOT, 'ls-files', '-z'], capture_output=True, check=True).stdout
    return [p for p in out.decode().split('\0') if p]

def public(p):
    if p.startswith(EXCLUDE_PREFIX) or p in EXCLUDE_FILES or p.endswith(EXCLUDE_SUFFIX): return False
    if '/tools/' in p: return False
    if p.startswith('vorschau/') and p.endswith('.html'): return False   # interne Vorschauseiten, nur deren Medien sind verlinkt
    if EXCLUDE_RE.match(p): return False
    return True


def check_reference_videos(root, errors):
    """FEHLER, wenn eine Referenzkarte (article.pb mit Browser-/Handy-Vorschau)
    kein <video> mit vorhandenen mp4- und webm-Quellen hat, eine Videodatei
    fehlt, oder dieselbe Datei auf websites.html und apps.html liegt."""
    art_re = re.compile(r'<article\b([^>]*)>(.*?)</article>', S)
    src_re = re.compile(r'<source\b[^>]*\bsrc="([^"]+)"', S)
    vid_src_re = re.compile(r'<video\b[^>]*\bsrc="([^"]+)"', S)
    usage = {}
    for d, _, fs in os.walk(root):
        for fn in fs:
            if not fn.endswith('.html'):
                continue
            f = os.path.join(d, fn)
            rel = os.path.relpath(f, root)
            if (rel.startswith('referenzen' + os.sep) and rel != os.path.join('referenzen', 'index.html')) or rel.startswith('vorschau' + os.sep):
                continue
            h = open(f, encoding='utf-8').read()

            def resolve(src):
                clean = src.split('?', 1)[0].split('#', 1)[0]
                # Root-relative URLs (/video/…) gehören zur Website-Wurzel, nicht zur Dateisystemwurzel.
                if clean.startswith('/'):
                    return os.path.normpath(os.path.join(root, clean.lstrip('/'))), clean
                return os.path.normpath(os.path.join(d, clean)), clean

            # Jede referenzierte Videodatei muss physisch existieren
            for m in list(src_re.finditer(h)) + list(vid_src_re.finditer(h)):
                path, clean = resolve(m.group(1))
                if not re.search(r'\.(mp4|webm)$', clean, re.I):
                    continue
                if not os.path.isfile(path):
                    errors.append(f'{rel}: Videodatei fehlt: {clean}')

            for am in art_re.finditer(h):
                attrs, body = am.group(1), am.group(2)
                cls_m = re.search(r'\bclass="([^"]*)"', attrs)
                cls = cls_m.group(1) if cls_m else ''
                if 'pb' not in cls.split():
                    continue
                is_card = any(tok in body for tok in ('sc-bar', 'sc-browser', 'sc-screen', 'phone-frame', 'sc-toggle'))
                if not is_card:
                    continue
                id_m = re.search(r'\bid="([^"]+)"', attrs)
                cid = id_m.group(1) if id_m else '(ohne-id)'
                videos = re.findall(r'<video\b[^>]*>.*?</video>', body, S)
                if not videos:
                    errors.append(f'{rel} #{cid}: Referenzkarte ohne <video>')
                    continue
                for v in videos:
                    srcs = src_re.findall(v) + vid_src_re.findall(v)
                    has_mp4 = any(re.search(r'\.mp4(?:$|[?#])', s, re.I) for s in srcs)
                    has_webm = any(re.search(r'\.webm(?:$|[?#])', s, re.I) for s in srcs)
                    if not has_mp4 or not has_webm:
                        errors.append(f'{rel} #{cid}: Vorschau-Video braucht mp4- und webm-Quelle')
                    for s in srcs:
                        path, clean = resolve(s)
                        if os.path.isfile(path):
                            key = os.path.relpath(path, root)
                            usage.setdefault(key, []).append((rel, cid))
                if 'sc-toggle' in body and not videos:
                    errors.append(f'{rel} #{cid}: Play-Knopf ohne <video>')

    for vid, used in usage.items():
        pages = {p for p, _ in used}
        on_web = any(p.replace('\\', '/').endswith('leistungen/websites.html') for p in pages)
        on_app = any(p.replace('\\', '/').endswith('leistungen/apps.html') for p in pages)
        if on_web and on_app:
            cards = ', '.join(f'{p} #{c}' for p, c in used)
            errors.append(f'{vid}: dieselbe Videodatei auf websites.html und apps.html ({cards})')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(os.path.dirname(ROOT), 'ep-launch', 'dist'))
    ap.add_argument('--entfernen', default='chat,tracking,zahlung')
    ap.add_argument('--tracking', default='', help='z. B. ga4,ads,meta,tiktok – nur wenn IDs in assets/consent.js stehen')
    ap.add_argument('--hsts-start', action=argparse.BooleanOptionalAction, default=False,
                    help='HSTS max-age=300 nur für den ersten Go-Live-Tag (Standard: False = 1 Jahr max-age=31536000; includeSubDomains aus .htaccess)')
    a = ap.parse_args()
    cats = {c.strip() for c in a.entfernen.split(',') if c.strip()}
    trk = [t.strip() for t in a.tracking.split(',') if t.strip()]
    for t in trk:
        if t not in TRACKERS: sys.exit(f'unbekannter Dienst: {t} (erlaubt: {", ".join(TRACKERS)})')
    if trk: cats.discard('tracking')   # Datenschutz-Abschnitte zu Analyse/Werbung bleiben dann sichtbar
    out = os.path.abspath(a.out)
    if os.path.commonpath([out, ROOT]) == ROOT: sys.exit('Zielordner darf nicht im Repo liegen')
    if os.path.isdir(out): shutil.rmtree(out)
    files = [p for p in tracked_files() if public(p)]
    for p in files:
        dst = os.path.join(out, p); os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, p), dst)
    print(f'{len(files)} Dateien nach {out}')
    skipped = [p for p in tracked_files() if EXCLUDE_RE.match(p)]
    print(f'{len(skipped)} unverlinkte Dateien ausgeschlossen')
    errors, warns = [], []

    # GitHub-Pages-Pfadpräfix entfernen (z. B. Next-Export referenzen/nivora mit basePath /projekt-ep-vorschau)
    TEXT = ('.html', '.htm', '.js', '.mjs', '.css', '.json', '.txt', '.xml', '.svg', '.webmanifest', '.vtt')
    fixed = 0
    for d, _, fs in os.walk(out):
        for fn in fs:
            if not fn.endswith(TEXT): continue
            f = os.path.join(d, fn); b = open(f, 'rb').read()
            # github.io an der Ursprungsfassung prüfen, bevor /projekt-ep-vorschau/ zu / umgeschrieben wird
            _raw = DEMO_LINK_B.sub(b'', b)
            if b'/projekt-ep-vorschau/' in b:
                b = b.replace(b'/projekt-ep-vorschau/', b'/')
                open(f, 'wb').write(b); fixed += 1
            if b'projekt-ep-vorschau' in DEMO_LINK_B.sub(b'', b) or b'github.io' in _raw:
                errors.append(f'{os.path.relpath(f, out)}: Vorschau-Adresse (github.io/projekt-ep-vorschau) im Code')
    print(f'Pfadpräfix /projekt-ep-vorschau/ in {fixed} Dateien entfernt')

    # HSTS am ersten Tag kurz (300 s, ohne preload). Nach 1–2 stabilen Tagen (HTTPS für projektex.de UND www,
    # keine Zertifikatsfehler) erhöhen: Die Repo-.htaccess enthält bereits 1 Jahr -> Paket mit --no-hsts-start bauen und hochladen.
    if a.hsts_start:
        hp = os.path.join(out, '.htaccess'); ht = open(hp, encoding='utf-8').read()
        ht2, n = re.subn(r'Strict-Transport-Security "max-age=31536000; includeSubDomains"',
                         'Strict-Transport-Security "max-age=300"', ht)
        if n != 1: errors.append('HSTS-Zeile in .htaccess nicht gefunden')
        ht2 = ht2.replace('# HSTS: erst aktivieren', '# GO-LIVE-TAG: HSTS bewusst nur 300 s und ohne includeSubDomains/preload.\n  # Nach 1–2 stabilen Tagen auf "max-age=31536000; includeSubDomains" erhöhen (Paket ohne --hsts-start bauen).\n  # HSTS: erst aktivieren', 1)
        open(hp, 'w', encoding='utf-8').write(ht2)
        print('HSTS: Startwert max-age=300')

    # robots.txt
    open(os.path.join(out, 'robots.txt'), 'w').write(ROBOTS)

    # noindex nur auf den Seiten der Sitemap entfernen
    sitemap = open(os.path.join(out, 'sitemap.xml'), encoding='utf-8').read()
    locs = re.findall(r'<loc>([^<]+)</loc>', sitemap)
    for loc in locs:
        if not loc.startswith(DOMAIN + '/'): errors.append(f'sitemap: {loc}')
        path = loc[len(DOMAIN) + 1:] or 'index'
        f = os.path.join(out, path + 'index.html' if path.endswith('/') else path if path.endswith('.html') else path + '.html')
        if not os.path.isfile(f): errors.append(f'sitemap-Ziel fehlt: {loc}'); continue
        h = open(f, encoding='utf-8').read()
        h = re.sub(r'\s*<meta name="robots" content="noindex[^"]*">', '', h)
        for tag, attr in (('link rel="canonical" href', 'canonical'), ('meta property="og:url" content', 'og:url')):
            m = re.search(r'<' + tag + r'="([^"]+)"', h)
            if not m: errors.append(f'{path}: {attr} fehlt')
            elif m.group(1).rstrip('/') != loc.rstrip('/'): errors.append(f'{path}: {attr}={m.group(1)} != {loc}')
        open(f, 'w', encoding='utf-8').write(h)

    # Tracking-Schalter: IDs prüfen, CSP (Header + Meta) erweitern, Datenschutz anpassen, Banner neu fragen
    if trk:
        cj = open(os.path.join(out, 'assets/consent.js'), encoding='utf-8').read()
        add = {}
        for t in trk:
            m = re.search(TRACKERS[t]['key'] + r":\s*'([^']*)'", cj)
            if not m or not m.group(1): errors.append(f'Tracking {t}: keine ID in assets/consent.js ({TRACKERS[t]["key"]})')
            for d, v in TRACKERS[t].items():
                if d.endswith('-src'): add.setdefault(d, []).extend(x for x in v if x not in add.get(d, []))
        # Einwilligungen, die ohne aktive Dienste erteilt wurden, neu abfragen
        cj = re.sub(r'revision: (\d+)', lambda m: f'revision: {int(m.group(1)) + 1}', cj, count=1)
        open(os.path.join(out, 'assets/consent.js'), 'w', encoding='utf-8').write(cj)
        hp = os.path.join(out, '.htaccess'); ht = open(hp, encoding='utf-8').read()
        ht = re.sub(r'(Content-Security-Policy ")([^"]+)(")', lambda m: m.group(1) + csp_extend(m.group(2), add) + m.group(3), ht, count=1)
        open(hp, 'w', encoding='utf-8').write(ht)
        for d, _, fs in os.walk(out):
            if os.path.relpath(d, out).startswith('referenzen'): continue
            for fn in fs:
                if not fn.endswith('.html'): continue
                f = os.path.join(d, fn); h = open(f, encoding='utf-8').read()
                h2 = re.sub(r'(<meta http-equiv="Content-Security-Policy" content=")([^"]+)(")', lambda m: m.group(1) + csp_extend(m.group(2), add) + m.group(3), h)
                if h2 != h: open(f, 'w', encoding='utf-8').write(h2)
        # Datenschutz: nur gewählte Dienste behalten, Hinweis-Platzhalter dazu entfernen
        dp = os.path.join(out, 'datenschutz.html'); h = open(dp, encoding='utf-8').read()
        for t, cfg in TRACKERS.items():
            sec = re.escape('<h3>' + cfg['h3'] + '</h3>') + r'\s*<p>.*?</p>'
            if t in trk:
                h = re.sub('(' + sec + ')', lambda m: m.group(1).replace('<span class="ph">[nur bei Einsatz]</span> ', ''), h, count=1, flags=S)
            else:
                h, n = re.subn(r'\s*' + sec, '', h, count=1, flags=S)
                if n != 1: errors.append(f'Datenschutz-Abschnitt {cfg["h3"]} nicht gefunden')
        h = re.sub(r'\s*<p><span class="ph">\[Abschnitt nur behalten, wenn.*?</p>', '', h, count=1, flags=S)
        open(dp, 'w', encoding='utf-8').write(h)
        print('Tracking freigeschaltet (nach Einwilligung):', ', '.join(trk))

    # Rechtstexte: nicht genutzte Dienste ausblenden
    for cat, fn, pat, rep in RULES:
        if cat not in cats: continue
        f = os.path.join(out, fn); h = open(f, encoding='utf-8').read()
        h2, n = re.subn(pat, rep, h, flags=S)
        if n != 1: errors.append(f'Regel {cat}/{fn}: {n} Treffer statt 1 ({pat[:50]})'); continue
        open(f, 'w', encoding='utf-8').write(h2)
    print('ausgeblendet:', ', '.join(sorted(cats)) or '-')

    # Kontrollen über alle HTML-Dateien des Pakets (ohne referenzen/: eigene CSP je Ordner)
    ht = open(os.path.join(out, '.htaccess'), encoding='utf-8').read()
    csp = re.search(r'Content-Security-Policy "([^"]+)"', ht).group(1)
    ph = 0
    for d, _, fs in os.walk(out):
        for fn in fs:
            if not fn.endswith('.html'): continue
            f = os.path.join(d, fn); rel = os.path.relpath(f, out); h = open(f, encoding='utf-8').read()
            if re.search(r'github\.io|localhost|127\.0\.0\.1', DEMO_LINK.sub('', h)): errors.append(f'{rel}: Vorschau-/Test-URL im Code')
            if rel.startswith('referenzen/'): continue
            for m in re.finditer(r'<script(?P<a>[^>]*)>(?P<b>.*?)</script>', h, S):
                if 'src=' in m['a'] or 'ld+json' in m['a'] or 'text/plain' in m['a']: continue
                hs = base64.b64encode(hashlib.sha256(m['b'].encode()).digest()).decode()
                if f"'sha256-{hs}'" not in csp: errors.append(f'{rel}: Inline-Skript-Hash fehlt in .htaccess-CSP (python3 tools/csp.py)')
            n = h.count('class="ph"'); ph += n
            if n: warns.append(f'{rel}: {n} offene Platzhalter (span.ph)')
            if 'ENTWURF' in h: warns.append(f'{rel}: ENTWURF-Hinweis noch enthalten')
    # Sicherheitsnetz: ausgeschlossene Dateien dürfen nirgends im Paket referenziert sein
    blob = []
    for d, _, fs in os.walk(out):
        for fn in fs:
            if fn.endswith(('.html', '.css', '.js', '.mjs', '.json')):
                blob.append(open(os.path.join(d, fn), encoding='utf-8', errors='ignore').read())
    blob = '\n'.join(blob)
    for p in skipped:
        stem = re.sub(r'(-\d+)?\.(webp|avif|svg)$', '', os.path.basename(p))
        if stem in blob: errors.append(f'ausgeschlossene Datei wird referenziert: {p}')
    check_reference_videos(out, errors)
    for w in warns: print('WARNUNG', w)
    for e in errors: print('FEHLER ', e)
    print(f'offene Platzhalter gesamt: {ph}')
    sys.exit(1 if errors else 0)

if __name__ == '__main__':
    main()
