# Konzept Bewerberseite PROJEKT EX (Entwurf, 16.12.2026)

**Ziel:** Testen, ob sich Kandidaten von selbst melden. Keine Kosten, kein Gewerbe vorerst (WS-14). Vorgeschlagene Adresse: projektex.de/bewerben.

**Zielgruppe:** Arbeitsuchende in Steuerkanzleien, Handwerk/Bau, Pflege, Logistik, Lager/Büro/Verkauf und Helfer/allgemein, in DACH, dazu EU-Fachkräfte für Stellen in Deutschland. Viele kommen übers Handy, deshalb Mobile-first.

**Botschaft, sofort sichtbar:** kostenlos für Bewerber, keine Zeitarbeit, direkte Festanstellung beim Arbeitgeber. Keine Partnerfirmen, keine Zahlen, keine Bewertungen, keine Zusagen zu Vermittlung oder Dauer.

**Ablauf für Kandidaten:** eintragen → wir melden uns, wenn eine Stelle passt → vor jeder Weitergabe nennen wir den Arbeitgeber und fragen. Das entspricht der Einwilligungsvorlage (Weitergabe nur im Einzelfall).

**Formular:** Name, E-Mail oder Telefon, Wunschbereich, Ort, Umkreis, Berufserfahrung, verfügbar ab, Gehaltswunsch, Sonstiges, Lebenslauf optional (PDF/DOC/DOCX bis 5 MB), Pflicht-Checkbox Einwilligung. Datenschutzhinweis mit 12 Monaten Speicherdauer, markiert „rechtlich gegenlesen“.

**Mehrsprachigkeit:** nur vorbereitet. Oben rechts steht ein Sprachumschalter mit „Deutsch“ und English, Polski, Română als „folgt“. Übersetzungen kommen später, am besten mit eigenem Ordner je Sprache (/en/bewerben usw.).

**Drei Versionen:**
- **V1 (empfohlen): hell wie projektex.de.** Links die Botschaft mit den drei Aussagen, rechts das Formular direkt sichtbar, auf dem Handy ein Knopf „Jetzt eintragen“. Kürzester Weg zum Formular, ruhig und vertraut.
- **V2: dunkler Einstieg.** Große Überschrift, drei Aussagen als Etiketten, Bereiche als große Liste zum Antippen, Formular darunter auf hellem Grund. Auffälliger, aber das Formular liegt weiter unten.
- **V3: Bereich zuerst, Formular in drei Schritten.** Bereichs-Kacheln oben, dann Kontakt → Stelle und Erfahrung → Einwilligung. Wirkt kürzer pro Schritt, braucht aber mehr Klicks.

**Warum V1:** Das Formular ist auf dem Desktop sofort zu sehen und auf dem Handy einen Tipp entfernt. Die drei Kernaussagen stehen direkt daneben. Das passt zum Testziel, möglichst viele Eintragungen zu bekommen.

**Datenweg (später, Branch bewerberseite):** Formular → bewerbung.php (Prüfung, Honeypot, Zeitfalle, Rate-Limit) → Dateien außerhalb des Webroots: kandidaten_eingang.csv (Format der Vorlage), kontakte.csv, einwilligungen.csv, lebenslaeufe/ → Benachrichtigung per E-Mail an kontakt@ über den SMTP-Weg des Kontaktformulars, ohne Anhang.
