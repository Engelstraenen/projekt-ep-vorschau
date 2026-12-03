/* PROJEKT EX Demo · Räume Einkauf, CRM-Pipeline, Produktion, Projektboard, Fuhrpark, Automationen.
   Gleiche Datenbasis wie alle anderen Räume (window.PEX). Beispieldaten. */
(function () {
  'use strict';
  var P = window.PEX, V = window.PEXV, f = P.fmt, e = f.esc, icon = V.icon, btn = V.btn, badge = V.badge, fl = V.fl;
  var BV = window.PEX_BV || '1', ROOMS = window.PEX_ROOMS || '../';
  function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function days(s) { var p = s.split('-'); return Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - today()) / 864e5); }
  function k4(list) { return '<div class="kpi-row">' + list.map(function (x) { return '<div class="kpi kpi--' + (x[3] || 'plain') + '"><span class="kpi__label">' + e(x[0]) + '</span><span class="kpi__value">' + e(x[1]) + '</span><span class="kpi__sub">' + e(x[2]) + '</span></div>'; }).join('') + '</div>'; }
  function tbl(head, rows) { return '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + head.map(function (h) { return '<th' + (h.charAt(0) === '#' ? ' class="num">' + h.slice(1) : '>' + h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function bar(pct, tone) { return '<span class="rbar' + (tone ? ' rbar--' + tone : '') + '"><b style="width:' + Math.max(3, Math.min(100, Math.round(pct))) + '%"></b></span>'; }

  /* ---------- Raumliste: jede Adresse an einer Stelle ---------- */
  var MOD = { einkauf: 1, crm: 1, produktion: 1, projekte: 1, fuhrpark: 1, automationen: 1, finanzen: 1, erechnung: 1, kalkulation: 1, lager: 1, auftraege: 1, personal: 1, portal: 1, uebersicht: 1 };
  V.href = function (id) {
    if (id === 'belegfluss') return BV === '2' ? '#' : ROOMS + 'business-v2/';
    if (id === 'vergleich') return BV === '3' ? '#start' : ROOMS + 'business-v3/';
    if (id === 'stadt') return ROOMS + 'paketstadt3d/?style=A';
    if (MOD[id]) return BV === '1' ? '#' + id : ROOMS + 'business-v1/#' + id;
    return '#';
  };
  V.cityHref = function (id) { return ROOMS + 'paketstadt3d/?style=A&raum=' + id; };
  V.ROOMLIST = [
    { id: 'finanzen', n: 'Finanz-Cockpit', ic: 'euro', d: 'Liquidität, offene Posten, GuV-Lite, DATEV-Export' },
    { id: 'erechnung', n: 'E-Rechnung', ic: 'inbox', d: 'Eingang prüfen und freigeben, XRechnung im Ausgang' },
    { id: 'kalkulation', n: 'Kalkulation', ic: 'spark', d: 'Vor- und Nachkalkulation, Deckungsbeitrag, Preis-Auswertung' },
    { id: 'einkauf', n: 'Einkauf & Lieferanten', ic: 'truck', d: 'Bestellvorschläge, Lieferverzug, Termintreue je Lieferant' },
    { id: 'crm', n: 'CRM & Angebotspipeline', ic: 'handshake', d: 'Pipeline mit Wahrscheinlichkeit, Wiedervorlagen, Kundenwert' },
    { id: 'produktion', n: 'Produktion (PPS/MES)', ic: 'grid', d: 'Fertigungsaufträge, Material-Check, Kapazität, Ist-Rückmeldung' },
    { id: 'projekte', n: 'Projektboard', ic: 'calendar', d: 'Großaufträge in Phasen, die sich selbst abhaken' },
    { id: 'fuhrpark', n: 'Fuhrpark & Touren', ic: 'truck', d: 'Touren aus Lieferungen, Route sortieren, Prüftermine' },
    { id: 'belegfluss', n: 'Belegfluss (V2)', ic: 'arrow', d: 'Jeder Beleg als Karte, vom Angebot bis zur Zahlung' },
    { id: 'vergleich', n: 'Vorher / Nachher (V3)', ic: 'table', d: 'Zwölf typische Probleme, jeweils mit Excel und mit System' },
    { id: 'automationen', n: 'Automationen', ic: 'link', d: 'Welche Regel wann was ausgelöst hat, quer durch die Stadt' }
  ];
  V.roomGrid = function (ids) {
    return '<div class="rgrid">' + V.ROOMLIST.filter(function (r) { return !ids || ids.indexOf(r.id) >= 0; }).map(function (r) {
      return '<article class="rcard"><h3>' + icon(r.ic) + e(r.n) + '</h3><p>' + e(r.d) + '</p><p class="rcard__l"><a class="roomlink" href="' + V.href(r.id) + '">' + icon('arrow') + '<span>Öffnen</span></a><a class="roomlink" href="' + V.cityHref(r.id) + '">' + icon('home') + '<span>In der 3D-Stadt</span></a></p></article>';
    }).join('') + '</div>';
  };
  V.goto = function (id, txt) { return '<a class="roomlink" href="' + V.href(id) + '">' + icon('arrow') + '<span>' + e(txt) + '</span></a>'; };

  /* ---------- Einkauf & Lieferanten ---------- */
  function dispoList() { return P.s.articles.filter(function (a) { return P.frei(a) < a.min && !P.s.purchases.some(function (p) { return p.sku === a.sku && p.status === 'bestellt'; }); }); }
  V.einkauf = function () {
    var s = P.s, open = s.purchases.filter(function (p) { return p.status === 'bestellt'; });
    var late = open.filter(function (p) { return days(p.eta) < 0; }), dl = dispoList();
    var tre = s.suppliers.reduce(function (a, x) { return a + x.treue; }, 0) / s.suppliers.length;
    var kp = k4([['Offene Bestellungen', open.length + '', open.reduce(function (a, p) { return a + p.qty; }, 0) + ' Teile unterwegs'], ['Lieferverzug', late.length + '', late.length ? late.map(function (p) { return p.id; }).join(', ') : 'alles im Plan', late.length ? 'bad' : 'ok'], ['Bestellvorschläge', dl.length + '', dl.length ? 'unter Mindestbestand' : 'alles gedeckt', dl.length ? 'warn' : 'ok'], ['Termintreue Ø', Math.round(tre) + ' %', s.suppliers.length + ' Lieferanten']]);
    var vor = dl.length ? '<ul class="rlist">' + dl.map(function (a) { var q = Math.ceil((a.min * 2 - P.frei(a)) / 10) * 10, lf = { jacken: 'Nordtex Bekleidung', hosen: 'Denimwerk Süd', schuhe: 'Schuhmanufaktur Weser' }[a.grp] || 'Nordtex Bekleidung', sp = P.supplier(lf); return '<li data-k="art:' + a.sku + '" class="' + fl('art:' + a.sku) + '"><span><b>' + e(a.name) + '</b><span class="muted small"> frei ' + P.frei(a) + ' von mindestens ' + a.min + '</span></span><span class="small">' + q + ' Stk. bei ' + e(lf) + (sp ? ', ' + sp.lz + ' Tage' : '') + '</span></li>'; }).join('') + '</ul><p style="margin:10px 0 0">' + btn('reorder', '', icon('check') + '<span>Bestellvorschläge übernehmen</span>', 'btn--primary btn--sm') + '</p>' : '<p class="empty">Keine Vorschläge. Alles ist gedeckt oder bereits bestellt.</p>';
    var rows = s.purchases.map(function (p) {
      var a = P.art(p.sku), d = days(p.eta), lateP = p.status === 'bestellt' && d < 0;
      var q = p.fuer ? 'Fehlmenge für ' + p.fuer : p.quelle === 'Bestellvorschlag' ? 'Bestellvorschlag' : 'Disposition';
      var acts = p.status === 'bestellt' ? btn('receive', p.id, icon('inbox') + '<span>Wareneingang</span>', 'btn--primary btn--sm') + (lateP && !p.erinnert ? btn('remind', p.id, 'Erinnern (Entwurf)', 'btn--ghost btn--sm') : '') : '';
      return '<tr data-k="po:' + p.id + '" class="' + fl('po:' + p.id) + '"><td class="mono">' + p.id + '<div class="muted small">' + e(q) + '</div></td><td>' + p.qty + ' × ' + e(a.name) + '</td><td>' + e(p.lieferant) + '</td><td>' + f.date(p.eta) + (lateP ? '<div class="bad-t small">' + (-d) + ' Tag(e) Verzug' + (p.erinnert ? ', erinnert' : '') + '</div>' : '') + '</td><td>' + badge(p.status, p.status === 'eingegangen' ? 'muted' : lateP ? 'bad' : 'info') + '</td><td class="acts">' + acts + '</td></tr>';
    });
    var sup = '<div class="rgrid">' + s.suppliers.map(function (x) {
      var op = s.purchases.filter(function (p) { return p.lieferant === x.name && p.status === 'bestellt'; }).length;
      var er = s.einbox.filter(function (i) { return i.lieferant === x.name; }).concat(s.fin.payables.filter(function (i) { return i.lieferant === x.name; }));
      return '<article class="rcard"><h3>' + icon('truck') + e(x.name) + '</h3><p class="muted small">' + e(x.ort) + ' · Lieferzeit ' + x.lz + ' Tage · Staffel: ' + e(x.staffel) + '</p><p class="rmeter"><span class="small">Termintreue ' + x.treue + ' %</span>' + bar(x.treue, x.treue < 85 ? 'warn' : '') + '</p><p class="small">' + op + ' offene Bestellung(en) · ' + er.length + ' Rechnung(en) im System</p><p class="muted small">' + e(x.note) + '</p></article>';
    }).join('') + '</div>';
    return { kpis: kp, vorschlag: vor, bestellungen: tbl(['Bestellung', 'Artikel', 'Lieferant', 'Erwartet', 'Status', ''], rows), lieferanten: sup };
  };

  /* ---------- CRM & Angebotspipeline ---------- */
  V.crm = function () {
    var s = P.s, W = P.weights, open = s.offers.filter(function (o) { return o.status === 'offen'; });
    var gew = open.reduce(function (a, o) { return a + P.offerValue(o) * W[o.stage] / 100; }, 0);
    var won = s.offers.filter(function (o) { return o.stage === 'Gewonnen'; }).length, lost = s.offers.filter(function (o) { return o.stage === 'Verloren'; }).length;
    var due = open.filter(function (o) { return o.stage !== 'Anfrage' && !o.nachgefasst && -days(o.datum) >= 1; });
    var kp = k4([['Pipeline gewichtet', f.eur(gew), open.length + ' offene Angebote'], ['Pipeline ungewichtet', f.eur(open.reduce(function (a, o) { return a + P.offerValue(o); }, 0)), 'Summe netto'], ['Gewinnquote', (won + lost ? Math.round(won / (won + lost) * 100) : 0) + ' %', won + ' gewonnen, ' + lost + ' verloren'], ['Nachfassen fällig', due.length + '', due.length ? 'Wiedervorlage anlegen' : 'alles nachgefasst', due.length ? 'warn' : 'ok']]);
    var fu = due.length ? '<ul class="rlist">' + due.map(function (o) { return '<li data-k="offer:' + o.id + '" class="' + fl('offer:' + o.id) + '"><span><b>' + o.id + '</b> ' + e(P.kunde(o.kunde).name) + '<span class="muted small"> · ' + o.stage + ' seit ' + (-days(o.datum)) + ' Tag(en) · ' + f.eur(P.offerValue(o)) + '</span></span>' + btn('followUp', o.id, icon('calendar') + '<span>Wiedervorlage</span>', 'btn--sm') + '</li>'; }).join('') + '</ul>' : '<p class="empty">Alle offenen Angebote sind nachgefasst.</p>';
    var src = {}; s.offers.forEach(function (o) { var q = o.quelle || 'sonstige'; src[q] = src[q] || [0, 0]; src[q][0]++; src[q][1] += P.offerValue(o); });
    var mx = Math.max.apply(null, Object.keys(src).map(function (k) { return src[k][1]; }));
    var quellen = '<div class="hbars">' + Object.keys(src).map(function (k) { return '<div class="hbar"><span>' + e(k) + '</span><i><b style="width:' + Math.round(src[k][1] / mx * 100) + '%"></b></i><em>' + src[k][0] + '×</em></div>'; }).join('') + '</div><p class="muted small">Leads aus Telefonbot und Social landen direkt als Anfrage in der Pipeline.</p>';
    var kw = tbl(['Kunde', '#Umsatz (Rechnungen)', '#Offen', 'Projekt', 'Phase'], s.customers.map(function (c) {
      var inv = s.invoices.filter(function (i) { return i.kunde === c.id; }), um = inv.reduce(function (a, i) { return a + i.netto; }, 0), op = inv.filter(function (i) { return i.status === 'offen'; }).reduce(function (a, i) { return a + P.brutto(i.netto); }, 0);
      var pr = s.projects.filter(function (p) { return p.kunde === c.id; })[0], of = s.offers.filter(function (o) { return o.kunde === c.id && o.status === 'offen'; })[0];
      return '<tr><td>' + e(c.name) + '<div class="muted small">' + e(c.city) + '</div></td><td class="num">' + (um ? f.eur(um) : '–') + '</td><td class="num">' + (op ? f.eur(op) : '–') + '</td><td>' + (pr ? '<a class="roomlink" href="' + V.href('projekte') + '">' + pr.id + '</a>' : '–') + '</td><td>' + (of ? badge(of.stage + ' · ' + W[of.stage] + ' %', 'info') : '–') + '</td></tr>';
    }));
    return { kpis: kp, nachfassen: fu, quellen: quellen, kundenwert: kw };
  };

  /* ---------- Produktion (PPS/MES) ---------- */
  V.produktion = function () {
    var s = P.s, st = P.prodStats(), lst = s.prod;
    var kp = k4([['Fertigungsaufträge offen', st.open + '', st.run + ' laufen gerade'], ['Auslastung Woche', Math.round(st.soll / st.cap * 100) + ' %', f.h(st.soll / 60) + ' von ' + f.h(st.cap / 60)], ['Material fehlt', st.blocked + '', st.blocked ? 'wartet auf Wareneingang' : 'alles bereitgestellt', st.blocked ? 'warn' : 'ok'], ['Ist zu Soll', st.eff ? Math.round(st.eff) + ' %' : '–', st.eff ? 'Leistungsgrad letzter Aufträge' : 'nach erster Rückmeldung', st.eff && st.eff < 90 ? 'warn' : 'plain']]);
    var rows = lst.map(function (fa) {
      var o = P.find('orders', fa.order), mat = P.faMaterial(fa);
      var acts = fa.status === 'geplant' ? (mat ? btn('prodStart', fa.id, icon('arrow') + '<span>Starten</span>', 'btn--primary btn--sm') : '<a class="small" href="' + V.href('einkauf') + '">wartet auf Ware</a>') : fa.status === 'läuft' ? btn('prodDone', fa.id, icon('check') + '<span>Fertig melden</span>', 'btn--primary btn--sm') : '<span class="muted small">' + icon('link') + ' in Nachkalkulation</span>';
      return '<tr data-k="fa:' + fa.id + '" class="' + fl('fa:' + fa.id) + '"><td class="mono">' + fa.id + '<div class="muted small">zu ' + fa.order + '</div></td><td>' + e(fa.text) + '<div class="muted small">' + fa.qty + ' Stk. · ' + e(P.emp(fa.who).name) + '</div></td><td>' + e(P.platzName(fa.platz)) + '</td><td class="num">' + f.h(fa.sollMin / 60) + '</td><td class="num">' + (fa.istMin ? '<span class="' + (fa.istMin > fa.sollMin * 1.1 ? 'bad-t' : '') + '">' + f.h(fa.istMin / 60) + '</span>' : '–') + '</td><td>' + (fa.status === 'fertig' ? badge('verbraucht', 'muted') : mat ? badge('reserviert', 'ok') : badge('fehlt', 'warn')) + '</td><td>' + badge(fa.status, fa.status === 'fertig' ? 'muted' : fa.status === 'läuft' ? 'info' : 'warn') + '</td><td class="acts">' + acts + '</td></tr>';
    });
    var pl = '<div class="hbars">' + s.platz.map(function (p) { var m = lst.filter(function (x) { return x.platz === p.id && x.status !== 'fertig'; }).reduce(function (a, x) { return a + x.sollMin; }, 0), pct = p.status === 'bereit' ? m / (p.capMin * 5) * 100 : 0; return '<div class="hbar"><span>' + e(p.name) + '</span><i><b style="width:' + Math.max(2, Math.round(pct)) + '%"></b></i><em>' + (p.status === 'bereit' ? Math.round(pct) + ' %' : 'Wartung') + '</em></div>'; }).join('') + '</div><p class="muted small">Kapazität aus dem Schichtplan, Ist-Zeiten aus der Rückmeldung am Arbeitsplatz (MES). Stickmaschine 2 ist in Wartung, das Problemcenter weiß davon.</p>';
    return { kpis: kp, auftraege: tbl(['Fertigungsauftrag', 'Arbeitsgang', 'Arbeitsplatz', '#Soll', '#Ist', 'Material', 'Status', ''], rows), plaetze: pl };
  };

  /* ---------- Projektboard (HOLM) ---------- */
  var curProj = 'PR-07';
  V.projekte = function () {
    var s = P.s, pr = P.find('projects', curProj) || s.projects[0], ps = P.projectSteps(pr);
    var sel = '<div class="pchips" role="group" aria-label="Projekt wählen">' + s.projects.map(function (x) { var q = P.projectSteps(x); return '<button type="button" class="pchip" data-proj="' + x.id + '" aria-pressed="' + (x.id === pr.id) + '"><b>' + x.id + '</b><span>' + e(x.name) + '</span>' + bar(q.pct) + '<em>' + q.pct + ' %</em></button>'; }).join('') + '</div>';
    var head = '<div class="phead"><div><h3>' + e(pr.name) + '</h3><p class="muted small">' + e(P.kunde(pr.kunde).name) + ' · Leitung ' + e(P.emp(pr.lead).name) + ' · Team: ' + pr.team.map(function (t) { return e(P.emp(t).name); }).join(', ') + '</p></div><div class="phead__k"><span>Fortschritt <b>' + ps.pct + ' %</b></span><span>Stunden <b class="' + (ps.hIst > pr.budgetH ? 'bad-t' : '') + '">' + f.h(ps.hIst) + ' / ' + pr.budgetH + ' h</b></span></div></div>';
    var cols = { offen: [], arbeit: [], erledigt: [] };
    ps.steps.forEach(function (x) { cols[x.col].push('<article class="kcard kcard--auto"><span class="kcard__tag">' + icon('link') + 'automatisch</span><b>' + e(x.k) + '</b>' + (x.info ? '<span class="muted small">' + e(x.info) + '</span>' : '') + '<a class="small" href="' + V.href(x.room) + '">Raum öffnen</a></article>'); });
    s.tasks.filter(function (t) { return t.pr === pr.id || (!t.pr && pr.id === 'PR-07'); }).forEach(function (t) { cols[t.col].push('<article class="kcard' + fl('task:' + t.id) + '" data-k="task:' + t.id + '"><span class="kcard__tag">' + (t.auto ? 'aus dem CRM' : 'Aufgabe') + ' · ' + e(P.emp(t.who).name) + '</span><b>' + e(t.t) + '</b>' + (t.col !== 'erledigt' ? btn('taskMove', t.id, t.col === 'offen' ? 'Beginnen' : 'Erledigt', 'btn--ghost btn--sm') : '') + '</article>'); });
    var board = '<div class="kanban">' + [['offen', 'Offen'], ['arbeit', 'In Arbeit'], ['erledigt', 'Erledigt']].map(function (c) { return '<section class="kcol"><header>' + c[1] + '<span>' + cols[c[0]].length + '</span></header>' + (cols[c[0]].join('') || '<p class="empty empty--sm">leer</p>') + '</section>'; }).join('') + '</div><p class="muted small">Gestrichelte Karten setzt das System selbst um, sobald Auftrag, Wareneingang, Fertigung, Tour und Rechnung durch sind. Niemand pflegt den Status von Hand.</p>';
    return { auswahl: sel, kopf: head, board: board };
  };
  document.addEventListener('click', function (ev) { var b = ev.target.closest('[data-proj]'); if (!b) return; curProj = b.getAttribute('data-proj'); window.dispatchEvent(new CustomEvent('pex:act', { detail: { act: 'view' } })); });

  /* ---------- Fuhrpark & Touren ---------- */
  function map(tr) {
    var G = P.geo, pts = [[0, 0]].concat(tr.stops.map(function (st) { return G[P.kunde(st.kunde).city] || [0, 0]; })).concat([[0, 0]]);
    var X = function (p) { return 96 + p[0] * 6.4; }, Y = function (p) { return 80 + p[1] * 5.5; };
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p).toFixed(0) + ' ' + Y(p).toFixed(0); }).join(' ');
    var lbl = Object.keys(G).map(function (c) { var p = G[c]; return '<g><circle cx="' + X(p) + '" cy="' + Y(p) + '" r="4" class="m-c"/><text x="' + (X(p) + 7) + '" y="' + (Y(p) + 4) + '">' + e(c) + '</text></g>'; }).join('');
    return '<svg class="tmap" viewBox="0 0 240 160" role="img" aria-label="Tourenkarte ' + tr.id + ' (Beispiel)"><path d="' + path + '" class="m-r"/>' + lbl + '<rect x="' + (X([0, 0]) - 6) + '" y="' + (Y([0, 0]) - 6) + '" width="12" height="12" rx="3" class="m-h"/><text x="' + (X([0, 0]) + 9) + '" y="' + (Y([0, 0]) - 6) + '">Paket-Hub</text></svg>';
  }
  V.tourCard = function (tr) {
      var c = P.tourCost(tr), fz = P.find('fleet', tr.fz), late = fz && days(fz.pruef) <= 14;
      var acts = tr.status === 'geplant' ? (!tr.opt && tr.stops.length > 1 ? btn('tourOptimize', tr.id, icon('spark') + '<span>Route sortieren</span>', 'btn--sm') : '') + (tr.stops.length ? btn('tourStart', tr.id, icon('truck') + '<span>Tour starten</span>', 'btn--primary btn--sm') : '') : tr.status === 'unterwegs' ? btn('tourDone', tr.id, icon('check') + '<span>Tour abschließen</span>', 'btn--primary btn--sm') : '';
      return '<article class="tour2' + fl('tour:' + tr.id) + '" data-k="tour:' + tr.id + '"><div class="tour2__l"><div class="ei__head"><strong>' + tr.id + ' · ' + f.dshort(tr.datum) + '</strong>' + badge(tr.status, tr.status === 'abgeschlossen' ? 'muted' : tr.status === 'unterwegs' ? 'info' : 'warn') + '</div><p class="muted small">' + e(P.fleetName(tr.fz)) + ' · ' + e(P.emp(tr.fahrer).name) + (late ? ' · <span class="warn-t">Prüfung fällig</span>' : '') + '</p><ol class="stops">' + tr.stops.map(function (st) { var k = P.kunde(st.kunde); return '<li><span><b>' + e(k.name) + '</b><span class="muted small"> ' + e(k.city) + ' · ' + e(st.art) + (st.order ? ' ' + st.order : '') + (st.vorab ? ' (wird gepackt)' : '') + '</span></span>' + badge(st.status, st.status === 'zugestellt' ? 'ok' : 'muted') + '</li>'; }).join('') + '</ol><p class="small">' + f.num(c.km) + ' km' + (tr.opt && tr.kmVorher ? ' <span class="ok-t">(vorher ' + f.num(tr.kmVorher) + ' km)</span>' : '') + ' · ca. ' + f.h(c.h) + ' · Kosten ' + f.eur(c.eur) + '</p>' + (acts ? '<div class="vac__acts">' + acts + '</div>' : '') + '</div>' + map(tr) + '</article>';
  };
  V.fuhrpark = function () {
    var s = P.s, plan = s.tours.filter(function (t) { return t.status !== 'abgeschlossen'; });
    var stops = plan.reduce(function (a, t) { return a + t.stops.length; }, 0), km = plan.reduce(function (a, t) { return a + P.tourKm(t); }, 0);
    var spar = s.tours.filter(function (t) { return t.opt && t.kmVorher; }).reduce(function (a, t) { return a + t.kmVorher - P.tourKm(t); }, 0);
    var hu = s.fleet.filter(function (v) { return days(v.pruef) <= 14; });
    var kp = k4([['Touren offen', plan.length + '', stops + ' Stopps'], ['Strecke geplant', f.num(km) + ' km', spar ? f.num(spar) + ' km durch Sortieren gespart' : 'Route noch nicht sortiert', spar ? 'ok' : 'plain'], ['Prüftermine', hu.length + ' fällig', hu.length ? hu.map(function (v) { return v.kz + ' in ' + days(v.pruef) + ' Tagen'; }).join(', ') : 'alles aktuell', hu.length ? 'warn' : 'ok'], ['Zustellnachweise', (s.auto.zustellung || 0) + '', 'im Kundenportal sichtbar']]);
    var tours = s.tours.map(V.tourCard).join('');
    var fleet = tbl(['Fahrzeug', 'Typ', '#km-Stand', 'Nächste Prüfung', 'Status'], s.fleet.map(function (v) { var d = days(v.pruef); return '<tr><td class="mono">' + e(v.kz) + '</td><td>' + e(v.typ) + '</td><td class="num">' + f.num(v.km) + '</td><td>' + f.date(v.pruef) + (d <= 14 ? '<div class="warn-t small">in ' + d + ' Tagen</div>' : '') + '</td><td>' + badge(v.status, v.status === 'bereit' ? 'ok' : 'info') + '</td></tr>'; }));
    return { kpis: kp, touren: tours, flotte: fleet };
  };

  /* ---------- Automationen ---------- */
  var RN = { crm: 'CRM', lager: 'Lager', einkauf: 'Einkauf', produktion: 'Produktion', kalkulation: 'Kalkulation', finanzen: 'Finanzen', erechnung: 'E-Rechnung', fuhrpark: 'Fuhrpark', personal: 'Personal', projekte: 'Projektboard' };
  V.automationen = function () {
    var s = P.s, last = s.lastAuto || [], sum = P.rules.reduce(function (a, r) { return a + (s.auto[r.k] || 0); }, 0);
    var rows = P.rules.map(function (r) { var l = last.filter(function (x) { return x.k === r.k; })[0]; return '<tr class="' + (l && Date.now() - l.t < 5000 ? 'is-flash' : '') + '"><td>' + e(r.t) + '</td><td><a class="roomlink" href="' + V.href(r.von) + '">' + RN[r.von] + '</a>' + icon('arrow') + '<a class="roomlink" href="' + V.href(r.nach) + '">' + RN[r.nach] + '</a></td><td class="num">' + (s.auto[r.k] || 0) + '</td><td>' + (l ? f.time(l.t) : '<span class="muted">–</span>') + '</td></tr>'; });
    return { sum: sum, kpis: k4([['Regeln aktiv', P.rules.length + '', 'verbinden ' + Object.keys(RN).length + ' Räume'], ['Heute ausgeführt', sum + '', 'ohne Abtippen, ohne Excel'], ['Zuletzt', last[0] ? f.time(last[0].t) + ' Uhr' : '–', last[0] ? P.rules.filter(function (r) { return r.k === last[0].k; })[0].t.split(' → ')[1] : 'in dieser Sitzung noch nichts'], ['Gespart (Beispiel)', Math.round(sum * 4) + ' Min.', 'ca. 4 Minuten je Vorgang']]), tabelle: tbl(['Regel', 'Von → Nach', '#Heute', 'Zuletzt'], rows) };
  };
})();
