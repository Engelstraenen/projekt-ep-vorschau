/* Gemeinsame Bausteine (HTML) für alle Versionen. Gestaltung macht jede Version selbst. */
(function () {
  'use strict';
  var P = window.PEX, f = P.fmt, e = f.esc;
  var ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
    handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2 2 0 0 0-2.8 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a3.9 3.9 0 0 1 5-.4l.5.3a2 2 0 0 0 1.6.3L21 6"/><path d="m21 3 1 10h-2"/><path d="M3 3 2 13l6.5 6.5a1.4 1.4 0 0 0 2-2"/><path d="M3 4h8"/>',
    file: '<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
    truck: '<path d="M2 6h11v10H2z"/><path d="M13 9h4.5L21 12.5V16h-8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5.5 5h13L21 13v6H3v-6z"/>',
    receipt: '<path d="M5 3h14v18l-2.3-1.5L14.3 21 12 19.5 9.7 21l-2.4-1.5L5 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    check: '<path d="M4 12.5 9 17.5 20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9h18M3 14.5h18M9 4v16M15 4v16"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    euro: '<path d="M18 6.5A7 7 0 1 0 18 17.5"/><path d="M4 10h9M4 14h9"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>'
  };
  function icon(n, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[n] || '') + '</svg>'; }
  function fl(k) { return P.s.flash.indexOf(k) >= 0 ? ' is-flash' : ''; }
  function btn(act, id, label, cls, arg) { return '<button type="button" class="btn ' + (cls || '') + '" data-act="' + act + '" data-id="' + e(id || '') + '"' + (arg != null ? ' data-arg="' + e(arg) + '"' : '') + '>' + label + '</button>'; }
  function badge(text, tone) { return '<span class="badge badge--' + tone + '">' + e(text) + '</span>'; }
  function itemsText(items) { return items.map(function (i) { var a = P.art(i.sku); return i.qty + ' × ' + (a ? a.name : i.sku); }).join(', '); }

  var V = {
    icon: icon, btn: btn, badge: badge, fl: fl,
    kpis: function () {
      var k = P.kpi();
      return [
        { id: 'op', label: 'Offene Posten', value: f.eur(k.opSum), sub: k.opCount + ' Rechnungen', tone: '', go: 'buchhaltung' },
        { id: 'over', label: 'Davon überfällig', value: f.eur(k.overSum), sub: k.unmahn ? k.unmahn + ' noch nicht gemahnt' : 'alle gemahnt', tone: k.unmahn ? 'bad' : 'ok', go: 'buchhaltung' },
        { id: 'pipe', label: 'Pipeline (netto)', value: f.eur(k.pipeSum), sub: k.pipeCount + ' offene Angebote', tone: '', go: 'crm' },
        { id: 'ord', label: 'Aufträge', value: k.ordersReady + ' lieferbereit', sub: k.ordersWait ? k.ordersWait + ' warten auf Ware' : 'keiner wartet', tone: k.ordersWait ? 'warn' : '', go: 'auftraege' },
        { id: 'low', label: 'Unter Mindestbestand', value: k.low + ' Artikel', sub: k.poOpen + (k.poOpen === 1 ? ' Bestellung' : ' Bestellungen') + ' unterwegs', tone: k.low ? 'warn' : 'ok', go: 'lager' },
        { id: 'cap', label: 'Schichten KW ' + P.s.kw, value: k.filled + ' / ' + k.slots + ' besetzt', sub: k.vconf ? k.vconf + ' Urlaubskonflikt' : 'kein Konflikt', tone: k.vconf || k.filled < k.slots ? 'warn' : 'ok', go: 'personal' }
      ];
    },
    kpiHtml: function (cls) {
      return V.kpis().map(function (x) {
        return '<button type="button" class="kpi ' + (cls || '') + ' kpi--' + (x.tone || 'plain') + '" data-go="' + x.go + '"><span class="kpi__label">' + e(x.label) + '</span><span class="kpi__value">' + e(x.value) + '</span><span class="kpi__sub">' + e(x.sub) + '</span></button>';
      }).join('');
    },
    offers: function (filter) {
      var list = P.s.offers.filter(function (o) { return !filter || filter(o); });
      if (!list.length) return '<p class="empty">Keine Angebote in dieser Ansicht.</p>';
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Angebot</th><th>Kunde</th><th>Positionen</th><th class="num">Wert netto</th><th>Phase</th><th></th></tr></thead><tbody>' +
        list.map(function (o) {
          var st = o.status === 'offen' ? badge(o.stage, 'info') : o.status === 'angenommen' ? badge('angenommen', 'ok') : badge('verloren', 'muted');
          var acts = o.status === 'offen' ? btn('acceptOffer', o.id, icon('check') + '<span>Annehmen</span>', 'btn--primary btn--sm') + btn('rejectOffer', o.id, 'Verloren', 'btn--ghost btn--sm') : '';
          return '<tr data-k="offer:' + o.id + '" class="' + fl('offer:' + o.id) + '"><td class="mono">' + o.id + '</td><td>' + e(P.kunde(o.kunde).name) + '</td><td class="wrap">' + e(itemsText(o.items)) + '</td><td class="num">' + f.eur(P.offerValue(o)) + '</td><td>' + st + '</td><td class="acts">' + acts + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    },
    pipeline: function () {
      return '<div class="pipe">' + P.stages.map(function (st) {
        var list = P.s.offers.filter(function (o) { return o.stage === st; });
        var sum = list.reduce(function (s, o) { return s + P.offerValue(o); }, 0);
        return '<section class="pipe__col"><header class="pipe__head"><span>' + st + '</span><span class="pipe__sum">' + f.eur(sum) + '</span></header>' +
          (list.length ? list.map(function (o) {
            var idx = P.stages.indexOf(st), nextSt = P.stages[idx + 1];
            var acts = o.status === 'offen' ? (st === 'Verhandlung' || st === 'Angebot' ? btn('acceptOffer', o.id, 'Annehmen', 'btn--primary btn--sm') : '') + (st === 'Anfrage' || st === 'Angebot' ? btn('moveStage', o.id, 'Weiter', 'btn--ghost btn--sm', st === 'Anfrage' ? 'Angebot' : 'Verhandlung') : '') : '';
            return '<article class="pipe__card' + fl('offer:' + o.id) + '" data-k="offer:' + o.id + '"><div class="pipe__id mono">' + o.id + '</div><div class="pipe__name">' + e(P.kunde(o.kunde).name) + '</div><div class="pipe__val">' + f.eur(P.offerValue(o)) + '</div>' + (acts ? '<div class="pipe__acts">' + acts + '</div>' : '') + '</article>';
          }).join('') : '<p class="empty empty--sm">leer</p>') + '</section>';
      }).join('') + '</div>';
    },
    customers: function () {
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nr.</th><th>Kunde</th><th>Ort</th><th>Ansprechpartner</th><th class="num">Offene Posten</th></tr></thead><tbody>' +
        P.s.customers.map(function (c) {
          var op = P.s.invoices.filter(function (i) { return i.kunde === c.id && i.status === 'offen'; }).reduce(function (s, i) { return s + P.brutto(i.netto); }, 0);
          return '<tr><td class="mono">' + c.id + '</td><td>' + e(c.name) + '</td><td>' + e(c.city) + '</td><td>' + e(c.contact) + '<div class="muted small">' + e(c.mail) + '</div></td><td class="num">' + (op ? f.eur(op) : '–') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    },
    orders: function () {
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Auftrag</th><th>Kunde</th><th>Reservierung</th><th>Status</th><th></th></tr></thead><tbody>' +
        P.s.orders.map(function (o) {
          var st = P.orderStatus(o);
          var tone = st === 'geliefert' ? 'muted' : st === 'lieferbereit' ? 'ok' : 'warn';
          var res = o.items.map(function (i) { var a = P.art(i.sku); return '<div class="resline"><span>' + e(a.name) + '</span><span class="mono ' + (i.res < i.qty ? 'warn-t' : '') + '">' + i.res + '/' + i.qty + '</span></div>'; }).join('');
          var inv = P.s.invoices.filter(function (x) { return x.order === o.id; })[0];
          var acts = st === 'lieferbereit' ? btn('deliver', o.id, icon('truck') + '<span>Liefern</span>', 'btn--primary btn--sm') : st === 'geliefert' && inv ? '<span class="muted small">' + icon('link') + ' ' + inv.id + '</span>' : '<span class="muted small">wartet auf Wareneingang</span>';
          return '<tr data-k="order:' + o.id + '" class="' + fl('order:' + o.id) + '"><td class="mono">' + o.id + '<div class="muted small">aus ' + o.offer + '</div></td><td>' + e(P.kunde(o.kunde).name) + '</td><td class="res">' + res + '</td><td>' + badge(st, tone) + '</td><td class="acts">' + acts + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    },
    articles: function () {
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Artikel</th><th>Lager</th><th class="num">Bestand</th><th class="num">Reserviert</th><th class="num">Frei</th><th>Mindest</th></tr></thead><tbody>' +
        P.s.articles.map(function (a) {
          var fr = P.frei(a), low = fr < a.min, pct = Math.max(0, Math.min(100, Math.round(fr / Math.max(a.min * 2, 1) * 100)));
          return '<tr data-k="art:' + a.sku + '" class="' + fl('art:' + a.sku) + '"><td><span class="mono">' + a.sku + '</span> ' + e(a.name) + '</td><td>' + a.lager + '</td><td class="num">' + f.num(a.bestand) + '</td><td class="num">' + f.num(a.reserviert) + '</td><td class="num ' + (low ? 'warn-t' : '') + '"><strong>' + f.num(fr) + '</strong></td><td><div class="meter' + (low ? ' meter--low' : '') + '" title="frei im Verhältnis zum Mindestbestand"><i style="width:' + pct + '%"></i></div><span class="muted small">min. ' + a.min + '</span></td></tr>';
        }).join('') + '</tbody></table></div>';
    },
    purchases: function () {
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bestellung</th><th>Artikel</th><th>Lieferant</th><th>Erwartet</th><th>Status</th><th></th></tr></thead><tbody>' +
        P.s.purchases.map(function (p) {
          var a = P.art(p.sku);
          return '<tr data-k="po:' + p.id + '" class="' + fl('po:' + p.id) + '"><td class="mono">' + p.id + (p.fuer ? '<div class="muted small">für ' + p.fuer + '</div>' : '') + '</td><td>' + p.qty + ' × ' + e(a.name) + '</td><td>' + e(p.lieferant) + '</td><td>' + f.date(p.eta) + '</td><td>' + badge(p.status, p.status === 'bestellt' ? 'info' : 'muted') + '</td><td class="acts">' + (p.status === 'bestellt' ? btn('receive', p.id, icon('inbox') + '<span>Wareneingang buchen</span>', 'btn--primary btn--sm') : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    },
    invoices: function () {
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Rechnung</th><th>Kunde</th><th class="num">Brutto</th><th>Fällig</th><th>Mahnstufe</th><th>Status</th><th></th></tr></thead><tbody>' +
        P.s.invoices.map(function (i) {
          var d = P.overdueDays(i), open = i.status === 'offen', need = open && P.levelFor(d) > i.mahn;
          var due = f.date(i.faellig) + (open && d > 0 ? '<div class="bad-t small">' + d + ' Tage überfällig</div>' : '');
          var mahn = open ? (i.mahn ? badge('Stufe ' + i.mahn, i.mahn >= 2 ? 'bad' : 'warn') : need ? badge('fehlt', 'bad') : '–') : '–';
          return '<tr data-k="inv:' + i.id + '" class="' + fl('inv:' + i.id) + '"><td class="mono">' + i.id + '<div class="muted small">zu ' + i.order + '</div></td><td>' + e(P.kunde(i.kunde).name) + '</td><td class="num">' + f.eur(P.brutto(i.netto)) + '</td><td>' + due + '</td><td>' + mahn + '</td><td>' + badge(i.status, open ? (d > 0 ? 'bad' : 'info') : 'ok') + '</td><td class="acts">' + (open ? btn('pay', i.id, icon('euro') + '<span>Zahlung buchen</span>', 'btn--ghost btn--sm') : '') + (i.eout ? '<button type="button" class="btn btn--ghost btn--sm" data-xml="' + i.id + '">' + icon('file') + '<span>XML ansehen</span></button>' : btn('eiOut', i.id, icon('file') + '<span>E-Rechnung erzeugen</span>', 'btn--ghost btn--sm')) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    },
    employees: function () {
      return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mitarbeiter</th><th>Abteilung</th><th class="num">Ist / Soll KW</th><th>Saldo</th><th></th></tr></thead><tbody>' +
        P.s.employees.map(function (m) {
          var ist = P.s.hours[m.id], diff = ist - m.soll, here = !!P.s.present[m.id];
          return '<tr data-k="emp:' + m.id + '" class="' + fl('emp:' + m.id) + '"><td>' + e(m.name) + '<div class="muted small">' + e(m.role) + '</div></td><td>' + e(m.dept) + '</td><td class="num">' + f.h(ist) + ' / ' + m.soll + ' h</td><td>' + (diff > 0 ? badge('+' + f.h(diff) + ' Überstunden', 'warn') : badge(f.h(diff), 'muted')) + '</td><td class="acts">' + btn('clock', m.id, icon('clock') + '<span>' + (here ? 'Gehen' : 'Kommen') + '</span>', here ? 'btn--primary btn--sm' : 'btn--ghost btn--sm') + (here ? '<span class="dot-live" title="anwesend"></span>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    },
    shifts: function () {
      var s = P.s;
      return '<div class="tbl-wrap"><table class="tbl tbl--grid"><thead><tr><th>Schicht (Lager)</th>' + s.week.map(function (d) { return '<th>' + f.dshort(d) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        ['Früh', 'Spät'].map(function (sh) {
          return '<tr><th scope="row">' + sh + '<div class="muted small">' + (sh === 'Früh' ? '6–14 Uhr' : '14–22 Uhr') + ', min. 2</div></th>' + s.week.map(function (d) {
            var l = s.shifts[d][sh], pend = s.vacations.filter(function (v) { return v.status === 'beantragt' && d >= v.von && d <= v.bis && l.indexOf(v.emp) >= 0; });
            var cls = l.length < 2 ? 'cell--bad' : pend.length ? 'cell--warn' : '';
            return '<td data-k="shift:' + d + ':' + sh + '" class="cell ' + cls + fl('shift:' + d + ':' + sh) + '">' + l.map(function (id) { var nm = P.emp(id).name.split(' '); var p = pend.some(function (v) { return v.emp === id; }); return '<span class="chip' + (p ? ' chip--warn' : '') + (id === 'ma10' ? ' chip--new' : '') + '">' + e(nm[0] + ' ' + nm[1][0] + '.') + '</span>'; }).join('') + (l.length < 2 ? '<span class="chip chip--bad">fehlt</span>' : '') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    },
    vacations: function () {
      return '<div class="vac">' + P.s.vacations.map(function (v) {
        var m = P.emp(v.emp), c = v.status === 'beantragt' ? P.conflicts(v) : [];
        var info = c.length ? '<p class="vac__warn">' + icon('alert') + '<span>Kollision: ' + c.map(function (x) { return x.shift + 'schicht ' + f.dshort(x.day) + ' wäre nur mit ' + x.rest + ' Person besetzt'; }).join('; ') + '. Vorschlag: Springer ' + e(P.emp('ma10').name) + '.</span></p>' : v.status === 'beantragt' ? '<p class="vac__ok">' + icon('check') + '<span>Keine Kollision mit dem Schichtplan.</span></p>' : '';
        var acts = v.status === 'beantragt' ? (c.length ? btn('approveVacation', v.id, 'Genehmigen + Springer einplanen', 'btn--primary btn--sm', '1') + btn('approveVacation', v.id, 'Ohne Ersatz', 'btn--ghost btn--sm', '') : btn('approveVacation', v.id, 'Genehmigen', 'btn--primary btn--sm', '')) + btn('rejectVacation', v.id, 'Ablehnen', 'btn--ghost btn--sm') : badge(v.status, v.status === 'genehmigt' ? 'ok' : 'muted');
        return '<article class="vac__item' + fl('vac:' + v.id) + '" data-k="vac:' + v.id + '"><div class="vac__head"><strong>' + e(m.name) + '</strong><span class="muted small">' + e(m.dept) + ' · ' + f.dshort(v.von) + ' bis ' + f.dshort(v.bis) + '</span></div>' + info + '<div class="vac__acts">' + acts + '</div></article>';
      }).join('') + '</div>';
    },
    log: function (n) {
      return '<ol class="log">' + P.s.log.slice(0, n || 12).map(function (l, i) { return '<li class="log__item' + (i === 0 && Date.now() - l.t < 4000 ? ' is-new' : '') + '"><span class="log__mod log__mod--' + l.m.toLowerCase().replace(/[^a-z]/g, '') + '">' + e(l.m) + '</span><span class="log__text">' + e(l.text) + '</span><time>' + f.time(l.t) + '</time></li>'; }).join('') + '</ol>';
    },
    excelFile: function (file) {
      return '<figure class="xl"><figcaption class="xl__bar"><span class="xl__name">' + icon('table') + e(file.name) + '</span><span class="xl__meta">' + e(file.by) + ', ' + e(file.when) + '</span></figcaption><table class="xl__grid"><thead><tr><th></th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>' +
        file.rows.map(function (r, i) { return '<tr><th>' + (i + 1) + '</th>' + r.map(function (c) { return '<td' + (/\?|fehlt|doppelt/.test(c) ? ' class="xl__err"' : '') + '>' + e(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></figure>';
    },
    excel: function () { return '<div class="xl-wall">' + P.excel.files.map(V.excelFile).join('') + '</div>'; },
    flowSteps: function () {
      var s = P.s, k = P.kpi();
      var lastOrder = s.orders[0], lastInv = s.invoices[0];
      return [
        { id: 'crm', label: 'Angebot', icon: 'handshake', val: k.pipeCount + ' offen' },
        { id: 'auftraege', label: 'Auftrag', icon: 'file', val: k.ordersReady + ' lieferbereit' },
        { id: 'lager', label: 'Lager', icon: 'box', val: k.low + ' knapp' },
        { id: 'buchhaltung', label: 'Rechnung', icon: 'receipt', val: k.opCount + ' offen' },
        { id: 'personal', label: 'Personal', icon: 'users', val: k.filled + '/' + k.slots + ' Schichten' }
      ];
    }
  };


  var ROOMS = window.PEX_ROOMS || '../';
  V.rooms = {
    stadt: { label: '3D-Stadt', href: ROOMS + 'paketstadt3d/?style=A' },
    lager: { label: 'Lager (bestehend)', href: ROOMS + 'paketstadt/' },
    shop: { label: 'Shop-Raum (bestehend)', href: ROOMS + 'shop-raum/?style=A' },
    personal: { label: 'Personal (bestehend)', href: ROOMS + 'personal/' },
    bots: { label: 'Bots (bestehend)', href: ROOMS + 'bots/' },
    social: { label: 'Social (bestehend)', href: ROOMS + 'social/' },
    cockpit: { label: 'V1 Cockpit', href: ROOMS + 'business-v1/#uebersicht' },
    belegfluss: { label: 'V2 Belegfluss', href: ROOMS + 'business-v2/' },
    vergleich: { label: 'V3 Vorher/Nachher', href: ROOMS + 'business-v3/' }
  };
  V.roomLink = function (k, txt) { var r = V.rooms[k]; return '<a class="roomlink" href="' + r.href + '">' + icon('link') + '<span>' + (txt || r.label) + '</span></a>'; };
  V.pitch = function () {
    return '<ul class="pitch"><li>' + icon('spark') + '<span><b>Grobes Beispiel.</b> Nicht alles, was Ihre Firma braucht, ist drin, aber so geht es.</span></li><li>' + icon('grid') + '<span><b>Design anpassbar.</b> Farben, Logo, Aufbau nach Ihrem Haus.</span></li><li>' + icon('users') + '<span><b>Kunden können rein.</b> Eigenes Kundenportal mit Aufträgen und Rechnungen.</span></li><li>' + icon('euro') + '<span><b>Auswertungen einbaubar.</b> Kalkulation, Preise, Statistiken.</span></li></ul>';
  };
  V.finanzen = function () {
    var F = P.fin(), g = F.guv;
    var k = [
      ['Liquidität (Bank + Kasse)', f.eur(F.liquid), 'Beispielkonten'],
      ['Offene Forderungen', f.eur(F.forderSum), F.forderCount + ' Ausgangsrechnungen'],
      ['Offene Verbindlichkeiten', f.eur(F.verbSum), F.verbCount + ' Eingangsrechnungen'],
      ['Ergebnis Monat', f.eur(g.ergebnis), (g.ergebnis >= F.ergV ? '+' : '') + f.eur(g.ergebnis - F.ergV) + ' zum Vormonat']
    ].map(function (x) { return '<div class="kpi kpi--plain"><span class="kpi__label">' + x[0] + '</span><span class="kpi__value">' + x[1] + '</span><span class="kpi__sub">' + x[2] + '</span></div>'; }).join('');
    var max = Math.max.apply(null, F.vorschau.map(function (v) { return v.v; }).concat([F.liquid]));
    var vors = '<div class="fbars">' + [{ d: 'heute', v: F.liquid }].concat(F.vorschau.map(function (v) { return { d: v.d + ' Tage', v: v.v }; })).map(function (b) { return '<div class="fbar"><i style="height:' + Math.max(6, Math.round(b.v / max * 100)) + '%"></i><b>' + f.eur(b.v).replace(/,\d\d\s€/, ' €') + '</b><span>' + b.d + '</span></div>'; }).join('') + '</div><p class="muted small">Vorschau aus offenen Posten, fälligen Eingangsrechnungen, Löhnen (aus dem DATEV-Lohnexport im Personal) und Shop-Umsatz im Schnitt. Beispielrechnung.</p>';
    var guv = '<table class="tbl tbl--guv"><tbody>' + [['Erlöse', g.erloese, 1], ['Wareneinsatz', -g.wareneinsatz], ['Personal (Lohn & DATEV)', -g.personal], ['Übrige Kosten', -g.sonstige], ['Ergebnis', g.ergebnis, 1]].map(function (r) { return '<tr' + (r[0] === 'Ergebnis' ? ' class="sum"' : '') + '><td>' + r[0] + '</td><td class="num">' + f.eur(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
    var pay = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Eingangsrechnung</th><th>Lieferant</th><th class="num">Brutto</th><th>Fällig</th><th>Skonto</th><th></th></tr></thead><tbody>' + P.s.fin.payables.map(function (p) { var sk = p.skonto && p.status === 'offen' ? (p.skonto >= P.s.created ? badge(p.skontoPct + ' % bis ' + f.date(p.skonto), 'warn') : badge('verpasst', 'muted')) : '–'; return '<tr data-k="pay:' + p.id + '" class="' + fl('pay:' + p.id) + '"><td class="mono">' + p.id + '<div class="muted small">' + e(p.quelle) + '</div></td><td>' + e(p.lieferant) + '</td><td class="num">' + f.eur(P.brutto(p.netto)) + '</td><td>' + f.date(p.faellig) + '</td><td>' + sk + '</td><td class="acts">' + (p.status === 'offen' ? btn('payBill', p.id, icon('euro') + '<span>Bezahlen</span>', 'btn--ghost btn--sm') : badge('bezahlt', 'ok')) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return { kpis: k, vorschau: vors, guv: guv, payables: pay };
  };
  V.datevButton = function () { return '<button type="button" class="btn btn--sm" data-datev>' + icon('file') + '<span>DATEV-Export (Beispiel) herunterladen</span></button>'; };
  V.einbox = function (flt) {
    return '<div class="ei">' + P.s.einbox.filter(flt || function () { return true; }).map(function (x) {
      var c = P.eiCheck(x), st = x.status;
      var tone = st === 'freigegeben' ? 'ok' : st === 'geprüft' ? 'info' : st === 'fehlerhaft' ? 'bad' : st === 'Rückfrage' ? 'muted' : 'warn';
      var checks = st === 'neu' ? '' : '<ul class="ei__checks">' + c.checks.map(function (k) { return '<li class="' + (k.ok ? 'ok' : 'bad') + '">' + icon(k.ok ? 'check' : 'x') + '<span>' + e(k.k) + '</span></li>'; }).join('') + '</ul>' + (x.fehler.length && st !== 'neu' ? '<p class="bad-t small">' + e(x.fehler.join(' · ')) + '</p>' : '');
      var acts = st === 'neu' ? btn('eiCheck', x.id, icon('check') + '<span>Prüfen</span>', 'btn--primary btn--sm') : st === 'geprüft' ? btn('eiApprove', x.id, icon('arrow') + '<span>Freigeben an Finanzen</span>', 'btn--primary btn--sm') : st === 'fehlerhaft' ? btn('eiReject', x.id, 'Rückfrage an Lieferant (Entwurf)', 'btn--ghost btn--sm') : '';
      return '<article class="ei__item' + fl('ei:' + x.id) + '" data-k="ei:' + x.id + '"><div class="ei__head"><strong>' + e(x.lieferant) + '</strong>' + badge(st, tone) + '</div><div class="muted small">' + e(x.format) + ' · Nr. ' + e(x.nr) + ' · ' + f.eur(P.brutto(x.netto)) + ' brutto' + (x.bestellung ? ' · zu ' + x.bestellung : '') + '</div>' + checks + (acts ? '<div class="vac__acts">' + acts + '</div>' : '') + '</article>';
    }).join('') + '</div>';
  };
  V.eNote = function () { return '<p class="enote">' + icon('alert') + '<span>Demo-Ablauf, keine Steuer- oder Rechtsberatung. Prüfregeln vereinfacht, angelehnt an EN 16931 (XRechnung, ZUGFeRD). Nichts wird versendet oder gebucht.</span></p>'; };
  V.xmlBox = function (id) { var inv = P.find('invoices', id); return inv ? '<figure class="xmlbox"><figcaption>' + icon('file') + 'E-Rechnung ' + inv.id + ' · XRechnung-Vorschau (Demo)<button type="button" class="btn btn--ghost btn--sm" data-xml-close>' + icon('x') + '</button></figcaption><pre>' + e(P.xmlFor(inv)) + '</pre></figure>' : ''; };
  V.kalk = function (oid) {
    var s = P.s, o = P.find('orders', oid) || P.find('offers', oid); if (!o) return '';
    var c = P.calc(o), v = c.vor, n = c.nach;
    function row(l, a, b, money, neg) { return '<tr><td>' + l + '</td><td class="num">' + (money ? f.eur(neg ? -a : a) : a) + '</td><td class="num">' + (b == null ? '<span class="muted">nach Lieferung</span>' : money ? f.eur(neg ? -b : b) : b) + '</td></tr>'; }
    var warn = n && n.dbPct < c.ziel;
    return '<div class="tbl-wrap"><table class="tbl tbl--kalk"><thead><tr><th>' + o.id + ' · ' + e(P.kunde(o.kunde).name) + '</th><th class="num">Vorkalkulation</th><th class="num">Nachkalkulation</th></tr></thead><tbody>' +
      row('Verkaufspreis netto' + (o.rabatt ? ' (' + o.rabatt + ' % Rabatt)' : ''), v.vk, n && n.vk, 1) + row('Material (EK aus Lager)', v.mat, n && n.mat, 1, 1) + row('Stunden (Soll / Ist aus Stempeluhr)', f.h(v.std), n && f.h(n.std)) + row('Lohnkosten ' + s.calc.stundensatz + ' €/h', v.lohn, n && n.lohn, 1, 1) + row('Fremdleistung (Logo-Stick extern)', v.fremd, n && n.fremd, 1, 1) + row('Gemeinkosten ' + s.calc.gkPct + ' %', v.gk, n && n.gk, 1, 1) +
      '<tr class="sum"><td>Deckungsbeitrag</td><td class="num">' + f.eur(v.db) + ' · ' + v.dbPct.toFixed(1).replace('.', ',') + ' %</td><td class="num ' + (warn ? 'bad-t' : '') + '">' + (n ? f.eur(n.db) + ' · ' + n.dbPct.toFixed(1).replace('.', ',') + ' %' : '–') + '</td></tr></tbody></table></div>' +
      (warn ? '<p class="kwarn">' + icon('alert') + '<span>Zielmarge ' + c.ziel + ' % gerissen: Besticken dauerte länger als geplant (Ist-Stunden aus der Stempeluhr). Vorschlag: Stickminuten im nächsten Angebot auf 8 erhöhen oder Rabatt senken.</span></p>' : n ? '<p class="kok">' + icon('check') + '<span>Zielmarge ' + c.ziel + ' % gehalten.</span></p>' : '');
  };
  V.margen = function () {
    var arts = P.s.articles.map(function (a) { return [a.name, (a.vk - a.ek) / a.vk * 100]; }).sort(function (x, y) { return y[1] - x[1]; });
    var bar = function (list, unit) { var m = Math.max.apply(null, list.map(function (x) { return x[1]; })); return '<div class="hbars">' + list.map(function (x) { return '<div class="hbar"><span>' + e(x[0]) + '</span><i><b style="width:' + Math.round(x[1] / m * 100) + '%"></b></i><em>' + x[1].toFixed(0) + unit + '</em></div>'; }).join('') + '</div>'; };
    var kan = [['Online-Shop', 46], ['B2B-Händler', 33], ['Social-Shop', 41], ['Kasse Laden', 51]];
    return { artikel: bar(arts, ' %'), kanal: bar(kan, ' %') };
  };
  V.preisSim = function (r) {
    var o = P.find('offers', 'AN-2026-118'), x = JSON.parse(JSON.stringify(o)); x.rabatt = r; x.status = 'offen';
    var c = P.calc(x).vor;
    return '<div class="sim"><label for="simR">Rabatt für Möbelhaus Brandt: <b>' + r + ' %</b></label><input id="simR" type="range" min="0" max="30" step="1" value="' + r + '" data-sim><div class="sim__out"><span>Verkaufspreis <b>' + f.eur(c.vk) + '</b></span><span>Deckungsbeitrag <b class="' + (c.dbPct < P.s.calc.zielDb ? 'bad-t' : 'ok-t') + '">' + f.eur(c.db) + ' · ' + c.dbPct.toFixed(1).replace('.', ',') + ' %</b></span><span>Zielmarge ' + P.s.calc.zielDb + ' % ' + (c.dbPct < P.s.calc.zielDb ? 'unterschritten' : 'gehalten') + '</span></div></div>';
  };
  V.portal = function (kid) {
    var k = P.kunde(kid), s = P.s;
    var ords = s.orders.filter(function (o) { return o.kunde === kid; }), invs = s.invoices.filter(function (i) { return i.kunde === kid; }), offs = s.offers.filter(function (o) { return o.kunde === kid && o.status === 'offen'; });
    return '<div class="portal"><div class="portal__bar"><span class="portal__logo">' + icon('box') + 'Paketstadt Kundenportal</span><span class="muted small">angemeldet als ' + e(k.contact) + ', ' + e(k.name) + ' (Demo-Login)</span></div>' +
      '<div class="portal__grid"><section><h3>Offene Angebote</h3>' + (offs.length ? offs.map(function (o) { return '<div class="pline"><span>' + o.id + '</span><b>' + f.eur(P.offerValue(o)) + '</b>' + btn('acceptOffer', o.id, 'Online annehmen', 'btn--primary btn--sm') + '</div>'; }).join('') : '<p class="empty">Keine offenen Angebote.</p>') + '</section>' +
      '<section><h3>Aufträge und Lieferstatus</h3>' + (ords.length ? ords.map(function (o) { var st = P.orderStatus(o), stop = null; (s.tours || []).forEach(function (t) { t.stops.forEach(function (x) { if (x.order === o.id && !x.vorab) stop = { s: x.status, t: t }; }); }); var lbl = st !== 'geliefert' ? (st === 'lieferbereit' ? 'wird gepackt' : 'Ware unterwegs') : stop && stop.s !== 'zugestellt' ? 'auf Tour ' + f.dshort(stop.t.datum) : 'zugestellt'; return '<div class="pline"><span>' + o.id + '</span>' + badge(lbl, lbl === 'zugestellt' ? 'ok' : 'info') + (stop && stop.s === 'zugestellt' ? '<span class="muted small">Zustellnachweis</span>' : '') + '</div>'; }).join('') : '<p class="empty">Noch keine Aufträge.</p>') + '</section>' +
      '<section><h3>Rechnungen</h3>' + (invs.length ? invs.map(function (i) { return '<div class="pline"><span>' + i.id + '</span><b>' + f.eur(P.brutto(i.netto)) + '</b>' + badge(i.status, i.status === 'offen' ? 'warn' : 'ok') + (i.eout ? '<button type="button" class="btn btn--ghost btn--sm" data-xml="' + i.id + '">E-Rechnung</button>' : '') + '</div>'; }).join('') : '<p class="empty">Keine Rechnungen.</p>') + '</section></div></div>';
  };
  V.TEASER = [
    { id: 'einkauf', title: 'Einkauf und Lieferanten', icon: 'truck', text: 'Offene Bestellungen, Lieferverzug, Lieferantenkarte mit Termintreue und Staffelpreisen. Unterdeckung im Lager wird zum Bestellvorschlag, die Eingangsrechnung landet im E-Rechnungsfach.', link: 'Heute schon: automatische Bestellung bei Fehlmenge, Wareneingang' },
    { id: 'crm', title: 'CRM und Angebotspipeline', icon: 'handshake', text: 'Pipeline von Neu bis Auftrag mit Wert, Wahrscheinlichkeit und Forecast. Quelle ist der Social-Lead oder das Bot-Gespräch, „in Auftrag übernehmen“ legt den Auftrag an.', link: 'Heute schon: Angebote annehmen, Pipeline-Phasen' },
    { id: 'produktion', title: 'Produktion (PPS/MES)', icon: 'grid', text: 'Fertigungsaufträge, Materialbereitstellung aus dem Lager, Kapazität je Arbeitsplatz, Ausschuss und eine OEE-Kachel. Fertigmeldung erhöht den Bestand.', link: 'Dockt an: Lager, Schichtplan, Nachkalkulation' },
    { id: 'projekte', title: 'Projektboard (HOLM)', icon: 'calendar', text: 'Aufträge in Phasen mit Team aus dem Personal, Material aus dem Lager, Stunden aus der Stempeluhr und Teilrechnung in Finanzen und E-Rechnung.', link: 'Dockt an: Personal, Kalkulation, E-Rechnung' },
    { id: 'fuhrpark', title: 'Fuhrpark und Touren', icon: 'truck', text: 'Tourenboard des Tages mit Fahrzeug, Fahrer aus dem Dienstplan, Stopps, ETA und Kosten je Tour. Fehlende Prüfungen erscheinen im Problemcenter.', link: 'Dockt an: Paket-Hub, Personal, Problemcenter' }
  ];
  V.teaser = function (id) { var t = V.TEASER.filter(function (x) { return x.id === id; })[0]; return t ? '<article class="teaser"><span class="teaser__tag">Teaser · im Ausbau</span><h3>' + icon(t.icon) + t.title + '</h3><p>' + e(t.text) + '</p><p class="muted small">' + e(t.link) + '</p></article>' : ''; };
  document.addEventListener('click', function (ev) {
    var d = ev.target.closest('[data-datev]');
    if (d) { var blob = new Blob(['\ufeff' + P.datevCsv()], { type: 'text/csv;charset=utf-8' }); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'DEMO_DATEV-Export_Paketstadt.csv'; document.body.appendChild(a); a.click(); a.remove(); P.s.log.unshift({ t: Date.now(), m: 'Finanzen', text: 'DATEV-Export (Beispiel) erzeugt, Übergabe an Steuerberatung wäre der nächste Schritt. Nichts gebucht.' }); window.dispatchEvent(new CustomEvent('pex:act', { detail: { act: 'datev' } })); return; }
    var x = ev.target.closest('[data-xml]'); if (x) { window.dispatchEvent(new CustomEvent('pex:xml', { detail: { id: x.getAttribute('data-xml') } })); return; }
    if (ev.target.closest('[data-xml-close]')) { window.dispatchEvent(new CustomEvent('pex:xml', { detail: { id: null } })); }
  });
  document.addEventListener('input', function (ev) { if (!ev.target.matches('[data-sim]')) return; var box = ev.target.closest('.sim'), tmp = document.createElement('div'); tmp.innerHTML = V.preisSim(+ev.target.value); box.querySelector('label').innerHTML = tmp.querySelector('label').innerHTML; box.querySelector('.sim__out').innerHTML = tmp.querySelector('.sim__out').innerHTML; });

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id'), arg = b.getAttribute('data-arg');
    if (a === 'reset') { P.act.reset(); window.dispatchEvent(new CustomEvent('pex:act', { detail: { act: a } })); return; }
    if (!P.act[a]) return;
    var res = P.act[a](id, arg === null ? undefined : (a === 'approveVacation' ? !!arg : arg));
    window.dispatchEvent(new CustomEvent('pex:act', { detail: { act: a, id: id, res: res } }));
  });
  window.PEXV = V;
})();
