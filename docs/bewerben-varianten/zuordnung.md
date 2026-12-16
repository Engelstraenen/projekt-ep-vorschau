# Zuordnung Formularfelder → kandidaten_vorlage.csv

Vorlage: `/workspace/ep-hq/coach/personalvermittlung/daten/kandidaten/kandidaten_vorlage.csv` (34 Spalten, Semikolon, Kopfzeile identisch in `kandidaten_eingang.csv`, per cmp geprüft).

| Formularfeld | Name im Formular | Spalte in kandidaten_vorlage.csv | Wie gespeichert |
|---|---|---|---|
| Name | `name` | **keine Spalte vorhanden** | in `kontakte.csv` (kandidat_id, name, kontakt, kontakt_art, lebenslauf_datei, eingang_zeit), verknüpft über `kandidat_id` |
| E-Mail oder Telefon | `kontakt` | **keine Spalte vorhanden** | in `kontakte.csv`, `kontakt_art` = email oder telefon |
| Wunschbereich | `bereich` | `bereich` | Schlüssel: steuer, handwerk, pflege, logistik, lager-buero-verkauf, helfer |
| Ort | `ort` | `ort` | Text |
| Umkreis | `umkreis` | `umkreis_km` | 10, 20, 30, 50, 100 oder leer |
| Berufserfahrung | `erfahrung` | `berufserfahrung_jahre` | Untergrenze der Auswahl: 0, 1, 3, 6, 11 |
| Verfügbar ab | `verfuegbar`, `verfuegbar_datum` | `verfuegbar_ab` | sofort, 2-wochen, 1-monat, 3-monate oder Datum JJJJ-MM-TT |
| Gehaltswunsch brutto/Jahr | `gehalt` | `wunsch_gehalt_jahr` | Zahl, Punkte und Leerzeichen entfernt |
| Sonstiges | `sonstiges` | `sonstiges` | Freitext, Zeilenumbrüche werden zu „ \| “ |
| Lebenslauf (optional) | `lebenslauf` | **keine Spalte vorhanden** | Datei in `lebenslaeufe/`, Dateiname in `kontakte.csv` Spalte `lebenslauf_datei`; `lebenslauf_vorpruefung` bleibt leer bis zur Prüfung |
| Einwilligung (Pflicht) | `einwilligung` | `einwilligung_datum` | Datum JJJJ-MM-TT; genauer Zeitstempel, Weg, Textversion, Zweck und SHA-256 des Wortlauts in `einwilligungen.csv` |
| – | – | `kandidat_id` | automatisch: BW-JJJJMMTT-XXXXXX |
| – | – | `quelle` | „eigene Bewerbung ueber Landingpage /bewerben“ |
| – | – | `status` | „neu“ |
| – | – | `pruefstatus` | „offen“ (laut Prüfablauf Stufe 2) |
| – | – | `einwilligung_weitergabe_an_arbeitgeber` | „nein“ (Weitergabe nur nach Zustimmung im Einzelfall) |
| – | – | alle übrigen Prüfspalten (beruf, qualifikation, kenntnisse, abschluss, fuehrerschein, sprachniveau, arbeitserlaubnis, herkunft_abschluss, anerkennung_status, lebenslauf_vorpruefung, nachweise_geprueft, interview_score, fachtest_score, referenzen_einwilligung, ampel, freigabe_vorstellung, freigabe_firma, pruef_datum, pruef_notiz, ort_lat, ort_lon) | leer, werden bei der Prüfung ergänzt |

**Lücke:** Die Vorlage hat keine Spalten für Name und Kontakt. Deshalb liegt `kontakte.csv` daneben, damit die Vorlage und die Programme (abgleich.py liest per Spaltenname) unverändert bleiben. Alternative: zwei Spalten `name` und `kontakt` an die Vorlage anhängen. Das entscheidet COACH/PERSONALVERMITTLUNG.
