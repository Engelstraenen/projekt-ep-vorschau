/* PROJEKT EX · SYSTEME Business-Cockpit V2.0 Executive Hybrid – Vollständiger Demo-Datensatz (kein DHL, nur eigene Lieferwagen) */
(function () {
  'use strict';
  const A = '../business-shared/assets/';
  const T = '../business-shared/assets/thumbs/';
  const P = '../business-shared/assets/portraets/';

  window.PEX_V2_DATA = {
    NAV: [
      { id: 'uebersicht', grp: 'Cockpit · Geschäftsführung', label: 'Übersicht', crumb: 'Cockpit · Geschäftsführung › Übersicht', icon: 'grid',
        sub: 'Alle Abteilungen der Paketstadt live vernetzt – Umsätze, Margen, Warnungen und Direktzugriff ohne Klicken ins Leere.' },
      { id: 'kalkulation', label: 'Kalkulation & Controlling', crumb: 'Cockpit · Geschäftsführung › Kalkulation & Controlling', icon: 'calc',
        sub: 'EK, Gemeinkosten, VK, Deckungsbeitrag und Live-Margenrechner je Artikel und Auftrag.' },

      { id: 'fuhrpark', grp: 'Logistik & Betrieb', label: 'Fuhrpark & Lieferwagen', crumb: 'Einkauf & Logistik › Fuhrpark & eigene Lieferwagen', icon: 'truck', badge: 1,
        sub: 'Eigene Lieferwagen (kein DHL): Verschleiß, TÜV, Live-GPS, Laderaum-Auslastung und Tour-Marge.' },
      { id: 'lager', label: 'Lager & Versand', crumb: 'Einkauf & Logistik › Lager & Versand', icon: 'box', badge: 2,
        sub: 'Artikelbestand mit echten Produktfotos, Regalzonen A–C, Mindestbestand-Ampel und eigenen Versandtouren.' },
      { id: 'einkauf', label: 'Einkauf & Lieferanten', crumb: 'Einkauf & Logistik › Einkauf & Lieferanten', icon: 'cart', badge: 1,
        sub: 'Lieferanten-Termintreue, Einkaufspreise, Nachbestellungen und Wareneingang.' },
      { id: 'produktion', label: 'Produktion & Wartung', crumb: 'Betrieb › Produktion & Wartung', icon: 'cog', badge: 1,
        sub: 'Stickmaschinen, Packtisch, Verschleiß-/Wartungsbalken und laufende Fertigungsaufträge.' },
      { id: 'personal', label: 'Personal & Schichten', crumb: 'Betrieb › Personal & Schichtplanung', icon: 'users',
        sub: 'Team mit Porträts, Live-Status, Wochen-Schichtplan, Urlaubsanträge und Lohnkosten je Abteilung.' },

      { id: 'finanzen', grp: 'Finanzen & Vertrieb', label: 'Buchhaltung & Finanzen', crumb: 'Finanzen › Buchhaltung & Finanzen', icon: 'euro', badge: 2,
        sub: 'Liquidität, offene Posten, Erlöse nach Abteilung und prüfbare Beleg-Vorschau.' },
      { id: 'erechnung', label: 'E-Rechnung', crumb: 'Finanzen › E-Rechnung (XRechnung & ZUGFeRD)', icon: 'doc', badge: 3,
        sub: 'Eingangsrechnungen prüfen & freigeben, Ausgangsrechnungen als XRechnung/ZUGFeRD erzeugen.' },
      { id: 'verkauf', label: 'Verkauf & Retail', crumb: 'Vertrieb › Verkauf & Retail', icon: 'store',
        sub: 'Filial-/Retail-Umsatz, Online-Shop und Marktplätze im direkten Kanal- und Margenvergleich.' },
      { id: 'social', label: 'Instagram & Social Media', crumb: 'Vertrieb › Instagram & Social Media', icon: 'insta',
        sub: 'Beitrags-Thumbnails, Reichweite, Klicks, zugeordneter Shop-Umsatz und Redaktionsplan.' },
      { id: 'crm', label: 'CRM & Angebote', crumb: 'Vertrieb › CRM & Angebote', icon: 'deal',
        sub: 'B2B-Kunden, Angebots-Pipeline mit Abschlusswahrscheinlichkeit und direkter Auftragsanlage.' },
      { id: 'auftraege', label: 'Aufträge', crumb: 'Vertrieb › Aufträge', icon: 'list',
        sub: 'Kundenaufträge mit Artikel-Fotos, Lagerreservierung, Lieferwagen-Zuweisung und Rechnung.' },
      { id: 'service', label: 'Kundenservice & Retouren', crumb: 'Vertrieb › Kundenservice & Retouren', icon: 'shield', badge: 2,
        sub: 'Reklamationen mit Produktfoto des betroffenen Artikels, Retourenquote und sofortige Ersatzlieferung.' },

      { id: 'kundenportal', grp: 'Portal & Steuerung', label: 'Kundenportal', crumb: 'Portal › Kundenportal (B2B-Ansicht)', icon: 'link',
        sub: 'Was Großkunden sehen: bestellte Artikel mit Fotos, eigener Lieferwagen-Status, Zustellnachweis & Rechnungen.' },
      { id: 'projekte', label: 'Projektboard', crumb: 'Steuerung › Projektboard', icon: 'board',
        sub: 'Abteilungsübergreifende Aufgaben mit Zuständigkeit, Termin und direktem Fortschritt.' },
      { id: 'automationen', label: 'Automationen', crumb: 'Steuerung › Automationen', icon: 'bolt',
        sub: 'Regeln, die Lager, eigenen Fuhrpark, Buchhaltung und Einkauf automatisch verbinden.' },
    ],

    VEHICLES: [
      {
        id: 'ps-l-101', plate: 'PS-L 101', type: 'Sprinter 3,5 t', shortStatus: 'auf Tour', statusText: 'bereit · auf Tour', statusTone: 'ok',
        km: '48.210 km', img: A + 'van-sprinter-frei.webp', thumb: T + 'van-sprinter-frei.webp',
        loadPct: 83, volUsed: '9,6', volMax: '11,5 m³', weightKg: 612, segs: 8,
        tourId: 'TO-2026-0412', tourDate: 'Mo 28.12.', stopsCount: 3, routeShort: 'Talheim → Mühlbach → Seeblick · 52 km',
        tourCost: '102,34 €', tourRev: '148,00 €', tourMargin: '31 %', tourDb: '45,66 €', tourStarted: false,
        nextStop: 'Concept Store Kranich', eta: '09:42', rem: '14 min',
        gpsPath: 'M 46 132 C 82 118, 92 92, 126 84 C 168 74, 174 44, 212 36 C 244 29, 268 24, 286 20',
        gpsNodes: [
          { x: 46, y: 132, lbl: 'Lager', cur: true },
          { x: 126, y: 84, lbl: 'Talheim' },
          { x: 212, y: 36, lbl: 'Mühlbach' },
          { x: 286, y: 20, lbl: 'Seeblick' }
        ],
        driver: { name: 'Kemal A.', role: 'Fahrer · PS-L 101 · bis 16:00', phone: '+49 170 412 8801', img: P + 'ma05.webp' },
        metrics: {
          verschleiss: [
            { k: 'Reifenprofil', v: '78 %', u: '5,9 mm', sub: 'Wechsel unter 3 mm', pct: 78, tone: 'ok' },
            { k: 'Bremsbeläge', v: '84 %', u: '', sub: 'vorne 9,1 mm Rest', pct: 84, tone: 'ok' },
            { k: 'Nächster Service', v: '4.200', u: 'km', sub: 'Öl, Filter, Inspektion', pct: 72, tone: 'ok' },
            { k: 'TÜV / Prüfung', v: '04/2027', u: '', sub: '26.04.2027 · 120 Tage', pct: 80, tone: 'ok' },
            { k: 'Kraftstoff', v: '68 %', u: 'Diesel', sub: '8,4 l/100 km · 540 km', pct: 68, tone: 'warn' },
            { k: 'Kosten je km', v: '0,84', u: '€/km', sub: 'Ziel ≤ 0,90 €/km', pct: 86, tone: 'ok' },
            { k: 'Auslastung', v: '83 %', u: 'Laderaum', sub: '26 Packstücke · 1 Palette', pct: 83, tone: 'ok' },
            { k: 'Marge je Tour', v: '31 %', u: 'DB 45,66 €', sub: 'Erlös 148 € · Kosten 102,34 €', pct: 78, tone: 'ok' }
          ],
          wartung: [
            { k: 'Letzte Inspektion', v: '14.09.26', u: '', sub: '42.400 km · ohne Mängel', pct: 100, tone: 'ok' },
            { k: 'Starterbatterie', v: '92 %', u: '12,7 V', sub: 'Kaltstarttest bestanden', pct: 92, tone: 'ok' },
            { k: 'AdBlue-Tank', v: '61 %', u: '14 l', sub: 'Reichweite ca. 4.800 km', pct: 61, tone: 'ok' },
            { k: 'Ladungssicherung', v: 'OK', u: 'Geprüft', sub: '8 Zurrgurte + Sperrbalken', pct: 100, tone: 'ok' }
          ],
          kosten: [
            { k: 'Kraftstoff/Monat', v: '612 €', u: '', sub: '1.840 km im Dezember', pct: 74, tone: 'ok' },
            { k: 'Wartungsrücklage', v: '215 €', u: '/Monat', sub: '0,12 €/km kalkuliert', pct: 80, tone: 'ok' },
            { k: 'Leasing & Vers.', v: '680 €', u: '/Monat', sub: 'Vollkasko + Flottenrabatt', pct: 82, tone: 'ok' },
            { k: 'Ersparnis vs. Kurier', v: '+1.240 €', u: '/Monat', sub: 'Eigener Lieferwagen aktiv', pct: 94, tone: 'ok' }
          ],
          touren: [
            { k: 'Stopp 1 · Talheim', v: '09:42', u: 'ETA', sub: 'Concept Store Kranich · 12 Pakete', pct: 100, tone: 'ok' },
            { k: 'Stopp 2 · Mühlbach', v: '10:35', u: 'geplant', sub: 'Boutique Lindenhof · 14 Packst.', pct: 65, tone: 'ok' },
            { k: 'Stopp 3 · Seeblick', v: '11:40', u: 'geplant', sub: 'Hotel Seeblick · 1 Palette', pct: 35, tone: 'ok' },
            { k: 'Rückkehr Lager', v: '12:55', u: 'geplant', sub: 'inkl. 8 Retouren-Kartons', pct: 15, tone: 'ok' }
          ]
        },
        cargo: [
          { title: 'Pakete Concept Store Kranich', sub: 'Stopp 1 · Talheim · AU-2026-305', qty: '12', wt: '148 kg', img: T + 'paket-einzeln-frei.webp' },
          { title: 'Parka Nordwind · Nachlieferung', sub: 'Stopp 2 · Boutique Lindenhof', qty: '8', wt: '36 kg', img: T + 'parka-nordwind-frei.webp' },
          { title: 'Chelsea Boot · Kartons', sub: 'Stopp 2 · Boutique Lindenhof', qty: '6', wt: '54 kg', img: T + 'chelsea-boot-frei.webp' },
          { title: 'Palette Hotel Seeblick', sub: 'Stopp 3 · wird verladen', qty: '1', wt: '374 kg', img: T + 'paket-palette-frei.webp' }
        ]
      },
      {
        id: 'ps-l-102', plate: 'PS-L 102', type: 'Transporter 2,8 t', shortStatus: 'Prüfung in 4 Tagen', statusText: 'Wartung fällig', statusTone: 'warn',
        km: '63.840 km', img: A + 'van-transporter-frei.webp', thumb: T + 'van-transporter-frei.webp',
        loadPct: 46, volUsed: '4,1', volMax: '8,8 m³', weightKg: 340, segs: 5,
        tourId: 'TO-2026-0413', tourDate: 'Mo 28.12.', stopsCount: 2, routeShort: 'Westend → Zentrum · 31 km',
        tourCost: '64,80 €', tourRev: '89,00 €', tourMargin: '27 %', tourDb: '24,20 €', tourStarted: false,
        nextStop: 'Modehaus Westend', eta: '10:15', rem: '22 min',
        gpsPath: 'M 42 126 C 96 122, 134 94, 178 72 C 216 54, 248 42, 276 34',
        gpsNodes: [
          { x: 42, y: 126, lbl: 'Lager', cur: true },
          { x: 178, y: 72, lbl: 'Westend' },
          { x: 276, y: 34, lbl: 'Zentrum' }
        ],
        driver: { name: 'Mirko S.', role: 'Fahrer · PS-L 102 · bis 15:30', phone: '+49 170 412 8802', img: P + 'ma06.webp' },
        metrics: {
          verschleiss: [
            { k: 'Reifenprofil', v: '52 %', u: '4,1 mm', sub: 'Wechsel im Frühjahr', pct: 52, tone: 'warn' },
            { k: 'Bremsbeläge', v: '41 %', u: '', sub: 'vorne 4,4 mm · bald prüfen', pct: 41, tone: 'warn' },
            { k: 'Nächster Service', v: '950', u: 'km', sub: 'Termin Werkstatt reserviert', pct: 24, tone: 'bad' },
            { k: 'TÜV / Prüfung', v: '01/2027', u: '', sub: 'Prüfung in 4 Tagen fällig!', pct: 12, tone: 'bad' },
            { k: 'Kraftstoff', v: '44 %', u: 'Diesel', sub: '7,9 l/100 km · 310 km', pct: 44, tone: 'warn' },
            { k: 'Kosten je km', v: '0,91', u: '€/km', sub: 'Leicht über Ziel 0,90 €', pct: 62, tone: 'warn' },
            { k: 'Auslastung', v: '46 %', u: 'Laderaum', sub: '14 Packstücke · Reserve frei', pct: 46, tone: 'ok' },
            { k: 'Marge je Tour', v: '27 %', u: 'DB 24,20 €', sub: 'Erlös 89 € · Kosten 64,80 €', pct: 68, tone: 'ok' }
          ],
          wartung: [
            { k: 'TÜV-Termin', v: '31.12.26', u: '08:00', sub: 'DEKRA Prüfstelle Süd gebucht', pct: 15, tone: 'bad' },
            { k: 'Bremsen-Check', v: 'Geplant', u: '', sub: 'Beläge vorne mitbestellen', pct: 40, tone: 'warn' },
            { k: 'Starterbatterie', v: '81 %', u: '12,5 V', sub: 'Stabil', pct: 81, tone: 'ok' },
            { k: 'Ladungssicherung', v: 'OK', u: 'Geprüft', sub: '6 Zurrgurte vollständig', pct: 100, tone: 'ok' }
          ],
          kosten: [
            { k: 'Kraftstoff/Monat', v: '538 €', u: '', sub: '1.620 km im Dezember', pct: 70, tone: 'ok' },
            { k: 'Wartungsrücklage', v: '260 €', u: '/Monat', sub: 'Bremsen + TÜV eingeplant', pct: 55, tone: 'warn' },
            { k: 'Leasing & Vers.', v: '590 €', u: '/Monat', sub: 'Vollkasko aktiv', pct: 80, tone: 'ok' },
            { k: 'Ersparnis vs. Kurier', v: '+890 €', u: '/Monat', sub: 'Eigener Lieferwagen aktiv', pct: 84, tone: 'ok' }
          ],
          touren: [
            { k: 'Stopp 1 · Westend', v: '10:15', u: 'ETA', sub: 'Modehaus Westend · 9 Kartons', pct: 85, tone: 'ok' },
            { k: 'Stopp 2 · Zentrum', v: '11:05', u: 'geplant', sub: 'Kaufhaus Zentrum · 5 Kartons', pct: 45, tone: 'ok' },
            { k: 'Werkstatt-Check', v: '13:30', u: 'vorgemerkt', sub: 'Vorab-Durchsicht TÜV', pct: 20, tone: 'warn' },
            { k: 'Rückkehr Lager', v: '14:45', u: 'geplant', sub: 'Abstellung Rampe 2', pct: 10, tone: 'ok' }
          ]
        },
        cargo: [
          { title: 'Bikerjacke Asphalt · B2B', sub: 'Stopp 1 · Modehaus Westend', qty: '9', wt: '112 kg', img: T + 'bikerjacke-asphalt-frei.webp' },
          { title: 'Daunenjacke Glut · Kartons', sub: 'Stopp 2 · Kaufhaus Zentrum', qty: '5', wt: '84 kg', img: T + 'daunenjacke-glut-frei.webp' },
          { title: 'Mischpakete Filiale', sub: 'Stopp 2 · Kaufhaus Zentrum', qty: '4', wt: '144 kg', img: T + 'paket-einzeln-frei.webp' }
        ]
      },
      {
        id: 'ebike-1', plate: 'E-Lastenrad 1', type: 'Stadt · Akku-Cargo', shortStatus: 'bereit', statusText: 'emissionsfrei · bereit', statusTone: 'ok',
        km: '7.410 km', img: A + 'ebike-cargo-frei.webp', thumb: T + 'ebike-cargo-frei.webp',
        loadPct: 91, volUsed: '1,1', volMax: '1,2 m³', weightKg: 94, segs: 9,
        tourId: 'TO-2026-0414', tourDate: 'Mo 28.12.', stopsCount: 4, routeShort: 'Altstadt-Ring · 14 km',
        tourCost: '16,20 €', tourRev: '45,10 €', tourMargin: '44 %', tourDb: '28,90 €', tourStarted: false,
        nextStop: 'Showroom Marktplatz', eta: '09:20', rem: '7 min',
        gpsPath: 'M 60 120 C 90 70, 150 56, 198 68 C 236 78, 258 50, 278 36',
        gpsNodes: [
          { x: 60, y: 120, lbl: 'Hub', cur: true },
          { x: 148, y: 60, lbl: 'Marktplatz' },
          { x: 224, y: 70, lbl: 'Neustadt' },
          { x: 278, y: 36, lbl: 'Passage' }
        ],
        driver: { name: 'Tarek N.', role: 'City-Kurier · E-Lastenrad 1', phone: '+49 170 412 8803', img: P + 'ma07.webp' },
        metrics: {
          verschleiss: [
            { k: 'Reifenprofil', v: '89 %', u: 'Pannenschutz', sub: 'Schwalbe Pick-Up Cargo', pct: 89, tone: 'ok' },
            { k: 'Bremsbeläge', v: '76 %', u: 'Hydraulik', sub: 'Magura Cargo 4-Kolben', pct: 76, tone: 'ok' },
            { k: 'Nächster Service', v: '1.800', u: 'km', sub: 'Riemen & Lagerprüfung', pct: 82, tone: 'ok' },
            { k: 'UVV / Prüfung', v: '09/2027', u: '', sub: 'Jährliche UVV bestanden', pct: 90, tone: 'ok' },
            { k: 'Akku-Stand', v: '82 %', u: 'Dual-Akku', sub: 'Restreichweite 48 km', pct: 82, tone: 'ok' },
            { k: 'Kosten je km', v: '0,24', u: '€/km', sub: 'Strom + Verschleiß', pct: 96, tone: 'ok' },
            { k: 'Auslastung', v: '91 %', u: 'Box', sub: '11 Pakete · 94 kg', pct: 91, tone: 'ok' },
            { k: 'Marge je Tour', v: '44 %', u: 'DB 28,90 €', sub: 'Innenstadt ohne Parkgebühr', pct: 92, tone: 'ok' }
          ],
          wartung: [
            { k: 'Akku-Gesundheit', v: '96 %', u: 'SoH', sub: '142 Ladezyklen', pct: 96, tone: 'ok' },
            { k: 'Riemenantrieb', v: 'OK', u: '', sub: 'Spannung geprüft 12.12.', pct: 94, tone: 'ok' },
            { k: 'Beleuchtung', v: 'OK', u: 'LED', sub: 'Tagfahr- & Bremslicht', pct: 100, tone: 'ok' },
            { k: 'Box-Schloss', v: 'OK', u: 'NFC', sub: 'Elektronisch verriegelt', pct: 100, tone: 'ok' }
          ],
          kosten: [
            { k: 'Strom/Monat', v: '18 €', u: '', sub: 'Laden über Lager-PV', pct: 98, tone: 'ok' },
            { k: 'Wartungsrücklage', v: '45 €', u: '/Monat', sub: 'Reifen & Bremsen', pct: 90, tone: 'ok' },
            { k: 'Leasing & Vers.', v: '165 €', u: '/Monat', sub: 'JobRad / Gewerbe-Leasing', pct: 92, tone: 'ok' },
            { k: 'CO₂ gespart', v: '112 kg', u: '/Monat', sub: 'vs. Diesel-Kurier', pct: 100, tone: 'ok' }
          ],
          touren: [
            { k: 'Stopp 1 · Marktplatz', v: '09:20', u: 'ETA', sub: 'Showroom Marktplatz · 4 Pakete', pct: 100, tone: 'ok' },
            { k: 'Stopp 2 · Neustadt', v: '09:50', u: 'geplant', sub: 'Boutique Nord · 3 Pakete', pct: 70, tone: 'ok' },
            { k: 'Stopp 3 · Passage', v: '10:25', u: 'geplant', sub: 'Atelier Glanz · 4 Pakete', pct: 40, tone: 'ok' },
            { k: 'Rückkehr Hub', v: '11:00', u: 'geplant', sub: 'Zwischenladung 30 min', pct: 20, tone: 'ok' }
          ]
        },
        cargo: [
          { title: 'Loafer Bordeaux · Express', sub: 'Stopp 1 · Showroom Marktplatz', qty: '4', wt: '26 kg', img: T + 'loafer-bordeaux.webp' },
          { title: 'Regenjacke Senf · Muster', sub: 'Stopp 2 · Boutique Nord', qty: '3', wt: '18 kg', img: T + 'regenjacke-senf.webp' },
          { title: 'City-Pakete Altstadt', sub: 'Stopp 3 · Atelier Glanz', qty: '4', wt: '50 kg', img: T + 'paket-einzeln-frei.webp' }
        ]
      },
      {
        id: 'ps-l-103', plate: 'PS-L 103', type: 'Reserve-Sprinter 3,5 t', shortStatus: 'Reserve · Standby', statusText: 'Standby · vollgetankt', statusTone: 'ok',
        km: '29.150 km', img: A + 'van-sprinter-frei.webp', thumb: T + 'van-sprinter-frei.webp',
        loadPct: 0, volUsed: '0,0', volMax: '11,5 m³', weightKg: 0, segs: 0,
        tourId: 'STANDBY', tourDate: 'Abrufbereit', stopsCount: 0, routeShort: 'Rampe 3 · Einsatzbereit in 10 min',
        tourCost: '0,00 €', tourRev: '0,00 €', tourMargin: '—', tourDb: 'Standby', tourStarted: false,
        nextStop: 'Lager Rampe 3 (Bereitschaft)', eta: 'Sofort', rem: '0 min',
        gpsPath: 'M 160 82 L 160 82',
        gpsNodes: [{ x: 160, y: 82, lbl: 'Lager · Rampe 3', cur: true }],
        driver: { name: 'Lena K.', role: 'Disposition · Springereinsatz', phone: '+49 170 412 8804', img: P + 'ma08.webp' },
        metrics: {
          verschleiss: [
            { k: 'Reifenprofil', v: '94 %', u: '7,4 mm', sub: 'Winterreifen montiert', pct: 94, tone: 'ok' },
            { k: 'Bremsbeläge', v: '92 %', u: '', sub: 'Neuwertig', pct: 92, tone: 'ok' },
            { k: 'Nächster Service', v: '9.400', u: 'km', sub: 'Kein Handlungsbedarf', pct: 94, tone: 'ok' },
            { k: 'TÜV / Prüfung', v: '11/2027', u: '', sub: '330 Tage Restlaufzeit', pct: 95, tone: 'ok' },
            { k: 'Kraftstoff', v: '95 %', u: 'Diesel', sub: 'Vollgetankt · 780 km', pct: 95, tone: 'ok' },
            { k: 'Kosten je km', v: '0,79', u: '€/km', sub: 'Bester Wert der Flotte', pct: 92, tone: 'ok' },
            { k: 'Auslastung', v: '0 %', u: 'Frei', sub: 'Übernimmt bei PS-L 102 TÜV', pct: 10, tone: 'ok' },
            { k: 'Verfügbarkeit', v: '100 %', u: 'Sofort', sub: 'Schlüssel an Rampe 3', pct: 100, tone: 'ok' }
          ],
          wartung: [
            { k: 'Letzte Inspektion', v: '02.11.26', u: '', sub: '28.900 km · Bestzustand', pct: 100, tone: 'ok' },
            { k: 'Starterbatterie', v: '98 %', u: '12,8 V', sub: 'Erhaltungsladung aktiv', pct: 98, tone: 'ok' },
            { k: 'AdBlue-Tank', v: '90 %', u: '20 l', sub: 'Voll', pct: 90, tone: 'ok' },
            { k: 'Ladungssicherung', v: 'OK', u: 'Komplett', sub: '10 Zurrgurte + Hubwagen', pct: 100, tone: 'ok' }
          ],
          kosten: [
            { k: 'Kraftstoff/Monat', v: '120 €', u: '', sub: 'Nur Spitzenlast-Touren', pct: 95, tone: 'ok' },
            { k: 'Wartungsrücklage', v: '140 €', u: '/Monat', sub: 'Niedrige Laufleistung', pct: 90, tone: 'ok' },
            { k: 'Leasing & Vers.', v: '620 €', u: '/Monat', sub: 'Reserve-Absicherung', pct: 80, tone: 'ok' },
            { k: 'Ausfallschutz', v: '100 %', u: 'aktiv', sub: 'Ersetzt PS-L 102 am 31.12.', pct: 100, tone: 'ok' }
          ],
          touren: [
            { k: 'Geplanter Einsatz', v: '31.12.', u: '07:30', sub: 'Übernimmt Tour PS-L 102 (TÜV)', pct: 100, tone: 'ok' },
            { k: 'Status heute', v: 'Frei', u: 'Rampe 3', sub: 'Sofort beladbar', pct: 100, tone: 'ok' }
          ]
        },
        cargo: [
          { title: 'Laderaum frei · 11,5 m³ verfügbar', sub: 'Bereit für Zusatz- oder Ersatztour', qty: '0', wt: '0 kg', img: T + 'paket-palette-frei.webp' }
        ]
      }
    ],

    PRODUCTS: [
      { id: 'p1', sku: 'PK-NW-01', name: 'Parka Nordwind', cat: 'Jacken', zone: 'A-01', stock: 34, min: 20, reserved: 8, ek: 64.00, gk: 18.50, vk: 189.00, supplier: 'Nordtextil GmbH', img: A + 'parka-nordwind-frei.webp', thumb: T + 'parka-nordwind-frei.webp',
        moves: ['27.12. -8 Stk · Tour PS-L 101 (Lindenhof)', '24.12. +40 Stk · Wareneingang Nordtextil', '22.12. -6 Stk · Online-Shop'] },
      { id: 'p2', sku: 'BK-AS-02', name: 'Bikerjacke Asphalt', cat: 'Jacken', zone: 'A-02', stock: 11, min: 15, reserved: 9, ek: 78.00, gk: 21.00, vk: 229.00, supplier: 'Lederwerk Süd', img: A + 'bikerjacke-asphalt-frei.webp', thumb: T + 'bikerjacke-asphalt-frei.webp',
        moves: ['27.12. -9 Stk · Tour PS-L 102 (Westend)', '21.12. -4 Stk · Filiale Zentrum', '18.12. +25 Stk · Wareneingang Lederwerk'] },
      { id: 'p3', sku: 'DJ-GL-03', name: 'Daunenjacke Glut', cat: 'Jacken', zone: 'A-03', stock: 28, min: 18, reserved: 5, ek: 72.00, gk: 19.00, vk: 209.00, supplier: 'Nordtextil GmbH', img: A + 'daunenjacke-glut-frei.webp', thumb: T + 'daunenjacke-glut-frei.webp',
        moves: ['27.12. -5 Stk · Tour PS-L 102 (Kaufhaus)', '23.12. -7 Stk · Online-Shop', '19.12. +30 Stk · Wareneingang'] },
      { id: 'p4', sku: 'RJ-SF-04', name: 'Regenjacke Senf', cat: 'Jacken', zone: 'A-04', stock: 42, min: 20, reserved: 3, ek: 41.00, gk: 14.00, vk: 129.00, supplier: 'Küste Outdoor AG', img: A + 'regenjacke-senf.webp', thumb: T + 'regenjacke-senf.webp',
        moves: ['27.12. -3 Stk · E-Lastenrad 1 (Boutique Nord)', '25.12. -5 Stk · Instagram Shop'] },
      { id: 'p5', sku: 'CH-SD-05', name: 'Chino Sand', cat: 'Hosen', zone: 'B-01', stock: 58, min: 25, reserved: 6, ek: 26.50, gk: 10.50, vk: 89.00, supplier: 'Weberei Rhein', img: A + 'chino-sand.webp', thumb: T + 'chino-sand.webp',
        moves: ['26.12. -6 Stk · Filiale Zentrum', '20.12. +50 Stk · Wareneingang Weberei Rhein'] },
      { id: 'p6', sku: 'JN-KL-06', name: 'Jeans Klassik', cat: 'Hosen', zone: 'B-02', stock: 49, min: 25, reserved: 4, ek: 29.00, gk: 11.00, vk: 98.00, supplier: 'Weberei Rhein', img: A + 'jeans-klassik-frei.webp', thumb: T + 'jeans-klassik-frei.webp',
        moves: ['26.12. -4 Stk · Online-Shop', '22.12. -8 Stk · Concept Store Kranich'] },
      { id: 'p7', sku: 'CB-BR-07', name: 'Chelsea Boot', cat: 'Schuhe', zone: 'C-01', stock: 9, min: 14, reserved: 6, ek: 58.00, gk: 17.50, vk: 179.00, supplier: 'Schuhmanufaktur Main', img: A + 'chelsea-boot-frei.webp', thumb: T + 'chelsea-boot-frei.webp',
        moves: ['27.12. -6 Stk · Tour PS-L 101 (Lindenhof)', '24.12. -3 Stk · Filiale Zentrum', 'Nachbestellung empfohlen!'] },
      { id: 'p8', sku: 'LF-BX-08', name: 'Loafer Bordeaux', cat: 'Schuhe', zone: 'C-02', stock: 23, min: 12, reserved: 4, ek: 52.00, gk: 16.00, vk: 159.00, supplier: 'Schuhmanufaktur Main', img: A + 'loafer-bordeaux.webp', thumb: T + 'loafer-bordeaux.webp',
        moves: ['27.12. -4 Stk · E-Lastenrad 1 (Marktplatz)', '21.12. +20 Stk · Wareneingang'] }
    ],

    MACHINES: [
      { id: 'm1', name: 'Stickmaschine 1 (6-Kopf)', area: 'Veredelung · Halle A', status: 'Läuft', tone: 'ok', wearPct: 81, hours: '1.420 h', nextMaint: 'in 180 h (14.01.)', currentJob: 'FA-882 · 45× Parka Nordwind (Hotel Seeblick Logo)', operator: 'Nadine R.', img: A + 'production-machine-frei.webp', thumb: T + 'production-machine-frei.webp', outputToday: '38 / 45 Stk', efficiency: '94 %' },
      { id: 'm2', name: 'Stickmaschine 2 (4-Kopf)', area: 'Veredelung · Halle A', status: 'Wartung bald', tone: 'warn', wearPct: 38, hours: '2.190 h', nextMaint: 'in 18 h · Nadelsatz + Ölung', currentJob: 'FA-885 · 20× Regenjacke Senf (Boutique Nord)', operator: 'Dennis W.', img: A + 'stickmaschine-2-frei.webp', thumb: T + 'stickmaschine-2-frei.webp', outputToday: '14 / 20 Stk', efficiency: '86 %' },
      { id: 'm3', name: 'Pack- & Veredelungstisch 1', area: 'Endkontrolle · Versand', status: 'Läuft', tone: 'ok', wearPct: 92, hours: '980 h', nextMaint: 'in 420 h (02/2027)', currentJob: 'Kommissionierung Tour PS-L 101 & PS-L 102', operator: 'Svenja M.', img: A + 'packtisch-frei.webp', thumb: T + 'packtisch-frei.webp', outputToday: '64 Pakete', efficiency: '98 %' }
    ],

    STAFF: [
      { id: 's1', name: 'Kemal A.', role: 'Fahrer PS-L 101', dept: 'Fuhrpark', status: 'Unterwegs', tone: 'blue', cost: 3420, shifts: ['F','F','F','F','F','0'], img: P + 'ma05.webp' },
      { id: 's2', name: 'Mirko S.', role: 'Fahrer PS-L 102', dept: 'Fuhrpark', status: 'Aktiv', tone: 'ok', cost: 3280, shifts: ['F','F','F','F','S','0'], img: P + 'ma06.webp' },
      { id: 's3', name: 'Tarek N.', role: 'City-Kurier E-Bike', dept: 'Fuhrpark', status: 'Unterwegs', tone: 'blue', cost: 2790, shifts: ['F','F','0','F','F','F'], img: P + 'ma07.webp' },
      { id: 's4', name: 'Lena K.', role: 'Disposition & Einkauf', dept: 'Logistik', status: 'Aktiv', tone: 'ok', cost: 3950, shifts: ['F','F','F','F','F','0'], img: P + 'ma08.webp' },
      { id: 's5', name: 'Nadine R.', role: 'Leitung Stickerei', dept: 'Produktion', status: 'Aktiv', tone: 'ok', cost: 3680, shifts: ['F','F','F','F','F','0'], img: P + 'ma02.webp' },
      { id: 's6', name: 'Dennis W.', role: 'Maschinenführer', dept: 'Produktion', status: 'Aktiv', tone: 'ok', cost: 3150, shifts: ['S','S','S','S','S','0'], img: P + 'ma03.webp' },
      { id: 's7', name: 'Svenja M.', role: 'Lager & Endkontrolle', dept: 'Lager', status: 'Aktiv', tone: 'ok', cost: 3040, shifts: ['F','F','F','F','0','F'], img: P + 'ma04.webp' },
      { id: 's8', name: 'Hannah B.', role: 'Retail & Social Media', dept: 'Verkauf', status: 'Aktiv', tone: 'ok', cost: 3520, shifts: ['F','F','F','S','S','0'], img: P + 'ma09.webp' },
      { id: 's9', name: 'Jonas P.', role: 'Buchhaltung & Controlling', dept: 'Finanzen', status: 'Urlaub', tone: 'warn', cost: 4180, shifts: ['U','U','U','U','U','0'], img: P + 'ma10.webp' },
      { id: 's10', name: 'Maja T.', role: 'Kundenservice & Retouren', dept: 'Service', status: 'Krank', tone: 'bad', cost: 2980, shifts: ['K','K','0','F','F','0'], img: P + 'ma11.webp' }
    ],

    LEAVE_REQUESTS: [
      { id: 'lr1', staff: 'Dennis W.', img: P + 'ma03.webp', type: 'Urlaubsantrag', dates: '05.01. – 08.01.2027 (4 Tage)', status: 'Offen' },
      { id: 'lr2', staff: 'Svenja M.', img: P + 'ma04.webp', type: 'Schichttausch', dates: 'Sa 02.01. → Fr 01.01.', status: 'Offen' }
    ],

    SUPPLIERS: [
      { id: 'sup1', name: 'Nordtextil GmbH', city: 'Hamburg', onTime: '96 %', leadDays: '6 Tage', openPos: 1, volume: '48.200 €', tone: 'ok', articles: 'Parka Nordwind, Daunenjacke Glut', nextDelivery: '30.12. · 40 Stk' },
      { id: 'sup2', name: 'Lederwerk Süd', city: 'Stuttgart', onTime: '88 %', leadDays: '9 Tage', openPos: 2, volume: '31.900 €', tone: 'warn', articles: 'Bikerjacke Asphalt', nextDelivery: '03.01. · 25 Stk (Nachbestellung fällig)' },
      { id: 'sup3', name: 'Weberei Rhein', city: 'Düsseldorf', onTime: '98 %', leadDays: '5 Tage', openPos: 0, volume: '27.400 €', tone: 'ok', articles: 'Chino Sand, Jeans Klassik', nextDelivery: 'Kein offener Bedarf' },
      { id: 'sup4', name: 'Schuhmanufaktur Main', city: 'Frankfurt', onTime: '93 %', leadDays: '7 Tage', openPos: 1, volume: '36.800 €', tone: 'ok', articles: 'Chelsea Boot, Loafer Bordeaux', nextDelivery: '02.01. · 30 Paar' }
    ],

    INVOICES: [
      { id: 'ER-2026-811', dir: 'Eingang', format: 'XRechnung', party: 'Nordtextil GmbH', date: '26.12.2026', due: '09.01.2027', net: 4280.00, gross: 5093.20, status: 'Prüfung offen', tone: 'warn', ref: 'PO-2026-144 · 40× Parka Nordwind' },
      { id: 'ER-2026-812', dir: 'Eingang', format: 'ZUGFeRD', party: 'DEKRA Prüfstelle Süd', date: '27.12.2026', due: '10.01.2027', net: 185.00, gross: 220.15, status: 'Prüfung offen', tone: 'warn', ref: 'TÜV-Voranmeldung PS-L 102' },
      { id: 'AR-2026-409', dir: 'Ausgang', format: 'ZUGFeRD', party: 'Concept Store Kranich', date: '27.12.2026', due: '10.01.2027', net: 6420.00, gross: 7639.80, status: 'Versandbereit', tone: 'blue', ref: 'AU-2026-305 · Tour PS-L 101' },
      { id: 'AR-2026-408', dir: 'Ausgang', format: 'PDF + XML', party: 'Hotel Seeblick GmbH', date: '24.12.2026', due: '07.01.2027', net: 8490.00, gross: 10103.10, status: 'Offen', tone: 'ok', ref: 'AU-2026-302 · 45× Parka bestickt' },
      { id: 'AR-2026-405', dir: 'Ausgang', format: 'XRechnung', party: 'Boutique Lindenhof', date: '19.12.2026', due: '02.01.2027', net: 3180.00, gross: 3784.20, status: 'Bezahlt', tone: 'ok', ref: 'AU-2026-298 · Geliefert PS-L 101' }
    ],

    RETAIL_CHANNELS: [
      { id: 'rc1', name: 'Flagship-Filiale Zentrum (Retail)', rev: 42800, orders: 294, basket: 145.58, margin: '56 %', trend: '+12,4 %', tone: 'ok' },
      { id: 'rc2', name: 'Eigener Online-Shop (projektex.de)', rev: 61400, orders: 412, basket: 149.03, margin: '52 %', trend: '+18,1 %', tone: 'ok' },
      { id: 'rc3', name: 'B2B-Großhandel (eigene Lieferwagen)', rev: 84900, orders: 38, basket: 2234.21, margin: '44 %', trend: '+9,2 %', tone: 'ok' },
      { id: 'rc4', name: 'Instagram & Social Commerce', rev: 19650, orders: 148, basket: 132.77, margin: '54 %', trend: '+27,6 %', tone: 'ok' }
    ],

    SOCIAL_POSTS: [
      { id: 'sp1', title: 'Unboxing: Winter-Drop Nordwind', channel: 'Instagram Reel', date: '26.12.', reach: '42.800', clicks: 1280, rev: '4.920 €', conv: '3,8 %', status: 'Live', img: A + 'social-unboxing.webp', product: 'Parka Nordwind' },
      { id: 'sp2', title: 'Hinter den Kulissen: Eigene Packstraße', channel: 'Instagram Story + Reel', date: '24.12.', reach: '31.400', clicks: 890, rev: '2.840 €', conv: '3,1 %', status: 'Live', img: A + 'social-packen.webp', product: 'Versand & Qualität' },
      { id: 'sp3', title: 'Winter-Outfit Komplett-Look', channel: 'Instagram Carousel', date: '22.12.', reach: '28.900', clicks: 940, rev: '3.690 €', conv: '4,0 %', status: 'Live', img: A + 'social-outfit.webp', product: 'Bikerjacke + Chino Sand' },
      { id: 'sp4', title: 'Streetstyle City-Tour mit E-Lastenrad', channel: 'Instagram Reel', date: '20.12.', reach: '38.200', clicks: 1120, rev: '4.110 €', conv: '3,6 %', status: 'Live', img: A + 'social-streetstyle.webp', product: 'Daunenjacke Glut' },
      { id: 'sp5', title: 'Chelsea Boot & Loafer Detail-Shot', channel: 'Instagram Feed', date: '18.12.', reach: '19.600', clicks: 610, rev: '2.480 €', conv: '3,4 %', status: 'Live', img: A + 'social-schuhe.webp', product: 'Chelsea Boot' },
      { id: 'sp6', title: 'Neujahrs-Kampagne: Accessoires', channel: 'Geplant · 30.12.', reach: 'Entwurf', clicks: 0, rev: '—', conv: '—', status: 'Geplant', img: A + 'social-schmuck.webp', product: 'Frühjahr-Vorschau' }
    ],

    CRM_LEADS: [
      { id: 'c1', firm: 'Concept Store Kranich', contact: 'Maren Vogt', img: P + 'ma12.webp', stage: 'Gewonnen', prob: 100, val: 7640, next: 'Lieferung läuft (PS-L 101)', tone: 'ok' },
      { id: 'c2', firm: 'Hotel Seeblick GmbH', contact: 'Dr. Lukas Weber', img: P + 'ma13.webp', stage: 'In Produktion', prob: 100, val: 10103, next: 'Palette geht auf Stopp 3', tone: 'blue' },
      { id: 'c3', firm: 'Modehaus Alsterblick', contact: 'Sina Bergmann', img: P + 'ma14.webp', stage: 'Angebot gesendet', prob: 75, val: 14800, next: 'Nachfassen am 29.12.', tone: 'warn' },
      { id: 'c4', firm: 'Sporthaus Bergwelt', contact: 'Tobias Kraft', img: P + 'ma15.webp', stage: 'Qualifiziert', prob: 45, val: 9200, next: 'Musterpaket per PS-L 102', tone: 'mute' }
    ],

    ORDERS: [
      { id: 'AU-2026-305', cust: 'Concept Store Kranich', item: 'Parka Nordwind & Jeans Klassik', qty: 32, total: 7639.80, van: 'PS-L 101', status: 'Auf Tour (Stopp 1)', tone: 'blue', img: T + 'parka-nordwind-frei.webp' },
      { id: 'AU-2026-306', cust: 'Boutique Lindenhof', item: 'Parka Nordwind + Chelsea Boot', qty: 14, total: 3480.00, van: 'PS-L 101', status: 'Auf Tour (Stopp 2)', tone: 'blue', img: T + 'chelsea-boot-frei.webp' },
      { id: 'AU-2026-307', cust: 'Modehaus Westend', item: 'Bikerjacke Asphalt', qty: 9, total: 2061.00, van: 'PS-L 102', status: 'Wird beladen', tone: 'warn', img: T + 'bikerjacke-asphalt-frei.webp' },
      { id: 'AU-2026-308', cust: 'Showroom Marktplatz', item: 'Loafer Bordeaux · Express', qty: 4, total: 636.00, van: 'E-Lastenrad 1', status: 'Zustellung heute', tone: 'ok', img: T + 'loafer-bordeaux.webp' }
    ],

    TICKETS: [
      { id: 'TK-904', cust: 'Boutique Lindenhof', contact: 'Katja Meier', img: P + 'ma16.webp', prod: 'Parka Nordwind (Gr. M)', prodImg: A + 'parka-nordwind-frei.webp', reason: 'Reißverschluss klemmt (1 Stk)', status: 'Offen', tone: 'bad', replacement: false, van: 'Ersatz über PS-L 101' },
      { id: 'TK-903', cust: 'Online-Kundin #4821', contact: 'Julia H.', img: P + 'ma17.webp', prod: 'Chelsea Boot (Gr. 40)', prodImg: A + 'chelsea-boot-frei.webp', reason: 'Größentausch 40 → 41', status: 'In Prüfung', tone: 'warn', replacement: false, van: 'E-Lastenrad 1 Abholung' },
      { id: 'TK-901', cust: 'Modehaus Westend', contact: 'Ralf S.', img: P + 'ma18.webp', prod: 'Chino Sand (Gr. 32)', prodImg: A + 'chino-sand.webp', reason: 'Fehlmenge 2 Stk nachgeliefert', status: 'Erledigt', tone: 'ok', replacement: true, van: 'Geliefert per PS-L 102' }
    ],

    PROJECTS: [
      { id: 'pr1', col: 'In Arbeit', title: 'TÜV-Abnahme PS-L 102 vorbereiten', owner: 'Mirko S.', img: P + 'ma06.webp', due: '31.12.', tag: 'Fuhrpark', tone: 'warn' },
      { id: 'pr2', col: 'In Arbeit', title: 'Hotel Seeblick Stick-Logo (45× Parka)', owner: 'Nadine R.', img: P + 'ma02.webp', due: '28.12.', tag: 'Produktion', tone: 'blue' },
      { id: 'pr3', col: 'Geplant', title: 'Neujahrs-Kampagne Instagram Reel', owner: 'Hannah B.', img: P + 'ma09.webp', due: '30.12.', tag: 'Social', tone: 'ok' },
      { id: 'pr4', col: 'Geplant', title: 'Nachbestellung Chelsea Boot & Bikerjacke', owner: 'Lena K.', img: P + 'ma08.webp', due: '29.12.', tag: 'Einkauf', tone: 'warn' },
      { id: 'pr5', col: 'Erledigt', title: 'Umstellung auf 100 % eigene Lieferwagen', owner: 'Geschäftsführung', img: P + 'ma01.webp', due: '26.12.', tag: 'Logistik', tone: 'ok' },
      { id: 'pr6', col: 'Erledigt', title: 'XRechnung-Export für DATEV geprüft', owner: 'Jonas P.', img: P + 'ma10.webp', due: '23.12.', tag: 'Finanzen', tone: 'ok' }
    ],

    AUTOMATIONS: [
      { id: 'a1', name: 'Mindestbestand → Einkaufsvorschlag', desc: 'Fällt ein Artikel unter den Mindestbestand, legt das Programm sofort einen Bestellvorschlag beim Hauptlieferanten an.', runs: '14× diese Woche', on: true },
      { id: 'a2', name: 'Auftrag bezahlt → Eigene Lieferwagen-Tour', desc: 'Ordnet bestätigte Aufträge nach Postleitzahl automatisch PS-L 101, PS-L 102 oder E-Lastenrad 1 zu.', runs: '38× diese Woche', on: true },
      { id: 'a3', name: 'Zustellnachweis → ZUGFeRD-Rechnung', desc: 'Sobald der Fahrer die Übergabe im Portal bestätigt, erzeugt das Programm die E-Rechnung und verbucht den offenen Posten.', runs: '31× diese Woche', on: true },
      { id: 'a4', name: 'TÜV- & Verschleiß-Frühwarnung', desc: 'Meldet fällige Prüfungen (< 14 Tage) oder Bremsbeläge < 45 % automatisch in der Übersicht und im Projektboard.', runs: '2× aktiv', on: true },
      { id: 'a5', name: 'Instagram-Link → Umsatz-Zuordnung', desc: 'Ordnet Käufe über Kampagnen-Links direkt dem jeweiligen Social-Media-Beitrag zu.', runs: '148× diesen Monat', on: true }
    ]
  };
})();
