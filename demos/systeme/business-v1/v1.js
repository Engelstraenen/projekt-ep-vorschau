(function () {
  'use strict';
  var P = window.PEX, V = window.PEXV, f = P.fmt;
  var MODS = [
    { id: 'uebersicht', sep: 'Übersicht', label: 'Übersicht', short: 'Übersicht', icon: 'grid', sub: 'Kennzahlen aus allen Räumen der Paketstadt, live berechnet.' },
    { id: 'automationen', label: 'Automationen', short: 'Automat.', icon: 'spark', sub: 'Welche Regel was ausgelöst hat. So arbeiten die Räume zusammen, ohne dass jemand abtippt.' },
    { id: 'finanzen', sep: 'Verwaltung', label: 'Finanz-Cockpit', short: 'Finanzen', icon: 'euro', sub: 'Liquidität, offene Posten, GuV-Lite und DATEV-Export. Die Zahlen kommen aus Aufträgen, Personal und Eingangsrechnungen.' },
    { id: 'erechnung', label: 'E-Rechnung', short: 'E-Rechn.', icon: 'inbox', sub: 'Eingang prüfen und freigeben, Ausgang aus dem Auftrag erzeugen. Demo-Ablauf, keine Steuerberatung.' },
    { id: 'kalkulation', label: 'Kalkulation & Deckungsbeitrag', short: 'Kalkul.', icon: 'spark', sub: 'Vor- und Nachkalkulation je Auftrag, Deckungsbeitrag, Preis- und Margenauswertung.' },
    { id: 'crm', sep: 'Vertrieb', label: 'CRM & Angebote', short: 'CRM', icon: 'handshake', sub: 'Kunden, Angebote, Pipeline mit Wahrscheinlichkeit und Wiedervorlagen. Ein angenommenes Angebot wird sofort zum Auftrag.' },
    { id: 'auftraege', label: 'Aufträge', short: 'Aufträge', icon: 'file', sub: 'Aufträge reservieren Lagerbestand. Bei Lieferung entsteht die Rechnung.' },
    { id: 'portal', label: 'Kundenportal', short: 'Portal', icon: 'link', sub: 'So sieht ein Großkunde sein Konto: Angebote, Lieferstatus, Zustellnachweis, Rechnungen und E-Rechnung.' },
    { id: 'einkauf', sep: 'Einkauf & Logistik', label: 'Einkauf & Lieferanten', short: 'Einkauf', icon: 'truck', sub: 'Bestellvorschläge aus dem Mindestbestand, Lieferverzug und Termintreue je Lieferant. Wareneingang gibt wartende Aufträge frei.' },
    { id: 'fuhrpark', label: 'Fuhrpark & Touren', short: 'Touren', icon: 'truck', sub: 'Jede Lieferung wird zum Stopp. Route sortieren, Tour fahren, Zustellnachweis im Kundenportal.' },
    { id: 'produktion', sep: 'Produktion', label: 'Produktion (PPS/MES)', short: 'PPS', icon: 'grid', sub: 'Fertigungsaufträge mit Material-Check, Kapazität je Arbeitsplatz und Ist-Rückmeldung (MES) für die Nachkalkulation.' },
    { id: 'projekte', label: 'Projektboard', short: 'Projekte', icon: 'calendar', sub: 'Großaufträge in Phasen. Die Schritte haken sich selbst ab, sobald die Räume ihre Arbeit erledigt haben.' },
    { id: 'personal', sep: 'Personal', label: 'Personal', short: 'Personal', icon: 'users', sub: 'Schichtplan, Urlaub und Zeiterfassung greifen ineinander. Ist-Stunden fließen in die Nachkalkulation.' },
    { id: 'lager', sep: 'Lager', label: 'Lager', short: 'Lager', icon: 'box', sub: 'Ein Bestand für alle: frei, reserviert, bestellt. Wareneingang gibt wartende Aufträge frei.' }
  ];
  var seenKalk = false, mode = 'system', xmlId = null, portalK = 'K-501';
  function cur() { var h = (location.hash || '#uebersicht').slice(1); if (h === 'ausbau') h = 'automationen'; return MODS.some(function (m) { return m.id === h; }) ? h : 'uebersicht'; }
  function navHtml(cls) {
    var k = P.kpi(), c = cur(), ein = P.s.einbox.filter(function (x) { return x.status === 'neu' || x.status === 'geprüft'; }).length;
    var ek = P.s.purchases.filter(function (p) { return p.status === 'bestellt'; }).length, pr = P.prodStats(), tr = P.s.tours.filter(function (t) { return t.status !== 'abgeschlossen'; }).length;
    var counts = { finanzen: k.unmahn, personal: k.vconf, lager: k.ordersWait, erechnung: ein, einkauf: ek, produktion: pr.open, fuhrpark: tr };
    return MODS.map(function (m, i) { return (cls !== 'tab' && m.sep ? '<p class="nav-sep">' + m.sep + '</p>' : '') + '<a class="' + cls + '" href="#' + m.id + '"' + (m.id === c ? ' aria-current="page"' : '') + '>' + V.icon(m.icon) + '<span>' + (cls === 'tab' ? m.short : m.label) + '</span>' + (cls !== 'tab' && counts[m.id] ? '<span class="cnt">' + counts[m.id] + '</span>' : '') + (cls !== 'tab' && m.tz ? '<span class="tz">Teaser</span>' : '') + '</a>'; }).join('');
  }
  function panel(title, body, hint) { return '<section class="panel"><h2>' + title + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</h2>' + body + '</section>'; }
  function probCards(ids, sys) {
    return '<div class="probs">' + P.problems.filter(function (p) { return !ids || ids.indexOf(p.id) >= 0; }).map(function (p) {
      return '<article class="prob' + (sys ? ' prob--sys' : '') + '"><h3>' + V.icon(sys ? 'check' : 'alert') + p.title + '</h3><p>' + f.esc(sys ? p.mit : p.vorher) + '</p>' + (sys ? '' : '<a class="btn btn--sm go" href="#' + p.modul.replace('buchhaltung', 'finanzen') + '" data-mode-go="system">So löst es das System' + V.icon('arrow') + '</a>') + '</article>';
    }).join('') + '</div>';
  }
  function o118() { return P.s.orders.filter(function (x) { return x.offer === 'AN-2026-118'; })[0]; }
  function tour() {
    var s = P.s, o = P.find('offers', 'AN-2026-118'), ord = o118();
    var po = ord && s.purchases.filter(function (p) { return p.fuer === ord.id; })[0];
    var inv = ord && s.invoices.filter(function (i) { return i.order === ord.id; })[0];
    var ei = P.find('einbox', 'EI-3051'), k = P.kpi(), u = P.find('vacations', 'U-14');
    var steps = [
      { done: o.status !== 'offen', t: 'Angebot AN-2026-118 annehmen', d: 'Möbelhaus Brandt, 60 Parkas mit Logo-Stick. Kam über den Telefonbot.', b: V.btn('acceptOffer', 'AN-2026-118', 'Annehmen', 'btn--primary btn--sm') },
      { done: !!po && po.status === 'eingegangen', t: 'Wareneingang buchen', d: po ? 'Bestellung ' + po.id + ' bei Nordtex wurde automatisch angelegt.' : 'Das System bestellt fehlende Parkas selbst nach.', b: po && po.status === 'bestellt' ? V.btn('receive', po.id, 'Wareneingang buchen', 'btn--primary btn--sm') : '' },
      (function () { var fa = ord && P.faFor(ord.id); return { done: !!fa && fa.status === 'fertig', t: 'Logo-Stick fertigen', d: fa ? 'Fertigungsauftrag ' + fa.id + ' startet erst, wenn das Material reserviert ist. Die Rückmeldung liefert die Ist-Zeit.' : 'Mit dem Auftrag entsteht der Fertigungsauftrag in der Produktion.', b: fa && fa.status === 'geplant' && P.faMaterial(fa) ? V.btn('prodStart', fa.id, 'Fertigung starten', 'btn--primary btn--sm') : fa && fa.status === 'läuft' ? V.btn('prodDone', fa.id, 'Fertig melden', 'btn--primary btn--sm') : '' }; })(),
      { done: !!inv, t: 'Auftrag liefern', d: inv ? 'Rechnung ' + inv.id + ' steht als offener Posten in den Finanzen.' : 'Bucht den Bestand aus und erzeugt die Rechnung.', b: ord && P.orderStatus(ord) === 'lieferbereit' ? V.btn('deliver', ord.id, 'Liefern', 'btn--primary btn--sm') : '' },
      (function () { var tr = null; if (ord) s.tours.forEach(function (t) { t.stops.forEach(function (x) { if (x.order === ord.id && !x.vorab) tr = t; }); }); return { done: !!tr && tr.status === 'abgeschlossen', t: 'Tour sortieren und fahren', d: tr ? 'Stopp auf Tour ' + tr.id + ' eingeplant. Route sortieren spart Kilometer, der Zustellnachweis geht ins Kundenportal.' : 'Die Lieferung wird automatisch zum Stopp auf der nächsten Tour.', b: tr && tr.status === 'geplant' ? (!tr.opt ? V.btn('tourOptimize', tr.id, 'Route sortieren', 'btn--primary btn--sm') : V.btn('tourStart', tr.id, 'Tour starten', 'btn--primary btn--sm')) : tr && tr.status === 'unterwegs' ? V.btn('tourDone', tr.id, 'Tour abschließen', 'btn--primary btn--sm') : '' }; })(),
      { done: !!(inv && inv.eout), t: 'E-Rechnung erzeugen', d: 'XRechnung-Vorschau aus denselben Positionen. Demo, nichts wird versendet.', b: inv && !inv.eout ? V.btn('eiOut', inv.id, 'E-Rechnung erzeugen', 'btn--primary btn--sm') : '' },
      { done: !!inv && seenKalk, t: 'Nachkalkulation ansehen', d: 'Ist-Stunden aus der Stempeluhr zeigen: Zielmarge gerissen.', b: inv ? '<a class="btn btn--primary btn--sm" href="#kalkulation">Kalkulation</a>' : '' },
      { done: ei.status === 'freigegeben', t: 'Eingangs-E-Rechnung prüfen und freigeben', d: 'Denimwerk Süd: Pflichtfelder prüfen, Wareneingang abgleichen, an Finanzen.', b: ei.status === 'neu' ? V.btn('eiCheck', 'EI-3051', 'Prüfen', 'btn--primary btn--sm') : ei.status === 'geprüft' ? V.btn('eiApprove', 'EI-3051', 'Freigeben', 'btn--primary btn--sm') : '' },
      { done: k.unmahn === 0, t: 'Mahnlauf starten', d: 'Findet vergessene Rechnungen und setzt die Mahnstufe.', b: k.unmahn ? V.btn('dunning', '', 'Mahnlauf', 'btn--primary btn--sm') : '' },
      { done: u.status !== 'beantragt', t: 'Urlaub von Mehmet Y. prüfen', d: 'Kollidiert mit der Frühschicht. Das System schlägt einen Springer vor.', b: u.status === 'beantragt' ? V.btn('approveVacation', 'U-14', 'Genehmigen + Springer', 'btn--primary btn--sm', '1') : '' }
    ];
    var now = -1; steps.some(function (x, i) { if (!x.done && x.b) { now = i; return true; } });
    return '<ol class="tour">' + steps.map(function (x, i) { return '<li class="' + (x.done ? 'done' : i === now ? 'now' : '') + '"><span class="n">' + (x.done ? V.icon('check') : i + 1) + '</span><span class="t"><strong>' + x.t + '</strong><span>' + f.esc(x.d) + '</span></span>' + (x.done ? '' : x.b) + '</li>'; }).join('') + '</ol>';
  }
  function chain() { return '<p class="chain"><b>Angebot</b>' + V.icon('arrow') + '<b>Lager</b>' + V.icon('arrow') + '<b>Fertigung</b>' + V.icon('arrow') + '<b>Tour</b>' + V.icon('arrow') + '<b>Rechnung</b>' + V.icon('arrow') + '<b>E-Rechnung</b>' + V.icon('arrow') + '<b>Finanzen</b>' + V.icon('arrow') + '<b>Kalkulation</b></p>'; }
  var EXCEL = { crm: ['Kunden_alt (2).xlsx', 'Angebote_2026.xlsx'], auftraege: ['Lagerliste_final_v3.xlsx', 'Bestand_Vertrieb_NEU.xlsx'], lager: ['Lagerliste_final_v3.xlsx', 'Bestand_Vertrieb_NEU.xlsx'], personal: ['Urlaub_2026.xlsx', 'Schichtplan_KW_neu.xlsx'], finanzen: ['Rechnungen_offen.xlsx'], erechnung: ['Posteingang: 3 Anhänge'], kalkulation: ['Kalkulation_Brandt.xlsx'], portal: ['Kunden_alt (2).xlsx'], einkauf: ['Bestellungen_Lieferanten.xlsx', 'Lagerliste_final_v3.xlsx'], produktion: ['Stickplan_Whiteboard.jpg', 'Kalkulation_Brandt.xlsx'], projekte: ['Status_Brandt_FINAL.docx'], fuhrpark: ['Tourenzettel_Montag.pdf'], automationen: null };
  var PROB = { einkauf: ['einkauf', 'bestand'], produktion: ['fertigung', 'marge'], projekte: ['projekt'], fuhrpark: ['touren'], crm: ['doppelt', 'pipeline'], auftraege: ['doppelt', 'bestand'], lager: ['listen', 'bestand'], personal: ['urlaub'], finanzen: ['mahnung'], erechnung: ['erechnung'], kalkulation: ['marge'], portal: ['doppelt'] };
  function viewExcel(id) {
    var files = EXCEL[id] ? P.excel.files.filter(function (x) { return EXCEL[id].indexOf(x.name) >= 0; }) : P.excel.files;
    return '<div class="xl-note">' + V.icon('alert') + '<span>So sieht es ohne verbundenes System aus: jede Abteilung pflegt ihre eigene Datei, die Zahlen widersprechen sich, und niemand merkt es rechtzeitig.</span></div>' +
      panel('Die Dateien', '<div class="xl-wall">' + files.map(V.excelFile).join('') + '</div>') + panel('Was dabei schiefgeht', probCards(PROB[id] || null, false));
  }
  function roomLinks(keys) { return '<p class="roomlinks">' + keys.map(function (k) { return V.roomLink(k[0], k[1]); }).join('') + '</p>'; }
  function viewSystem(id) {
    var s = P.s, xml = xmlId ? V.xmlBox(xmlId) : '';
    if (id === 'uebersicht') {
      var F = P.fin();
      return '<div class="pitchwrap">' + V.pitch() + '<div class="swatches swatches--m" role="group" aria-label="Design anpassen"><span>Design ausprobieren:</span><button type="button" data-theme="blau" style="--sw:#0071e3" aria-label="Blau"></button><button type="button" data-theme="gruen" style="--sw:#1f7a4d" aria-label="Grün"></button><button type="button" data-theme="bordeaux" style="--sw:#8e2b3b" aria-label="Bordeaux"></button><button type="button" data-theme="hell" style="--sw:#f4f5f7" aria-label="Helle Seitenleiste"></button></div></div><div class="kpis">' + V.kpiHtml() + '</div>' +
        '<div class="grid2">' + panel('Probieren Sie den verkoppelten Ablauf', chain() + tour(), 'live') + '<div>' + panel('Finanzen auf einen Blick', '<div class="kpi-row kpi-row--2">' + V.finanzen().kpis + '</div><a class="btn btn--sm" href="#finanzen">Zum Finanz-Cockpit' + V.icon('arrow') + '</a>', 'neu') + panel('Typische Probleme, gelöst', probCards(['doppelt', 'erechnung', 'marge', 'bestand'], true)) + '</div></div>' + panel('Alle Räume der Paketstadt', V.roomGrid(), P.rules.length + ' Automationen verbinden sie');
    }
    if (id === 'finanzen') { var FV = V.finanzen(); return xml + '<div class="kpi-row">' + FV.kpis + '</div><div class="grid2">' + panel('Zahlungsvorschau 30 / 60 / 90 Tage', FV.vorschau) + panel('GuV-Lite, laufender Monat', FV.guv + '<p style="margin:12px 0 0">' + V.datevButton() + '</p><p class="muted small">Übergabe an DATEV Unternehmen online bzw. die Steuerberatung. Demo, verbucht nichts.</p>', 'Beispieldaten') + '</div>' + panel('Offene Posten (Ausgangsrechnungen)', '<p style="margin:0 0 12px">' + V.btn('dunning', '', V.icon('receipt') + '<span>Mahnlauf starten</span>', 'btn--primary btn--sm') + '</p>' + V.invoices() + roomLinks([['shop', 'Aufträge im Shop-Raum zeigen']])) + panel('Verbindlichkeiten (Eingangsrechnungen)', FV.payables, 'Skonto im Blick'); }
    if (id === 'erechnung') return xml + panel('Eingang: E-Rechnungen heute', V.einbox() + V.eNote(), 'Prüfen → Abgleich → Freigabe') + panel('Ausgang: E-Rechnung aus dem Auftrag', V.invoices() + '<p class="muted small">„E-Rechnung erzeugen“ baut aus Auftrag und Rechnung eine XRechnung-Vorschau. Nichts wird versendet.</p>');
    if (id === 'kalkulation') { var ord = o118(), M = V.margen(); return panel('Vor- und Nachkalkulation', (ord ? V.kalk(ord.id) : V.kalk('AN-2026-118') + '<p class="muted small">Nach Annahme und Lieferung erscheint hier die Nachkalkulation mit Ist-Stunden aus der Stempeluhr.</p>') + roomLinks([['personal', 'Stunden im Personal ansehen'], ['lager', 'Material im Lager']])) + '<div class="grid2">' + panel('Preis-Auswertung: Was kostet der Rabatt?', V.preisSim(P.find('offers', 'AN-2026-118').rabatt || 18), 'zum Ausprobieren') + panel('Marge nach Kanal', M.kanal, 'Beispiel-Statistik') + '</div>' + panel('Rohertrag nach Artikel', M.artikel) + panel('Letzter Vergleich', V.kalk('AU-2026-305')); }
    if (id === 'crm') { var CR = V.crm(); return CR.kpis + panel('Angebote', s.offers.some(function (o) { return o.status === 'offen'; }) ? V.offers(function (o) { return o.status === 'offen'; }) : '<p class="empty">Alle Angebote sind bearbeitet. Mit „Zurücksetzen“ startet die Demo neu.</p>', 'Annehmen erzeugt den Auftrag') + panel('Pipeline', V.pipeline() + roomLinks([['bots', 'Herkunft: Telefonbot'], ['social', 'Social-Leads']])) + '<div class="grid2">' + panel('Nachfassen fällig', CR.nachfassen, 'Wiedervorlage → Projektboard') + panel('Woher die Anfragen kommen', CR.quellen, 'Beispiel-Statistik') + '</div>' + panel('Kundenwert', CR.kundenwert, 'aus Rechnungen und Projekten'); }
    if (id === 'auftraege') return panel('Aufträge', V.orders() + roomLinks([['shop', 'Shop-Bestellungen im Shop-Raum'], ['stadt', 'Paketreise in der 3D-Stadt']]), 'Liefern erzeugt die Rechnung') + panel('Angebote, erledigt', V.offers(function (o) { return o.status !== 'offen'; }));
    if (id === 'lager') return panel('Artikel und Bestand', V.articles() + roomLinks([['lager', 'Lager in der Paketstadt öffnen']]), 'frei = Bestand − reserviert') + panel('Bestellungen beim Lieferanten', V.purchases());
    if (id === 'personal') return panel('Urlaubsanträge', V.vacations(), 'mit Schichtprüfung') + panel('Schichtplan KW ' + s.kw, V.shifts()) + panel('Zeiterfassung', V.employees() + roomLinks([['personal', 'Ins Personalsystem (Stempeluhr, Lohn & DATEV)']]), 'Kommen / Gehen');
    if (id === 'portal') return xml + panel('Kundenportal-Ansicht', '<p style="margin:0 0 10px"><label class="muted small" for="pk">Als Kunde ansehen: </label><select id="pk" data-portal>' + s.customers.map(function (c) { return '<option value="' + c.id + '"' + (c.id === portalK ? ' selected' : '') + '>' + f.esc(c.name) + '</option>'; }).join('') + '</select></p>' + V.portal(portalK) + '<p class="muted small">Demo-Login ohne echte Anmeldung. Im echten System meldet sich jeder Kunde mit eigenem Zugang an und sieht nur seine Daten.</p>', 'Kunden können rein');
    if (id === 'einkauf') { var EK = V.einkauf(); return EK.kpis + panel('Bestellvorschläge aus der Disposition', EK.vorschlag, 'automatisch erkannt') + panel('Bestellungen beim Lieferanten', EK.bestellungen + roomLinks([['lager', 'Lager in der Paketstadt']]), 'Wareneingang gibt Aufträge frei') + panel('Lieferanten', EK.lieferanten, 'Termintreue aus Wareneingängen'); }
    if (id === 'produktion') { var PR = V.produktion(); return PR.kpis + panel('Fertigungsaufträge', PR.auftraege, 'Material-Check vor Start') + '<div class="grid2">' + panel('Auslastung je Arbeitsplatz', PR.plaetze, 'Woche') + panel('Woher die Zahlen kommen', '<p class="chain"><b>Auftrag</b>' + V.icon('arrow') + '<b>Fertigungsauftrag</b>' + V.icon('arrow') + '<b>Rückmeldung</b>' + V.icon('arrow') + '<b>Nachkalkulation</b></p><p class="muted small">Mit Veredelung entsteht der Fertigungsauftrag beim Annehmen des Angebots. Die Ist-Minuten aus der Rückmeldung landen in der Kalkulation.</p>' + V.goto('kalkulation', 'Zur Nachkalkulation') + V.goto('einkauf', 'Material im Einkauf')) + '</div>'; }
    if (id === 'projekte') { var PJ = V.projekte(); return panel('Projekte', PJ.auswahl + PJ.kopf + PJ.board, 'aus CRM, Lager, Produktion, Touren, Finanzen'); }
    if (id === 'fuhrpark') { var FP = V.fuhrpark(); return FP.kpis + panel('Touren', FP.touren, 'aus Lieferungen erzeugt') + panel('Fahrzeuge', FP.flotte, 'Prüftermine im Blick'); }
    if (id === 'automationen') { var AU = V.automationen(); return AU.kpis + panel('Regeln zwischen den Räumen', AU.tabelle, 'live gezählt') + panel('Alle Räume', V.roomGrid()) + panel('Bestehende Räume', roomLinks([['stadt'], ['lager'], ['shop'], ['personal'], ['bots'], ['social']])); }
    return '';
  }
  function render() {
    var id = cur(); if (id === 'kalkulation' && o118() && P.s.invoices.some(function (i) { return i.order === o118().id; })) seenKalk = true;
    var m, m = MODS.filter(function (x) { return x.id === id; })[0];
    document.getElementById('nav').innerHTML = navHtml('nav-i');
    document.getElementById('tabbar').innerHTML = navHtml('tab');
    document.getElementById('rooms').innerHTML = ['stadt', 'belegfluss', 'vergleich', 'lager', 'shop', 'personal', 'bots', 'social'].map(function (k) { return V.roomLink(k); }).join('');
    document.getElementById('title').textContent = m.label;
    document.getElementById('subtitle').textContent = mode === 'excel' ? 'Vorher: verteilte Excel-Listen statt einer gemeinsamen Datenbasis.' : m.sub;
    document.getElementById('view').innerHTML = mode === 'excel' ? viewExcel(id) : viewSystem(id);
    document.getElementById('feed').innerHTML = chain() + V.log(14);
    ['excel', 'system'].forEach(function (x) { document.getElementById('mode-' + x).setAttribute('aria-selected', String(mode === x)); });
    document.title = m.label + ' · Business-System Demo · PROJEKT EX';
    var cur2 = document.querySelector('.tabbar [aria-current]'); if (cur2 && cur2.scrollIntoView) cur2.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  var tt;
  function toast(html) { var t = document.getElementById('toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 6500); }
  window.addEventListener('pex:act', function (ev) {
    var d = ev.detail, s = P.s;
    if (d.act === 'acceptOffer' && d.res) {
      var po = s.purchases.filter(function (p) { return p.fuer === d.res.id; })[0];
      toast('<strong>Angebot angenommen. Das ist gerade passiert:</strong><ul><li>Auftrag ' + d.res.id + ' angelegt</li><li>Lagerbestand reserviert</li>' + (po ? '<li>Fehlmenge erkannt, Bestellung ' + po.id + ' angelegt</li>' : '<li>Alles vorrätig, Auftrag ist lieferbereit</li>') + '<li>Vorkalkulation steht</li></ul><div class="t-acts"><a class="btn btn--sm btn--primary" href="#lager">Lager ansehen</a><a class="btn btn--sm" href="#kalkulation">Kalkulation</a></div>');
    } else if (d.act === 'deliver' && d.res) {
      toast('<strong>Geliefert.</strong><ul><li>Bestand ausgebucht</li><li>Rechnung ' + d.res.id + ': ' + f.eur(P.brutto(d.res.netto)) + '</li><li>Offener Posten in den Finanzen, GuV aktualisiert</li><li>Nachkalkulation mit Ist-Stunden</li></ul><div class="t-acts"><a class="btn btn--sm btn--primary" href="#finanzen">Finanzen</a><a class="btn btn--sm" href="#kalkulation">Nachkalkulation</a></div>');
    } else if (d.act === 'receive') { toast('<strong>Wareneingang gebucht.</strong> Wartende Aufträge wurden automatisch bedient.');
    } else if (d.act === 'eiOut' && d.res) { xmlId = d.res.id; render(); toast('<strong>E-Rechnung erzeugt.</strong> XRechnung-Vorschau steht oben. Demo, nicht versendet.');
    } else if (d.act === 'eiApprove' && d.res) { toast('<strong>Freigegeben.</strong> Verbindlichkeit ' + d.res.id + ' steht in den Finanzen, Skonto bis ' + f.date(d.res.skonto) + '.<div class="t-acts"><a class="btn btn--sm btn--primary" href="#finanzen">Finanzen</a></div>');
    } else if (d.act === 'dunning') { toast('<strong>Mahnlauf fertig.</strong> ' + (d.res ? d.res + ' Mahnung(en) erzeugt.' : 'Nichts Neues fällig.'));
    } else if (d.act === 'datev') { render(); toast('<strong>DATEV-Export (Beispiel) erzeugt.</strong> CSV-Datei heruntergeladen, nichts gebucht.');
    } else if (d.act === 'view') { render();
    } else if (d.act === 'reorder') { toast('<strong>Disposition:</strong> ' + (d.res ? d.res + ' Bestellung(en) beim Lieferanten angelegt.' : 'Nichts zu bestellen.') + '<div class="t-acts"><a class="btn btn--sm btn--primary" href="#einkauf">Einkauf</a></div>');
    } else if (d.act === 'prodStart') { toast(d.res ? '<strong>Fertigung läuft.</strong> ' + d.res.id + ' auf ' + P.platzName(d.res.platz) + '.' : '<strong>Noch nicht startbar.</strong> Material ist nicht reserviert.<div class="t-acts"><a class="btn btn--sm btn--primary" href="#einkauf">Einkauf</a></div>');
    } else if (d.act === 'prodDone' && d.res) { toast('<strong>Rückmeldung gebucht.</strong><ul><li>Ist ' + f.h(d.res.istMin / 60) + ' statt Soll ' + f.h(d.res.sollMin / 60) + '</li><li>Geht in die Nachkalkulation</li><li>Projektboard aktualisiert</li></ul><div class="t-acts"><a class="btn btn--sm btn--primary" href="#kalkulation">Kalkulation</a><a class="btn btn--sm" href="#projekte">Projektboard</a></div>');
    } else if (d.act === 'tourOptimize' && d.res) { toast('<strong>Route sortiert.</strong> ' + f.num(d.res.kmVorher) + ' km → ' + f.num(P.tourKm(d.res)) + ' km.');
    } else if (d.act === 'tourDone' && d.res) { toast('<strong>Tour abgeschlossen.</strong><ul><li>' + d.res.stops.length + ' Zustellnachweise im Kundenportal</li><li>Kilometer am Fahrzeug gebucht</li><li>Projektboard aktualisiert</li></ul><div class="t-acts"><a class="btn btn--sm btn--primary" href="#portal">Kundenportal</a><a class="btn btn--sm" href="#projekte">Projektboard</a></div>');
    } else if (d.act === 'followUp' && d.res) { toast('<strong>Wiedervorlage angelegt.</strong> Aufgabe ' + d.res.id + ' steht im Projektboard. Keine Mail versendet.<div class="t-acts"><a class="btn btn--sm btn--primary" href="#projekte">Projektboard</a></div>');
    } else if (d.act === 'reset') { xmlId = null; toast('<strong>Demo zurückgesetzt.</strong> Alle Beispieldaten sind wieder im Ausgangszustand.'); }
  });
  window.addEventListener('pex:xml', function (ev) { xmlId = ev.detail.id; render(); if (xmlId) window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.addEventListener('change', function (ev) { if (ev.target.matches('[data-portal]')) { portalK = ev.target.value; render(); } });
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-theme]');
    if (t) { var th = t.getAttribute('data-theme'), map = { blau: ['#0071e3', '#0062c4'], gruen: ['#1f7a4d', '#18653f'], bordeaux: ['#8e2b3b', '#76222f'] }; document.body.classList.toggle('th-hell', th === 'hell'); if (map[th]) { document.documentElement.style.setProperty('--accent', map[th][0]); document.documentElement.style.setProperty('--accent-h', map[th][1]); } document.querySelectorAll('[data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); return; }
    var m = ev.target.closest('[data-mode]'); if (m) { mode = m.getAttribute('data-mode'); render(); return; }
    var g = ev.target.closest('[data-go]'); if (g) { location.hash = g.getAttribute('data-go').replace('buchhaltung', 'finanzen'); return; }
    var mg = ev.target.closest('[data-mode-go]'); if (mg) { mode = 'system'; }
  });
  window.addEventListener('hashchange', function () { xmlId = null; render(); window.scrollTo(0, 0); });
  P.on(render); render();
})();
