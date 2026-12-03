(function () {
  'use strict';
  var P = window.PEX, V = window.PEXV, f = P.fmt, e = f.esc;
  var mode = 'system', tab = 'finanzen', open = null;
  (function () { var h = (location.hash || '').slice(1); if (h) tab = h; })();
  var TABS = [{ id: 'finanzen', label: 'Finanzen', icon: 'euro' }, { id: 'erechnung', label: 'E-Rechnung', icon: 'inbox' }, { id: 'kalkulation', label: 'Kalkulation', icon: 'spark' }, { id: 'crm', label: 'CRM & Pipeline', icon: 'handshake', neu: 1 }, { id: 'einkauf', label: 'Einkauf', icon: 'truck', neu: 1 }, { id: 'produktion', label: 'Produktion', icon: 'grid', neu: 1 }, { id: 'projekte', label: 'Projektboard', icon: 'calendar', neu: 1 }, { id: 'fuhrpark', label: 'Fuhrpark & Touren', icon: 'truck', neu: 1 }, { id: 'portal', label: 'Kundenportal', icon: 'link' }, { id: 'lager', label: 'Lagerbestand', icon: 'box' }, { id: 'personal', label: 'Personal & Schichten', icon: 'users' }, { id: 'zeit', label: 'Zeiterfassung', icon: 'clock' }, { id: 'verlauf', label: 'Verlauf', icon: 'clock' }, { id: 'ausbau', label: 'Automationen & Räume', icon: 'spark' }];

  function card(kind, id, top, name, meta, hint) {
    return '<button type="button" class="card' + V.fl(kind + ':' + id) + (hint ? ' card--hint' : '') + '" data-open="' + kind + ':' + id + '" data-k="' + kind + ':' + id + '"><span class="card__top"><span class="card__id">' + id + '</span>' + top + '</span><span class="card__name">' + e(name) + '</span><span class="card__meta">' + meta + '</span></button>';
  }
  function lane(icon, title, cards, n) { return '<section class="lane"><div class="lane__head">' + V.icon(icon) + title + '<span class="n">' + n + '</span></div>' + (cards || '<p class="empty empty--sm">leer</p>') + '</section>'; }
  function board() {
    var s = P.s;
    var offers = s.offers.filter(function (o) { return o.status === 'offen'; });
    var orders = s.orders.filter(function (o) { return o.status !== 'geliefert'; });
    var pos = s.purchases.filter(function (p) { return p.status === 'bestellt'; });
    var low = P.kpi().lowList;
    var invOpen = s.invoices.filter(function (i) { return i.status === 'offen'; });
    var paid = s.invoices.filter(function (i) { return i.status === 'bezahlt'; });
    var hintId = offers.some(function (o) { return o.id === 'AN-2026-118'; }) ? 'AN-2026-118' : null;
    var html = hintId ? '<p class="hintline">' + V.icon('arrow') + 'Start: Angebot AN-2026-118 antippen und annehmen.</p>' : '';
    html += '<div class="lanes">' +
      lane('handshake', 'Angebote', offers.map(function (o) { return card('offer', o.id, V.badge(o.stage, 'info'), P.kunde(o.kunde).name, f.eur(P.offerValue(o)) + ' netto', o.id === hintId); }).join(''), offers.length) +
      lane('file', 'Aufträge', orders.map(function (o) { var st = P.orderStatus(o); return card('order', o.id, V.badge(st, st === 'lieferbereit' ? 'ok' : 'warn'), P.kunde(o.kunde).name, 'aus ' + o.offer); }).join(''), orders.length) +
      lane('box', 'Lager & Einkauf', pos.map(function (p) { var a = P.art(p.sku); return card('po', p.id, V.badge('bestellt', 'info'), a.name, p.qty + ' Stk, erwartet ' + f.date(p.eta)); }).join('') + low.filter(function (a) { return !pos.some(function (p) { return p.sku === a.sku; }); }).map(function (a) { return card('art', a.sku, V.badge('knapp', 'warn'), a.name, P.frei(a) + ' frei, min. ' + a.min); }).join(''), pos.length + low.length) +
      lane('grid', 'Fertigung', s.prod.filter(function (x) { return x.status !== 'fertig'; }).map(function (x) { var m = P.faMaterial(x); return card('fa', x.id, V.badge(x.status === 'geplant' && !m ? 'Material fehlt' : x.status, x.status === 'läuft' ? 'info' : m ? 'ok' : 'warn'), x.text, x.qty + ' Stk. · ' + P.platzName(x.platz)); }).join(''), s.prod.filter(function (x) { return x.status !== 'fertig'; }).length) +
      lane('truck', 'Touren', s.tours.filter(function (t) { return t.status !== 'abgeschlossen'; }).map(function (t) { return card('tour', t.id, V.badge(t.status, t.status === 'unterwegs' ? 'info' : 'warn'), P.fleetName(t.fz) + ' · ' + P.emp(t.fahrer).name, t.stops.length + ' Stopps · ' + P.tourKm(t) + ' km'); }).join(''), s.tours.filter(function (t) { return t.status !== 'abgeschlossen'; }).length) +
      lane('inbox', 'E-Rechnung Eingang', s.einbox.filter(function (x) { return x.status !== 'freigegeben' && x.status !== 'Rückfrage'; }).map(function (x) { return card('ei', x.id, V.badge(x.status, x.status === 'fehlerhaft' ? 'bad' : x.status === 'geprüft' ? 'ok' : 'warn'), x.lieferant, x.format + ' · ' + f.eur(P.brutto(x.netto))); }).join(''), s.einbox.filter(function (x) { return x.status !== 'freigegeben' && x.status !== 'Rückfrage'; }).length) +
      lane('receipt', 'Offene Posten', (P.kpi().unmahn ? '<div class="lane__act">' + V.btn('dunning', '', V.icon('receipt') + '<span>Mahnlauf: ' + P.kpi().unmahn + ' fällig</span>', 'btn--primary btn--sm') + '</div>' : '') + invOpen.map(function (i) { var d = P.overdueDays(i); return card('inv', i.id, d > 0 ? V.badge(d + ' T. überfällig', 'bad') : V.badge('offen', 'info'), P.kunde(i.kunde).name, f.eur(P.brutto(i.netto)) + (i.mahn ? ' · Mahnstufe ' + i.mahn : '')); }).join(''), invOpen.length) +
      lane('check', 'Bezahlt', paid.map(function (i) { return card('inv', i.id, V.badge('bezahlt', 'ok'), P.kunde(i.kunde).name, f.eur(P.brutto(i.netto))); }).join(''), paid.length) +
      '</div>';
    return html;
  }
  function chaos() {
    return '<div class="chaos">' + P.excel.files.map(V.excelFile).join('') + '</div><div class="pnotes">' + P.problems.map(function (p) { return '<article class="pnote"><h2>' + V.icon('alert') + p.title + '</h2><p>' + e(p.vorher) + '</p><p class="fix">' + e(p.mit) + '</p></article>'; }).join('') + '</div>';
  }
  function moduleHtml() {
    if (mode === 'excel') {
      var map = { lager: [0, 1], personal: [3, 4], zeit: [3], crm: [2, 9], verlauf: [5], finanzen: [5], erechnung: [6], kalkulation: [7], portal: [2], einkauf: [8, 0], produktion: [10, 7], projekte: [11], fuhrpark: [12], ausbau: [8, 10, 12] };
      return '<div class="xl-wall">' + map[tab].map(function (i) { return V.excelFile(P.excel.files[i]); }).join('') + '</div>';
    }
    if (tab === 'finanzen') { var FV = V.finanzen(); return '<div class="kpi-row">' + FV.kpis + '</div><div class="two"><div><h2>Zahlungsvorschau 30 / 60 / 90 Tage</h2>' + FV.vorschau + '</div><div><h2>GuV-Lite, laufender Monat</h2>' + FV.guv + '<p>' + V.datevButton() + '</p></div></div><h2>Offene Posten</h2>' + V.invoices() + '<h2>Verbindlichkeiten</h2>' + FV.payables + '<p class="roomlinks">' + V.roomLink('shop', 'Aufträge im Shop-Raum zeigen') + V.roomLink('personal', 'Lohn im Personalsystem') + '</p>'; }
    if (tab === 'erechnung') return '<h2>Eingang</h2>' + V.einbox() + V.eNote() + '<h2>Ausgang aus dem Auftrag</h2>' + V.invoices();
    if (tab === 'kalkulation') { var o1 = P.s.orders.filter(function (o) { return o.offer === 'AN-2026-118'; })[0], M = V.margen(); return '<h2>Vor- und Nachkalkulation ' + (o1 ? o1.id : 'AN-2026-118') + '</h2>' + V.kalk(o1 ? o1.id : 'AN-2026-118') + '<div class="two"><div><h2>Preis-Auswertung: Rabatt</h2>' + V.preisSim(18) + '</div><div><h2>Marge nach Kanal</h2>' + M.kanal + '</div></div><h2>Rohertrag nach Artikel</h2>' + M.artikel; }
    if (tab === 'portal') return '<h2>Kundenportal-Ansicht · Möbelhaus Brandt</h2>' + V.portal('K-501') + '<p class="muted small">Demo-Login ohne echte Anmeldung. Im echten System sieht jeder Kunde nur seine Daten.</p>';
    if (tab === 'ausbau') { var AU = V.automationen(); return '<h2>Automationen zwischen den Räumen</h2>' + AU.kpis + AU.tabelle + '<h2>Alle Räume der Paketstadt</h2>' + V.roomGrid(); }
    if (tab === 'einkauf') { var EK = V.einkauf(); return EK.kpis + '<h2>Bestellvorschläge</h2>' + EK.vorschlag + '<h2>Bestellungen</h2>' + EK.bestellungen + '<h2>Lieferanten</h2>' + EK.lieferanten; }
    if (tab === 'produktion') { var PR = V.produktion(); return PR.kpis + '<h2>Fertigungsaufträge</h2>' + PR.auftraege + '<h2>Auslastung je Arbeitsplatz</h2>' + PR.plaetze; }
    if (tab === 'projekte') { var PJ = V.projekte(); return PJ.auswahl + PJ.kopf + PJ.board; }
    if (tab === 'fuhrpark') { var FP = V.fuhrpark(); return FP.kpis + '<h2>Touren</h2>' + FP.touren + '<h2>Fahrzeuge</h2>' + FP.flotte; }
    if (tab === 'lager') return '<h2>Artikel</h2>' + V.articles() + '<h2>Bestellungen</h2>' + V.purchases();
    if (tab === 'personal') return '<h2>Urlaubsanträge</h2>' + V.vacations() + '<h2>Schichtplan KW ' + P.s.kw + '</h2>' + V.shifts();
    if (tab === 'zeit') return V.employees();
    if (tab === 'crm') { var CR = V.crm(); return CR.kpis + '<h2>Pipeline</h2>' + V.pipeline() + '<div class="two"><div><h2>Nachfassen fällig</h2>' + CR.nachfassen + '</div><div><h2>Woher die Anfragen kommen</h2>' + CR.quellen + '</div></div><h2>Kundenwert</h2>' + CR.kundenwert; }
    return V.log(25);
  }
  function linksFor(kind, id) {
    var s = P.s, chain = [];
    var order = kind === 'order' ? P.find('orders', id) : kind === 'offer' ? s.orders.filter(function (o) { return o.offer === id; })[0] : kind === 'inv' ? P.find('orders', (P.find('invoices', id) || {}).order) : kind === 'po' ? P.find('orders', (P.find('purchases', id) || {}).fuer) : kind === 'fa' ? P.find('orders', (P.find('prod', id) || {}).order) : kind === 'tour' ? null : null;
    if (order) {
      if (P.find('offers', order.offer)) chain.push(['offer', order.offer]);
      chain.push(['order', order.id]);
      s.purchases.filter(function (p) { return p.fuer === order.id; }).forEach(function (p) { chain.push(['po', p.id]); });
      var fa0 = P.faFor(order.id); if (fa0) chain.push(['fa', fa0.id]);
      s.tours.forEach(function (t) { if (t.stops.some(function (x) { return x.order === order.id && !x.vorab; })) chain.push(['tour', t.id]); });
      s.invoices.filter(function (i) { return i.order === order.id; }).forEach(function (i) { chain.push(['inv', i.id]); });
    }
    if (chain.length < 2) return '';
    return '<div class="links"><span class="muted">Verknüpft:</span>' + chain.map(function (c, i) { return (i ? V.icon('arrow') : '') + '<button type="button" data-open="' + c[0] + ':' + c[1] + '">' + c[1] + '</button>'; }).join('') + '</div>';
  }
  function drawerHtml() {
    if (!open) return '';
    var p = open.split(':'), kind = p[0], id = p.slice(1).join(':'), s = P.s, h = '', note = window.__pexEffect || '';
    window.__pexEffect = '';
    var close = '<button type="button" class="btn btn--ghost btn--sm dr__close" data-close aria-label="Schließen">' + V.icon('x') + '</button>';
    if (kind === 'offer') {
      var o = P.find('offers', id);
      h = '<p class="dr__kind">Angebot · CRM</p><h2>' + o.id + '</h2><p class="dr__sub">' + e(P.kunde(o.kunde).name) + ' · ' + f.eur(P.offerValue(o)) + ' netto</p><ul class="lines">' + o.items.map(function (i) { var a = P.art(i.sku), fr = P.frei(a); return '<li><span>' + i.qty + ' × ' + e(a.name) + '</span><span class="chk ' + (o.status === 'offen' && fr < i.qty ? 'warn-t' : 'muted') + '">' + (o.status === 'offen' ? (fr < i.qty ? 'nur ' + fr + ' frei' : fr + ' frei') : '') + '</span></li>'; }).join('') + '</ul>' +
        (o.status === 'offen' ? '<div class="dr__acts">' + V.btn('acceptOffer', o.id, V.icon('check') + '<span>Angebot annehmen</span>', 'btn--primary') + V.btn('rejectOffer', o.id, 'Verloren', 'btn--ghost') + '</div><p class="muted small">Annehmen legt den Auftrag an, reserviert den freien Bestand und bestellt Fehlmengen automatisch nach.</p>' : '<p>' + V.badge(o.status, o.status === 'angenommen' ? 'ok' : 'muted') + '</p>');
    } else if (kind === 'order') {
      var od = P.find('orders', id), st = P.orderStatus(od);
      h = '<p class="dr__kind">Auftrag · Warenwirtschaft</p><h2>' + od.id + '</h2><p class="dr__sub">' + e(P.kunde(od.kunde).name) + ' · ' + V.badge(st, st === 'lieferbereit' ? 'ok' : st === 'geliefert' ? 'muted' : 'warn') + '</p><ul class="lines">' + od.items.map(function (i) { var a = P.art(i.sku); return '<li><span>' + i.qty + ' × ' + e(a.name) + '</span><span class="chk ' + (i.res < i.qty ? 'warn-t' : 'muted') + '">' + i.res + '/' + i.qty + ' reserviert</span></li>'; }).join('') + '</ul>' +
        (st === 'lieferbereit' ? '<div class="dr__acts">' + V.btn('deliver', od.id, V.icon('truck') + '<span>Lieferung buchen</span>', 'btn--primary') + '</div><p class="muted small">Bucht den Bestand aus und erzeugt die Rechnung als offenen Posten.</p>' : st !== 'geliefert' ? '<p class="muted small">Wartet auf Wareneingang. Sobald die Bestellung eintrifft, wird automatisch reserviert.</p>' : '');
    } else if (kind === 'po') {
      var po = P.find('purchases', id), a = P.art(po.sku);
      h = '<p class="dr__kind">Bestellung · Einkauf</p><h2>' + po.id + '</h2><p class="dr__sub">' + po.qty + ' × ' + e(a.name) + ' bei ' + e(po.lieferant) + '</p><ul class="lines"><li><span>Erwartet</span><span class="chk">' + f.date(po.eta) + '</span></li><li><span>Bestand jetzt</span><span class="chk">' + a.bestand + ' (' + P.frei(a) + ' frei)</span></li>' + (po.fuer ? '<li><span>Ausgelöst durch</span><span class="chk">' + po.fuer + '</span></li>' : '') + '</ul>' +
        (po.status === 'bestellt' ? '<div class="dr__acts">' + V.btn('receive', po.id, V.icon('inbox') + '<span>Wareneingang buchen</span>', 'btn--primary') + '</div>' : '<p>' + V.badge('eingegangen', 'muted') + '</p>');
    } else if (kind === 'fa') {
      var fa = P.find('prod', id), mt = P.faMaterial(fa);
      h = '<p class="dr__kind">Fertigungsauftrag · Produktion</p><h2>' + fa.id + '</h2><p class="dr__sub">' + e(fa.text) + ' · ' + fa.qty + ' Stk. · ' + e(P.platzName(fa.platz)) + '</p><ul class="lines"><li><span>Zu Auftrag</span><span class="chk">' + fa.order + '</span></li><li><span>Soll</span><span class="chk">' + f.h(fa.sollMin / 60) + '</span></li><li><span>Ist (Rückmeldung)</span><span class="chk">' + (fa.istMin ? f.h(fa.istMin / 60) : '–') + '</span></li><li><span>Material</span><span class="chk ' + (mt ? '' : 'warn-t') + '">' + (mt ? 'reserviert' : 'fehlt noch') + '</span></li></ul>' +
        (fa.status === 'geplant' ? (mt ? '<div class="dr__acts">' + V.btn('prodStart', fa.id, V.icon('arrow') + '<span>Fertigung starten</span>', 'btn--primary') + '</div>' : '<p class="muted small">Startet erst, wenn der Wareneingang das Material reserviert hat.</p>') : fa.status === 'läuft' ? '<div class="dr__acts">' + V.btn('prodDone', fa.id, V.icon('check') + '<span>Fertig melden</span>', 'btn--primary') + '</div>' : '<p>' + V.badge('fertig', 'muted') + '</p>');
    } else if (kind === 'tour') {
      h = '<p class="dr__kind">Tour · Fuhrpark</p>' + V.tourCard(P.find('tours', id));
    } else if (kind === 'art') {
      var ar = P.art(id);
      h = '<p class="dr__kind">Artikel · Lager ' + ar.lager + '</p><h2>' + e(ar.name) + '</h2><p class="dr__sub">' + ar.sku + '</p><ul class="lines"><li><span>Bestand</span><span class="chk">' + ar.bestand + '</span></li><li><span>Reserviert</span><span class="chk">' + ar.reserviert + '</span></li><li><span>Frei</span><span class="chk warn-t">' + P.frei(ar) + '</span></li><li><span>Mindestbestand</span><span class="chk">' + ar.min + '</span></li></ul>';
    } else if (kind === 'ei') {
      var ei = P.find('einbox', id), ck = P.eiCheck(ei);
      h = '<p class="dr__kind">E-Rechnung · Eingang</p><h2>' + e(ei.lieferant) + '</h2><p class="dr__sub">' + ei.format + ' · Nr. ' + ei.nr + ' · ' + f.eur(P.brutto(ei.netto)) + ' brutto</p>' + V.einbox(function (x) { return x.id === id; }) + V.eNote();
    } else if (kind === 'xml') {
      h = '<p class="dr__kind">E-Rechnung · Ausgang</p>' + V.xmlBox(id);
    } else if (kind === 'inv') {
      var iv = P.find('invoices', id), d = P.overdueDays(iv), need = iv.status === 'offen' && P.levelFor(d) > iv.mahn;
      h = '<p class="dr__kind">Rechnung · Buchhaltung</p><h2>' + iv.id + '</h2><p class="dr__sub">' + e(P.kunde(iv.kunde).name) + ' · ' + f.eur(P.brutto(iv.netto)) + ' brutto</p><ul class="lines"><li><span>Netto</span><span class="chk">' + f.eur(iv.netto) + '</span></li><li><span>Fällig</span><span class="chk ' + (d > 0 && iv.status === 'offen' ? 'bad-t' : '') + '">' + f.date(iv.faellig) + (d > 0 && iv.status === 'offen' ? ', ' + d + ' Tage drüber' : '') + '</span></li><li><span>Mahnstufe</span><span class="chk">' + (iv.mahn || '–') + (need ? ' (Mahnung fällig)' : '') + '</span></li></ul>' +
        (iv.status === 'offen' ? '<div class="dr__acts">' + (need ? V.btn('dunning', '', 'Mahnlauf starten', 'btn--primary') : '') + V.btn('pay', iv.id, V.icon('euro') + '<span>Zahlung buchen</span>', need ? 'btn--ghost' : 'btn--primary') + '</div>' : '') +
        '<div class="dr__acts">' + (iv.eout ? '<button type="button" class="btn btn--ghost" data-xml="' + iv.id + '">' + V.icon('file') + '<span>XML ansehen</span></button>' : V.btn('eiOut', iv.id, V.icon('file') + '<span>E-Rechnung erzeugen</span>', 'btn--ghost')) + '<button type="button" class="btn btn--ghost" data-tab="kalkulation" data-close>' + V.icon('spark') + '<span>Nachkalkulation</span></button></div>';
    }
    return close + '<div class="dr">' + h + note + linksFor(kind, id) + '</div>';
  }
  function effect(title, items) { return '<div class="effect"><strong>' + title + '</strong><ul>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>'; }

  function render() {
    document.getElementById('kpis').innerHTML = V.kpiHtml();
    var pi = document.getElementById('pitch'); if (!pi.innerHTML) pi.innerHTML = V.pitch();
    document.getElementById('rooms').innerHTML = '<span class="muted small">Räume:</span>' + ['stadt', 'cockpit', 'vergleich', 'lager', 'shop', 'personal', 'bots', 'social'].map(function (k) { return V.roomLink(k); }).join('');
    document.getElementById('board').innerHTML = mode === 'excel' ? chaos() : board();
    document.getElementById('tabs').innerHTML = TABS.map(function (t) { return '<button type="button" role="tab" data-tab="' + t.id + '" aria-selected="' + (t.id === tab) + '">' + V.icon(t.icon) + t.label + (t.neu ? '<span class="neu">neu</span>' : '') + '</button>'; }).join('');
    document.getElementById('module').innerHTML = moduleHtml();
    var dr = document.getElementById('drawer');
    dr.innerHTML = drawerHtml(); dr.classList.toggle('on', !!open); dr.setAttribute('aria-hidden', String(!open));
    document.getElementById('scrim').classList.toggle('on', !!open);
    ['excel', 'system'].forEach(function (x) { document.getElementById('mode-' + x).setAttribute('aria-selected', String(mode === x)); });
  }
  window.addEventListener('pex:act', function (ev) {
    var d = ev.detail, s = P.s;
    if (d.act === 'acceptOffer' && d.res) {
      var po = s.purchases.filter(function (p) { return p.fuer === d.res.id; })[0];
      window.__pexEffect = effect('Gerade automatisch passiert', ['Auftrag ' + d.res.id + ' aus dem Angebot erzeugt', 'Freier Bestand reserviert', po ? 'Fehlmenge erkannt, Bestellung ' + po.id + ' angelegt' : 'Alles vorrätig: lieferbereit']);
      open = 'order:' + d.res.id;
    } else if (d.act === 'receive') {
      var po2 = P.find('purchases', d.id);
      window.__pexEffect = effect('Wareneingang gebucht', ['Bestand erhöht', po2 && po2.fuer ? 'Auftrag ' + po2.fuer + ' nachreserviert' : 'Mindestbestand wieder aufgefüllt']);
      open = po2 && po2.fuer ? 'order:' + po2.fuer : open;
    } else if (d.act === 'deliver' && d.res) {
      window.__pexEffect = effect('Geliefert', ['Bestand ausgebucht', 'Rechnung ' + d.res.id + ' erstellt', 'Offener Posten bis ' + f.date(d.res.faellig)]);
      open = 'inv:' + d.res.id;
    } else if (d.act === 'eiOut' && d.res) { open = 'xml:' + d.res.id;
    } else if (d.act === 'eiCheck') { open = 'ei:' + d.id;
    } else if (d.act === 'eiApprove' && d.res) { window.__pexEffect = effect('Freigegeben', ['Abgleich mit Bestellung und Wareneingang ok', 'Verbindlichkeit ' + d.res.id + ' in den Finanzen', 'Skonto bis ' + f.date(d.res.skonto)]); open = 'ei:' + d.id;
    } else if (d.act === 'dunning') {
      window.__pexEffect = effect('Mahnlauf', [d.res ? d.res + ' Mahnung(en) erzeugt' : 'Nichts Neues fällig']);
    } else if (d.act === 'prodDone' && d.res) { window.__pexEffect = effect('Rückmeldung gebucht', ['Ist ' + f.h(d.res.istMin / 60) + ' statt ' + f.h(d.res.sollMin / 60), 'Nachkalkulation aktualisiert', 'Projektboard: Fertigung erledigt']); open = 'fa:' + d.id;
    } else if (d.act === 'prodStart') { open = 'fa:' + d.id;
    } else if (d.act === 'tourOptimize' || d.act === 'tourStart' || d.act === 'tourDone') { if (d.act === 'tourDone' && d.res) window.__pexEffect = effect('Tour abgeschlossen', [d.res.stops.length + ' Zustellnachweise im Kundenportal', 'Kilometer am Fahrzeug gebucht']); open = 'tour:' + d.id;
    } else if (d.act === 'reset') { open = null; }
    render();
  });
  document.addEventListener('click', function (ev) {
    var t;
    if ((t = ev.target.closest('[data-mode]'))) { mode = t.getAttribute('data-mode'); open = null; render(); return; }
    if ((t = ev.target.closest('[data-open]'))) { open = t.getAttribute('data-open'); render(); return; }
    if ((t = ev.target.closest('[data-tab]'))) { tab = t.getAttribute('data-tab'); open = null; render(); document.getElementById('tabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if ((t = ev.target.closest('[data-close]')) || ev.target.id === 'scrim') { open = null; render(); return; }
    if ((t = ev.target.closest('[data-go]'))) { var g = t.getAttribute('data-go'); var m = { buchhaltung: 'finanzen', erechnung: 'erechnung', kalkulation: 'kalkulation', crm: 'crm', auftraege: 'lager', lager: 'lager', personal: 'personal', einkauf: 'einkauf', produktion: 'produktion', projekte: 'projekte', fuhrpark: 'fuhrpark' }; tab = m[g] || 'lager'; open = null; render(); document.getElementById(g === 'buchhaltung' || g === 'crm' || g === 'auftraege' ? 'board' : 'tabs').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  window.addEventListener('pex:xml', function (ev) { open = ev.detail.id ? 'xml:' + ev.detail.id : null; render(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && open) { open = null; render(); } });
  window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (TABS.some(function (t) { return t.id === h; })) { tab = h; open = null; render(); document.getElementById('tabs').scrollIntoView({ block: 'start' }); } });
  if (!TABS.some(function (t) { return t.id === tab; })) tab = 'finanzen';
  P.on(function () { }); render();
  if (location.hash.length > 1) setTimeout(function () { document.getElementById('tabs').scrollIntoView({ block: 'start' }); }, 60);
})();
