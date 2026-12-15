# Handabgleich (15.12.2026)
Ablauf: Seite mit curl holen (HTML und Kopfzeilen nach /tmp/ws11/roh/<host>.html und .hdr), Prüfprogramm mit tests/check_tool/batch.php laufen lassen, dann abgleich.py: wahrheit.py liest dieselbe Seite unabhängig mit dem HTML-Parser von Python und vergleicht 13 Punkte je Seite. Abweichungen werden danach von Hand am echten HTML geprüft. Die Pfade sind für die Entwicklungsbox gedacht (nicht im Deploy-Paket).
liste.tsv: alle Testadressen (Adresse, Tab, Art).
