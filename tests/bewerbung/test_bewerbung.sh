#!/usr/bin/env bash
# Lokaler Test von bewerbung.php (php -S + Fake-SMTP). Nur Testdaten.
set -u
U=http://127.0.0.1:8141/bewerbung.php
T=/workspace/ws14/tests
D=$T/daten
ALT=$(( $(date +%s) - 30 ))
ok=0; fehl=0
pruef() { # name erwartet_status erwartet_text antwort
  local name="$1" st="$2" txt="$3" resp="$4"
  local code; code=$(echo "$resp" | tail -1); local body; body=$(echo "$resp" | sed '$d')
  if [ "$code" = "$st" ] && echo "$body" | grep -qF -- "$txt"; then echo "OK    $name -> $code $body"; ok=$((ok+1));
  else echo "FEHL  $name -> $code $body (erwartet $st / $txt)"; fehl=$((fehl+1)); fi
}
senden() { # ip weitere curl-args...
  local ip="$1"; shift
  curl -s -w '\n%{http_code}' -H 'Accept: application/json' -H 'Origin: http://127.0.0.1:8141' -H "X-Forwarded-For: $ip" "$@" "$U"
}
basis=(-F "name=Test Person" -F "kontakt=test@example.org" -F "bereich=pflege" -F "ort=Ratingen" -F "umkreis=30" -F "erfahrung=3" -F "verfuegbar=sofort" -F "gehalt=38.000" -F "sonstiges=Führerschein B | Nachtschicht möglich" -F "einwilligung=ja" -F "einwilligung_version=kandidaten-einwilligung-entwurf-2026-12-16" -F "website=" -F "ts=$ALT")

rm -f "$D"/ratelimit/[0-9a-f]*
echo "== Schutz =="
pruef "GET abgewiesen" 405 "" "$(curl -s -w '\n%{http_code}' "$U")"
pruef "fremde Herkunft" 403 "Herkunft" "$(curl -s -w '\n%{http_code}' -H 'Accept: application/json' -H 'Origin: https://boese.example' "${basis[@]}" "$U")"
vorher=$(ls "$T/mails" | wc -l)
r=$(senden 10.0.0.1 "${basis[@]}" -F "website=http://spam.example"); pruef "Honeypot: neutrale Erfolgsmeldung" 200 '"ok":true' "$r"
r=$(senden 10.0.0.1 "${basis[@]}" -F "ts=$(date +%s)"); pruef "Zeitfalle: neutrale Erfolgsmeldung" 200 '"ok":true' "$r"
echo "   Zeilen in kandidaten_eingang.csv nach Honeypot/Zeitfalle: $([ -f $D/kandidaten_eingang.csv ] && tail -n +2 $D/kandidaten_eingang.csv | wc -l || echo 0); neue Mails: $(( $(ls "$T/mails" | wc -l) - vorher ))"

rm -f "$D"/ratelimit/[0-9a-f]*
echo "== Validierung =="
r=$(senden 10.0.0.2 -F "name=" -F "kontakt=quatsch" -F "bereich=xyz" -F "ort=" -F "gehalt=viel" -F "ts=$ALT"); pruef "Pflichtfelder fehlen" 422 '"name"' "$r"; echo "$r" | sed '$d'
r=$(senden 10.0.0.2 "${basis[@]}" -F "einwilligung="); pruef "ohne Einwilligung" 422 'einwilligung' "$r"
r=$(senden 10.0.0.2 "${basis[@]}" -F "lebenslauf=@$T/falsch.pdf"); pruef "PDF-Endung, aber kein PDF" 422 'PDF- oder Word-Datei' "$r"
cp "$T/lebenslauf.pdf" "$T/lebenslauf.exe"; r=$(senden 10.0.0.2 "${basis[@]}" -F "lebenslauf=@$T/lebenslauf.exe"); pruef "falsche Endung .exe" 422 'PDF- oder Word-Datei' "$r"
r=$(senden 10.0.0.2 "${basis[@]}" -F "lebenslauf=@$T/kein-docx.docx"); pruef "DOCX-Endung, aber kein DOCX" 422 'PDF- oder Word-Datei' "$r"
rm -f "$D"/ratelimit/[0-9a-f]*
head -c 5300000 /dev/zero | tr '\0' 'a' > "$T/gross.pdf"; printf '%%PDF-' | dd of="$T/gross.pdf" conv=notrunc status=none
r=$(senden 10.0.0.2 "${basis[@]}" -F "lebenslauf=@$T/gross.pdf"); pruef "Lebenslauf über 5 MB" "422" 'größer als 5 MB' "$r"

rm -f "$D"/ratelimit/[0-9a-f]*
echo "== Gültige Einsendungen =="
vorher=$(ls "$T/mails" | wc -l)
r=$(senden 10.0.0.3 "${basis[@]}" -F "lebenslauf=@$T/lebenslauf.pdf"); pruef "gültig mit PDF" 200 '"ok":true' "$r"
r=$(senden 10.0.0.4 -F "name=Test Zwei" -F "kontakt=0151 2345678" -F "bereich=steuer" -F "ort=Düsseldorf" -F "verfuegbar=datum" -F "verfuegbar_datum=2027-02-01" -F "sonstiges==SUMME(1)" -F "einwilligung=ja" -F "ts=$ALT" -F "lebenslauf=@$T/lebenslauf.docx"); pruef "gültig mit DOCX, Telefon, Formel-Text" 200 '"ok":true' "$r"
r=$(senden 10.0.0.5 -F "name=Test Drei" -F "kontakt=test3@example.org" -F "bereich=helfer" -F "ort=Essen" -F "einwilligung=ja" -F "ts=$ALT" -F "lebenslauf=@$T/lebenslauf.doc"); pruef "gültig mit DOC, ohne Lebenslauf-Pflicht" 200 '"ok":true' "$r"
sleep 1
echo "   neue Mails im Fake-SMTP: $(( $(ls "$T/mails" | wc -l) - vorher ))"

echo "== Rate-Limit (5 je Stunde) =="
rm -f "$D"/ratelimit/[0-9a-f]*
for i in 1 2 3 4 5 6; do r=$(senden 10.0.0.9 "${basis[@]}" -F "name=Rate $i"); echo "   Versuch $i: $(echo "$r" | tail -1)"; done
pruef "6. Einsendung derselben IP gesperrt" 429 'Einsendungen' "$r"

rm -f "$D"/ratelimit/[0-9a-f]*
echo "== Ohne Accept: application/json (Weiterleitung) =="
curl -s -o /dev/null -w '   Status %{http_code}, Ziel %{redirect_url}\n' -H 'Origin: http://127.0.0.1:8141' "${basis[@]}" "$U"

echo; echo "Ergebnis: $ok OK, $fehl FEHL"
