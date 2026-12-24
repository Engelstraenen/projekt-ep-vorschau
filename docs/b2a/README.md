# B2A / KI-Sichtbarkeit – Vorbereitete Aktivierungs-Vorlagen

Dieser Ordner liegt unter `docs/b2a/` und wird durch `tools/launch_build.py` automatisch **nicht** auf IONOS ausgespielt.

## 1. `sameas-verzeichnisse.json`
- Im aktiven JSON-LD von `index.html` (`https://projektex.de/#organisation`) stehen ausschließlich die 2 live verifizierten Profile (`Instagram`, `TikTok`).
- Sobald ein Verzeichnis- oder Social-Profil aus `vorbereitet_nach_eintragung` angelegt und öffentlich unter HTTP 200 abrufbar ist, die echte Profil-URL eintragen und ins `sameAs`-Array der `index.html` übernehmen.

## 2. `bewertungen-vorlage.html` & `bewertungen-schema-vorlage.json`
- Im Repo existieren aktuell keine freigegebenen, verifizierten Einzelbewertungen.
- Google Rich Results und KI-Systeme sanktionieren erfundene oder leere `AggregateRating`/`Review`-Blöcke.
- Sobald echte Kundenbewertungen vorliegen (z. B. Google Unternehmensprofil, ProvenExpert oder direkt freigegebene Kundenstimmen):
  1. Sichtbare HTML-Sektion aus `bewertungen-vorlage.html` auf `index.html` (und optional `preise.html`) einbinden.
  2. Exakt dieselben echten Zahlen und Zitate aus `bewertungen-schema-vorlage.json` in das bestehende `Organization`-JSON-LD (`https://projektex.de/#organisation`) übernehmen.
  3. Per `python3 tools/launch_build.py` prüfen und nach Freigabe ausspielen.
