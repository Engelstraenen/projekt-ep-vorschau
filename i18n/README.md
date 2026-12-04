# Sprachversionen (WS-29) – nur Vorschau, nicht live

Sprachen in Livegang-Reihenfolge: en, tr, ru, ar, uk, zh (zh-Hans), ja, ko, nl, fr. Je Sprache vorerst Start, Preise, Kontakt
(Websites und die lokale Seite folgen). Die deutschen Seiten werden nicht verändert.

| Datei | Inhalt |
|---|---|
| `sprachen.json` | Sprachen, Slugs (aus SEOs `seo-texte.json`, nach dem Livegang nie mehr ändern), og:locale, availableLanguage |
| `seo/seo-texte.json`, `seo/woerterbuch-*.json` | Lieferung SEO & SICHTBARKEIT: Title, Meta, H1, H2 (1:1), Wörterbuch mit „Nicht verwenden“ |
| `quellen.de.json` | deutsche Textstücke mit ID, H2-Zuordnung SEO-H2 → deutscher Abschnitt |
| `texte/<code>.json` | Übersetzung je Sprache (Fließtext, UI, Skripttexte, Formularmeldungen) |
| `glossar/<code>.json` | festes Wörterbuch: Marke, Anrede, Tonregeln, Begriffe, verbotene Floskeln, Prüfbegriffe, `seo_keywords`, SEO-Wörterbuch inkl. Prompt-Baustein |
| `stichproben.md` | 5 Stichproben je Sprache mit Rückübersetzung |

Ablauf: `python3 i18n/build.py && python3 i18n/pruefen.py` (build ruft am Ende `tools/csp.py` auf, damit der CSP-Check der CI grün bleibt).

`pruefen.py` meldet als Fehler: verbotene Floskeln, Wörter aus „Nicht verwenden“, falsche Markenschreibung, fehlende Glossarbegriffe,
abweichende Preise gegenüber der deutschen Seite, Title/Meta/H1 nicht 1:1, Preise in Überschriften von /preise, fehlendes noindex,
lang/dir, canonical, hreflang, interne Links ohne Ziel, Sitemap, veränderte deutsche Seiten.
