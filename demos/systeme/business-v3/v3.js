(function () {
  'use strict';
  var P = window.PEX, V = window.PEXV, f = P.fmt, e = f.esc;
  var show = 'after', last = '', xmlId = null;
  var CH = [
    { id: 'start', title: 'Überblick', short: 'Überblick', small: 'Kennzahlen und die 12 Probleme' },
    { id: 'doppelt', short: 'Doppelte Eingabe', small: 'CRM → Auftrag → Rechnung', files: [] },
    { id: 'listen', short: 'Excel-Listen', small: 'eine Zahl statt drei', files: [0, 1] },
    { id: 'bestand', short: 'Lager vs. Bestellung', small: 'Reservierung und Einkauf', files: [1] },
    { id: 'urlaub', short: 'Urlaub vs. Schicht', small: 'Personal und Kapazität', files: [3, 4] },
    { id: 'mahnung', short: 'Vergessene Rechnung', small: 'Finanz-Cockpit, OP, Mahnstufe', files: [5], neu: 1 },
    { id: 'erechnung', short: 'E-Rechnung im Postfach', small: 'XRechnung, ZUGFeRD, Freigabe', files: [6], neu: 1 },
    { id: 'marge', short: 'Umsatz ohne Marge', small: 'Vor- und Nachkalkulation', files: [7], neu: 1 },
    { id: 'portal', short: 'Kundenportal', small: 'Kunden loggen sich ein' },
    { id: 'einkauf', short: 'Nachbestellen aus dem Bauch', small: 'Einkauf & Lieferanten', files: [8], neu: 1 },
    { id: 'pipeline', short: 'Angebote versanden', small: 'CRM & Angebotspipeline', files: [9], neu: 1 },
    { id: 'fertigung', short: 'Fertigung auf Zuruf', small: 'Produktion (PPS/MES)', files: [10], neu: 1 },
    { id: 'projekt', short: 'Projektstand im Kopf', small: 'Projektboard', files: [11], neu: 1 },
    { id: 'touren', short: 'Touren am Telefon', small: 'Fuhrpark & Touren', files: [12], neu: 1 },
    { id: 'ausbau', short: 'Automationen', small: 'alle Räume, alle Regeln' },
    { id: 'module', short: 'Alle Module', small: 'die komplette Datenbasis' }
  ];
  function prob(id) { return P.problems.filter(function (p) { return p.id === id; })[0]; }
  function cur() { var h = (location.hash || '#start').slice(1); return CH.some(function (c) { return c.id === h; }) ? h : 'start'; }
  function solved(id) {
    var s = P.s, o = P.find('offers', 'AN-2026-118'), ord = s.orders.filter(function (x) { return x.offer === 'AN-2026-118'; })[0];
    if (id === 'doppelt') return o.status !== 'offen';
    if (id === 'listen') return !!ord;
    if (id === 'bestand') return !!ord && s.purchases.filter(function (p) { return p.fuer === ord.id; }).every(function (p) { return p.status === 'eingegangen'; });
    if (id === 'urlaub') return P.find('vacations', 'U-14').status !== 'beantragt';
    if (id === 'mahnung') return P.kpi().unmahn === 0;
    if (id === 'erechnung') return P.find('einbox', 'EI-3051').status === 'freigegeben';
    if (id === 'marge') return !!ord && s.invoices.some(function (i) { return i.order === ord.id; });
    if (id === 'einkauf') return !s.articles.some(function (a) { return P.frei(a) < a.min && !s.purchases.some(function (p) { return p.sku === a.sku && p.status === 'bestellt'; }); });
    if (id === 'pipeline') { var o4 = P.find('offers', 'AN-2026-124'); return !!o4.nachgefasst || o4.status !== 'offen'; }
    if (id === 'fertigung') { var fa = ord && P.faFor(ord.id); return !!fa && fa.status === 'fertig'; }
    if (id === 'projekt') return P.projectSteps(P.find('projects', 'PR-07')).pct >= 70;
    if (id === 'touren') return s.tours.some(function (t) { return t.status === 'abgeschlossen'; });
    return false;
  }
  function chapNav() {
    var c = cur(), n = 0;
    return '<p class="chap__t">Zwölf typische Probleme</p>' + CH.map(function (x) {
      var isP = !!prob(x.id); if (isP) n++;
      var st = isP ? (solved(x.id) ? V.icon('check') : n) : x.id === 'start' ? V.icon('grid') : x.id === 'portal' ? V.icon('link') : V.icon('table');
      return '<a href="#' + x.id + '"' + (x.id === c ? ' aria-current="page"' : '') + ' class="' + (isP && solved(x.id) ? 'solved' : '') + '"><span class="st">' + st + '</span><span>' + x.short + '<small>' + x.small + '</small></span></a>';
    }).join('');
  }
  function flowDocs() {
    var s = P.s, o = P.find('offers', 'AN-2026-118'), ord = s.orders.filter(function (x) { return x.offer === o.id; })[0];
    var inv = ord && s.invoices.filter(function (i) { return i.order === ord.id; })[0];
    function d(lbl, id, txt, on, k) { return '<div class="doc' + (on ? '' : ' doc--off') + (k ? V.fl(k) : '') + '"><b>' + lbl + '</b><span class="id">' + (id || 'noch nicht da') + '</span><div class="muted small">' + txt + '</div></div>'; }
    return '<div class="docs">' + d('Angebot (CRM)', o.id, e(P.kunde(o.kunde).name) + ', ' + o.items.length + ' Positionen', true, 'offer:' + o.id) +
      d('Auftrag (Warenwirtschaft)', ord && ord.id, ord ? 'gleiche ' + ord.items.length + ' Positionen, ' + P.orderStatus(ord) : 'entsteht beim Annehmen', !!ord, ord && 'order:' + ord.id) +
      d('Rechnung (Finanzen)', inv && inv.id, inv ? f.eur(P.brutto(inv.netto)) + ', fällig ' + f.date(inv.faellig) : 'entsteht bei Lieferung', !!inv, inv && 'inv:' + inv.id) + d('E-Rechnung (XRechnung)', inv && inv.eout ? inv.id + '.xml' : '', inv && inv.eout ? 'aus denselben Positionen' : 'auf Knopfdruck aus der Rechnung', !!(inv && inv.eout)) + '</div>';
  }
  function tryBox(label, buttons) { return buttons ? '<div class="try"><span class="lbl">' + label + '</span>' + buttons + '</div>' : ''; }
  function ord118() { return P.s.orders.filter(function (x) { return x.offer === 'AN-2026-118'; })[0]; }
  function afterFor(id) {
    var s = P.s, o = P.find('offers', 'AN-2026-118'), ord = ord118(), h = '';
    if (id === 'doppelt') {
      var pos = ord && s.purchases.filter(function (p) { return p.fuer === ord.id && p.status === 'bestellt'; })[0];
      h = flowDocs() + tryBox('Jetzt ausprobieren', o.status === 'offen' ? V.btn('acceptOffer', o.id, V.icon('check') + '<span>Angebot AN-2026-118 annehmen</span>', 'btn--primary') : pos ? V.btn('receive', pos.id, V.icon('inbox') + '<span>Wareneingang ' + pos.id + ' buchen</span>', 'btn--primary') : ord && P.orderStatus(ord) === 'lieferbereit' ? V.btn('deliver', ord.id, V.icon('truck') + '<span>Auftrag ' + ord.id + ' liefern</span>', 'btn--primary') : '') +
        '<div class="sec"><h2>Positionen, einmal erfasst</h2>' + V.offers(function (x) { return x.id === 'AN-2026-118'; }) + '</div>';
    } else if (id === 'listen') {
      h = '<div class="sec"><h2>Ein Bestand für Vertrieb, Lager und Einkauf</h2>' + V.articles() + '</div>';
    } else if (id === 'bestand') {
      var po = ord && s.purchases.filter(function (p) { return p.fuer === ord.id; })[0];
      h = tryBox('Jetzt ausprobieren', o.status === 'offen' ? V.btn('acceptOffer', o.id, 'Angebot annehmen (60 Parkas, nur 12 frei)', 'btn--primary') : po && po.status === 'bestellt' ? V.btn('receive', po.id, V.icon('inbox') + '<span>Wareneingang ' + po.id + ' buchen</span>', 'btn--primary') : ord && P.orderStatus(ord) === 'lieferbereit' ? V.btn('deliver', ord.id, V.icon('truck') + '<span>Liefern und Rechnung erzeugen</span>', 'btn--primary') : '') +
        '<div class="sec"><h2>Aufträge mit Reservierung</h2>' + V.orders() + '</div><div class="sec"><h2>Bestellungen beim Lieferanten</h2>' + V.purchases() + '</div>';
    } else if (id === 'urlaub') {
      h = '<div class="sec"><h2>Urlaubsanträge mit Schichtprüfung</h2>' + V.vacations() + '</div><div class="sec"><h2>Schichtplan Lager KW ' + s.kw + '</h2>' + V.shifts() + '</div><div class="sec"><h2>Zeiterfassung</h2>' + V.employees() + '</div>';
    } else if (id === 'mahnung') {
      var FV = V.finanzen();
      h = tryBox('Jetzt ausprobieren', P.kpi().unmahn ? V.btn('dunning', '', V.icon('receipt') + '<span>Mahnlauf starten</span>', 'btn--primary') : '') + '<div class="kpi-row kpi-row--2">' + FV.kpis + '</div><div class="sec"><h2>Zahlungsvorschau 30 / 60 / 90 Tage</h2>' + FV.vorschau + '</div><div class="sec"><h2>Ausgangsrechnungen und offene Posten</h2>' + V.invoices() + '</div><div class="sec"><h2>GuV-Lite</h2>' + FV.guv + '<p>' + V.datevButton() + '</p></div><div class="sec"><h2>Verbindlichkeiten</h2>' + FV.payables + '</div>';
    } else if (id === 'erechnung') {
      var e1 = P.find('einbox', 'EI-3051');
      h = tryBox('Jetzt ausprobieren', e1.status === 'neu' ? V.btn('eiCheck', 'EI-3051', V.icon('check') + '<span>E-Rechnung Denimwerk prüfen</span>', 'btn--primary') : e1.status === 'geprüft' ? V.btn('eiApprove', 'EI-3051', V.icon('arrow') + '<span>Freigeben an Finanzen</span>', 'btn--primary') : '') + (xmlId ? V.xmlBox(xmlId) : '') + '<div class="sec"><h2>Eingang</h2>' + V.einbox() + V.eNote() + '</div><div class="sec"><h2>Ausgang aus dem Auftrag</h2>' + V.invoices() + '</div>';
    } else if (id === 'marge') {
      var M = V.margen();
      h = (ord ? '' : tryBox('Erst den Auftrag durchspielen', '<a class="btn btn--primary" href="#doppelt">Zum Angebot AN-2026-118</a>')) + '<div class="sec"><h2>Vor- und Nachkalkulation</h2>' + V.kalk(ord ? ord.id : 'AN-2026-118') + '<p class="roomlinks">' + V.roomLink('personal', 'Stunden im Personal ansehen') + V.roomLink('lager', 'Material im Lager') + '</p></div><div class="sec"><h2>Preis-Auswertung: Was kostet der Rabatt?</h2>' + V.preisSim(18) + '</div><div class="sec"><h2>Marge nach Kanal</h2>' + M.kanal + '</div><div class="sec"><h2>Rohertrag nach Artikel</h2>' + M.artikel + '</div>';
    } else if (id === 'einkauf') {
      var EK = V.einkauf();
      h = tryBox('Jetzt ausprobieren', solved('einkauf') ? '' : V.btn('reorder', '', V.icon('check') + '<span>Bestellvorschläge übernehmen</span>', 'btn--primary')) + EK.kpis + '<div class="sec"><h2>Bestellvorschläge</h2>' + EK.vorschlag + '</div><div class="sec"><h2>Bestellungen</h2>' + EK.bestellungen + '</div><div class="sec"><h2>Lieferanten</h2>' + EK.lieferanten + '</div>';
    } else if (id === 'pipeline') {
      var CR = V.crm(), o4 = P.find('offers', 'AN-2026-124');
      h = tryBox('Jetzt ausprobieren', o4.status === 'offen' && !o4.nachgefasst ? V.btn('followUp', 'AN-2026-124', V.icon('calendar') + '<span>Wiedervorlage für Modehaus Elster</span>', 'btn--primary') : '') + CR.kpis + '<div class="sec"><h2>Pipeline</h2>' + V.pipeline() + '</div><div class="sec"><h2>Nachfassen fällig</h2>' + CR.nachfassen + '</div><div class="sec"><h2>Woher die Anfragen kommen</h2>' + CR.quellen + '</div>';
    } else if (id === 'fertigung') {
      var PR = V.produktion(), fa = ord && P.faFor(ord.id);
      h = (ord ? tryBox('Jetzt ausprobieren', fa && fa.status === 'geplant' && P.faMaterial(fa) ? V.btn('prodStart', fa.id, V.icon('arrow') + '<span>Fertigung ' + fa.id + ' starten</span>', 'btn--primary') : fa && fa.status === 'läuft' ? V.btn('prodDone', fa.id, V.icon('check') + '<span>Fertig melden</span>', 'btn--primary') : fa && fa.status === 'geplant' ? '<a class="btn btn--primary" href="#bestand">Erst Wareneingang buchen</a>' : '') : tryBox('Erst den Auftrag durchspielen', '<a class="btn btn--primary" href="#doppelt">Zum Angebot AN-2026-118</a>')) + PR.kpis + '<div class="sec"><h2>Fertigungsaufträge</h2>' + PR.auftraege + '</div><div class="sec"><h2>Auslastung je Arbeitsplatz</h2>' + PR.plaetze + '</div>';
    } else if (id === 'projekt') {
      var PJ = V.projekte();
      h = '<div class="sec">' + PJ.auswahl + PJ.kopf + PJ.board + '</div>';
    } else if (id === 'touren') {
      var FP = V.fuhrpark();
      h = FP.kpis + '<div class="sec"><h2>Touren</h2>' + FP.touren + '</div><div class="sec"><h2>Fahrzeuge</h2>' + FP.flotte + '</div>';
    }
    return h;
  }
  function chapter(id) {
    var p = prob(id), c = CH.filter(function (x) { return x.id === id; })[0], idx = CH.indexOf(c);
    var files = (c.files || []).map(function (i) { return V.excelFile(P.excel.files[i]); }).join('');
    if (id === 'doppelt') files = '<figure class="xl"><figcaption class="xl__bar"><span class="xl__name">' + V.icon('file') + 'Angebot_Behrens.docx → Auftraege.xlsx → Buchhaltung</span></figcaption><table class="xl__grid"><thead><tr><th></th><th>A</th><th>B</th><th>C</th></tr></thead><tbody><tr><th>1</th><td>Kugelhahn DN25</td><td>40</td><td>Word</td></tr><tr><th>2</th><td>Kugelhahn DN 25</td><td>40</td><td>Excel</td></tr><tr><th>3</th><td>Kugelhahn DN52</td><td>4</td><td class="xl__err">Tippfehler?</td></tr></tbody></table></figure>';
    var prev = CH[idx - 1], next = CH[idx + 1];
    return '<h1>' + p.title + '</h1><p class="lead">' + e(p.mit) + '</p>' +
      '<div class="seg" role="tablist" aria-label="Vergleich"><button type="button" role="tab" data-show="before" aria-selected="' + (show === 'before') + '">Vorher: Excel</button><button type="button" role="tab" data-show="after" aria-selected="' + (show === 'after') + '">Mit System</button></div>' +
      '<div class="split" data-show="' + show + '"><div class="before"><p class="side-h">' + V.icon('table') + 'Vorher: Excel-Chaos</p><p>' + e(p.vorher) + '</p>' + files + '</div><div class="after"><p class="side-h">' + V.icon('check') + 'Mit System, live</p>' + (last ? '<div class="result">' + last + '</div>' : '') + afterFor(id) + '</div></div>' +
      '<div class="next">' + (prev ? '<a class="btn" href="#' + prev.id + '">Zurück: ' + prev.short + '</a>' : '<span></span>') + (next ? '<a class="btn btn--primary" href="#' + next.id + '">Weiter: ' + next.short + V.icon('arrow') + '</a>' : '') + '</div>';
  }
  function start() {
    return '<h1>Zwölf Probleme, die fast jede Firma kennt.</h1><p class="lead">So sieht ein verbundenes Business-System aus: CRM, Einkauf, Produktion, Touren, Warenwirtschaft, Personal, Finanzen, E-Rechnung und Kalkulation arbeiten auf einer Datenbasis. Wählen Sie ein Problem, vergleichen Sie „Vorher“ mit „Mit System“ und klicken Sie selbst.</p><div class="pitchwrap">' + V.pitch() + '</div><div class="kpis">' + V.kpiHtml() + '</div><div class="grid-probs">' +
      P.problems.map(function (p, i) { return '<a class="gp" href="#' + p.id + '"><h2>' + (i + 1) + '. ' + p.title + '</h2><p>' + e(p.vorher) + '</p><p class="s ' + (solved(p.id) ? 'ok-t' : '') + '" style="color:' + (solved(p.id) ? 'var(--ok-fg)' : 'var(--accent)') + '">' + (solved(p.id) ? 'Im System gelöst' : 'Ansehen und ausprobieren') + '</p></a>'; }).join('') + '</div>';
  }
  function portal() { return '<h1>Ihre Kunden loggen sich ein.</h1><p class="lead">Ein Großkunde sieht Angebote, Lieferstatus, Rechnungen und E-Rechnungen, ohne anzurufen. Aus derselben Datenbasis.</p>' + V.portal('K-501') + '<p class="muted small">Demo-Login ohne echte Anmeldung.</p>'; }
  function ausbau() { var AU = V.automationen(); return '<h1>Die Räume arbeiten zusammen.</h1><p class="lead">' + P.rules.length + ' Regeln verbinden CRM, Einkauf, Lager, Produktion, Touren, Finanzen und Personal. Jede Zeile zeigt, wie oft sie heute ausgelöst hat.</p>' + AU.kpis + '<div class="sec">' + AU.tabelle + '</div><div class="sec"><h2>Alle Räume der Paketstadt</h2>' + V.roomGrid() + '</div>'; }
  function modules() {
    return '<h1>Alle Module, eine Datenbasis.</h1><p class="lead">Jede Tabelle unten liest aus denselben Daten. Was Sie in einem Kapitel klicken, sehen Sie hier sofort.</p><div class="kpis">' + V.kpiHtml() + '</div><div class="allmods">' +
      '<h2>CRM: Pipeline</h2><section>' + V.pipeline() + '</section><h2>CRM: Kunden</h2><section>' + V.customers() + '</section><h2>Aufträge</h2><section>' + V.orders() + '</section><h2>Lager</h2><section>' + V.articles() + '</section><h2>Einkauf</h2><section>' + V.purchases() + '</section><h2>Finanzen: offene Posten</h2><section>' + V.invoices() + '</section><h2>E-Rechnung Eingang</h2><section>' + V.einbox() + '</section><h2>Personal</h2><section>' + V.shifts() + '<div style="height:12px"></div>' + V.employees() + '</section><h2>Verlauf</h2><section>' + V.log(20) + '</section></div>';
  }
  function render() {
    var id = cur();
    document.getElementById('chap').innerHTML = chapNav();
    document.getElementById('stage').innerHTML = id === 'start' ? start() : id === 'module' ? modules() : id === 'portal' ? portal() : id === 'ausbau' ? ausbau() : chapter(id);
    var r = document.getElementById('rooms'); if (r && !r.innerHTML) r.innerHTML = '<p class="chap__t">Räume</p>' + ['stadt', 'cockpit', 'belegfluss', 'lager', 'shop', 'personal', 'bots', 'social'].map(function (k) { return V.roomLink(k); }).join('');
  }
  window.addEventListener('pex:act', function (ev) {
    var d = ev.detail, s = P.s;
    if (d.act === 'acceptOffer' && d.res) { var po = s.purchases.filter(function (p) { return p.fuer === d.res.id; })[0]; last = '<strong>Angebot angenommen, ohne neu zu tippen:</strong><ul><li>Auftrag ' + d.res.id + ' mit denselben Positionen</li><li>Bestand reserviert</li>' + (po ? '<li>Fehlmenge erkannt: Bestellung ' + po.id + ' über ' + po.qty + ' Stk</li>' : '') + '</ul>'; }
    else if (d.act === 'receive') last = '<strong>Wareneingang gebucht.</strong> Der wartende Auftrag ist jetzt lieferbereit.';
    else if (d.act === 'deliver' && d.res) last = '<strong>Geliefert.</strong> Rechnung ' + d.res.id + ' über ' + f.eur(P.brutto(d.res.netto)) + ' steht als offener Posten in der Buchhaltung.';
    else if (d.act === 'dunning') last = '<strong>Mahnlauf fertig.</strong> ' + (d.res ? d.res + ' Mahnung(en) erzeugt, inklusive der vergessenen RE-2026-0871.' : 'Nichts Neues fällig.');
    else if (d.act === 'approveVacation') last = '<strong>Urlaub genehmigt.</strong> ' + (P.kpi().filled < P.kpi().slots ? 'Achtung, die Frühschicht ist jetzt unterbesetzt.' : 'Springer eingeplant, der Schichtplan ist voll besetzt.');
    else if (d.act === 'eiCheck') last = '<strong>Geprüft.</strong> ' + (P.find('einbox', d.id).status === 'geprüft' ? 'Pflichtfelder da, Bestellung und Wareneingang passen.' : 'Pflichtangabe fehlt, Rückfrage vorbereiten.');
    else if (d.act === 'eiApprove' && d.res) last = '<strong>Freigegeben.</strong> Verbindlichkeit ' + d.res.id + ' steht in den Finanzen, Skonto bis ' + f.date(d.res.skonto) + '.';
    else if (d.act === 'eiOut' && d.res) { xmlId = d.res.id; last = '<strong>E-Rechnung erzeugt.</strong> XRechnung-Vorschau unten. Nichts versendet.'; }
    else if (d.act === 'datev') last = '<strong>DATEV-Export (Beispiel) heruntergeladen.</strong> Nichts gebucht.';
    else if (d.act === 'reorder') last = '<strong>Disposition:</strong> ' + (d.res ? d.res + ' Bestellung(en) angelegt, mit Lieferzeit des Lieferanten.' : 'Nichts zu bestellen.');
    else if (d.act === 'followUp' && d.res) last = '<strong>Wiedervorlage angelegt.</strong> Aufgabe ' + d.res.id + ' steht im Projektboard. Keine Mail versendet.';
    else if (d.act === 'prodStart' && d.res) last = '<strong>Fertigung läuft.</strong> ' + d.res.id + ' auf ' + P.platzName(d.res.platz) + '.';
    else if (d.act === 'prodDone' && d.res) last = '<strong>Rückmeldung gebucht.</strong> Ist ' + f.h(d.res.istMin / 60) + ' statt ' + f.h(d.res.sollMin / 60) + '. Die Nachkalkulation rechnet damit.';
    else if (d.act === 'tourOptimize' && d.res) last = '<strong>Route sortiert.</strong> ' + d.res.kmVorher + ' km → ' + P.tourKm(d.res) + ' km.';
    else if (d.act === 'tourDone' && d.res) last = '<strong>Tour abgeschlossen.</strong> ' + d.res.stops.length + ' Zustellnachweise im Kundenportal.';
    else if (d.act === 'view') { }
    else if (d.act === 'reset') { last = ''; xmlId = null; }
    else last = '';
    render();
  });
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-show]'); if (t && t.tagName === 'BUTTON') { show = t.getAttribute('data-show'); render(); return; }
    var g = ev.target.closest('[data-go]'); if (g) { var m = { buchhaltung: 'mahnung', erechnung: 'erechnung', kalkulation: 'marge', crm: 'doppelt', auftraege: 'bestand', lager: 'listen', personal: 'urlaub' }; location.hash = m[g.getAttribute('data-go')] || 'module'; }
  });
  window.addEventListener('pex:xml', function (ev) { xmlId = ev.detail.id; if (xmlId && cur() !== 'erechnung') location.hash = 'erechnung'; else render(); });
  window.addEventListener('hashchange', function () { last = ''; if (cur() !== 'erechnung') xmlId = null; show = 'after'; render(); window.scrollTo(0, 0); });
  render();
})();
