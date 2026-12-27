/* PROJEKT EX · SYSTEME Business-Cockpit V2.0 Executive Hybrid – Interaktive Anwendung */
(function () {
  'use strict';
  const D = window.PEX_V2_DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const eur = (n) => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const eur0 = (n) => Math.round(Number(n || 0)).toLocaleString('de-DE') + ' €';

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    calc: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2"/>',
    truck: '<path d="M1 4h14v11H1zM15 8h4l3 3v4h-7V8z"/><circle cx="5.5" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/>',
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 12h11.2l2-8H6"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 14a5 5 0 0 1 4 5"/>',
    euro: '<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5M5 10h8M5 14h8"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
    store: '<path d="M3 9l2-5h14l2 5M4 9h16v11H4zM9 20v-6h6v6"/>',
    insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',
    deal: '<path d="M7 11l3 3 7-7"/><rect x="3" y="4" width="18" height="16" rx="2"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11 7.3M14 10a4 4 0 0 0-5.7 0L5.5 12.8a4 4 0 0 0 5.7 5.7L13 16.7"/>',
    board: '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="11" rx="1"/><rect x="17" y="4" width="4" height="14" rx="1"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    msg: '<path d="M4 5h16v11H8l-4 4z"/>'
  };
  const ico = (k) => '<svg class="i" viewBox="0 0 24 24">' + (ICONS[k] || ICONS.grid) + '</svg>';

  function freshState() {
    return {
      mod: 'fuhrpark',
      vehId: D.VEHICLES[0].id,
      vehTab: 'verschleiss',
      prodId: D.PRODUCTS[0].id,
      lagerZone: 'Alle',
      machId: D.MACHINES[0].id,
      supId: D.SUPPLIERS[0].id,
      invId: D.INVOICES[0].id,
      socialId: D.SOCIAL_POSTS[0].id,
      crmId: D.CRM_LEADS[0].id,
      orderId: D.ORDERS[0].id,
      ticketId: D.TICKETS[0].id,
      portalId: D.ORDERS[0].id,
      projId: D.PROJECTS[0].id,
      calc: { ek: 64, gk: 18.5, vk: 189 },
      vehicles: JSON.parse(JSON.stringify(D.VEHICLES)),
      products: JSON.parse(JSON.stringify(D.PRODUCTS)),
      machines: JSON.parse(JSON.stringify(D.MACHINES)),
      leaves: JSON.parse(JSON.stringify(D.LEAVE_REQUESTS)),
      invoices: JSON.parse(JSON.stringify(D.INVOICES)),
      crm: JSON.parse(JSON.stringify(D.CRM_LEADS)),
      tickets: JSON.parse(JSON.stringify(D.TICKETS)),
      projects: JSON.parse(JSON.stringify(D.PROJECTS)),
      automations: JSON.parse(JSON.stringify(D.AUTOMATIONS))
    };
  }

  let S = freshState();
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
  }

  function closeMobileNav() {
    $('#sidebar').classList.remove('open');
    $('#navBackdrop').classList.remove('open');
  }

  function setMod(id, pushHash = true) {
    const valid = D.NAV.some((n) => n.id === id) ? id : 'uebersicht';
    S.mod = valid;
    if (pushHash && location.hash !== '#' + valid) history.replaceState(null, '', '#' + valid);
    closeMobileNav();
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function badgeCount(id) {
    if (id === 'fuhrpark') return 1;
    if (id === 'lager') return S.products.filter((p) => p.stock < p.min).length;
    if (id === 'einkauf') return S.products.filter((p) => p.stock < p.min).length > 0 ? 1 : 0;
    if (id === 'produktion') return S.machines.filter((m) => m.tone === 'warn').length;
    if (id === 'finanzen') return S.invoices.filter((i) => i.status === 'Prüfung offen').length;
    if (id === 'erechnung') return S.invoices.filter((i) => i.status !== 'Bezahlt').length;
    if (id === 'service') return S.tickets.filter((t) => t.status !== 'Erledigt').length;
    return 0;
  }

  function renderNav() {
    let html = '';
    for (const n of D.NAV) {
      if (n.grp) html += '<div class="v2-grp">' + esc(n.grp) + '</div>';
      const b = badgeCount(n.id);
      html += '<button type="button" class="v2-ni' + (S.mod === n.id ? ' on' : '') + '" data-nav="' + n.id + '">' +
        ico(n.icon) + '<span>' + esc(n.label) + '</span>' + (b ? '<span class="b">' + b + '</span>' : '') + '</button>';
    }
    $('#navList').innerHTML = html;
  }

  function kpiHtml(items) {
    return items.map(([lbl, val, cls]) => '<div class="v2-kpi"><span>' + esc(lbl) + '</span><b class="' + (cls || '') + '">' + esc(val) + '</b></div>').join('');
  }

  /* ================= MODULE RENDERERS ================= */

  function viewFuhrpark() {
    const v = S.vehicles.find((x) => x.id === S.vehId) || S.vehicles[0];
    const metrics = v.metrics[S.vehTab] || v.metrics.verschleiss;
    const segs = Array.from({ length: 10 }, (_, i) => '<i class="' + (i < v.segs ? 'on' : '') + '"></i>').join('');

    const gpsNodes = v.gpsNodes.map((n) =>
      '<g><circle cx="' + n.x + '" cy="' + n.y + '" r="' + (n.cur ? 7 : 4.5) + '" fill="' + (n.cur ? '#1d6fe0' : '#ffffff') + '" stroke="' + (n.cur ? '#93c5fd' : '#1d6fe0') + '" stroke-width="2.5"/>' +
      '<text x="' + (n.x + 9) + '" y="' + (n.y + 4) + '" fill="#cbd5e1" font-size="10.5" font-weight="600">' + esc(n.lbl) + '</text></g>'
    ).join('');

    const listHtml = S.vehicles.map((x) =>
      '<button type="button" class="fp-item' + (x.id === v.id ? ' on' : '') + '" data-veh="' + x.id + '">' +
        '<div class="fp-item-img"><img src="' + x.thumb + '" alt="' + esc(x.plate + ' ' + x.type) + '" width="140" height="62"></div>' +
        '<div class="fp-item-top"><span>' + esc(x.plate) + '</span><span>' + x.loadPct + ' %</span></div>' +
        '<div class="fp-item-sub">' + esc(x.type) + ' · ' + esc(x.shortStatus) + '</div>' +
        '<div class="fp-item-bar"><i style="width:' + x.loadPct + '%"></i></div>' +
      '</button>'
    ).join('');

    const mHtml = metrics.map((m) =>
      '<div class="fp-mcard">' +
        '<div class="fp-mcard-top"><span>' + esc(m.k) + '</span><span class="dot dot-' + m.tone + '"></span></div>' +
        '<div class="fp-mcard-val">' + esc(m.v) + (m.u ? '<small>' + esc(m.u) + '</small>' : '') + '</div>' +
        '<div class="fp-mcard-sub">' + esc(m.sub) + '</div>' +
        '<div class="bar-track"><div class="bar-fill bar-' + m.tone + '" style="width:' + m.pct + '%"></div></div>' +
      '</div>'
    ).join('');

    const cargoHtml = v.cargo.map((c) =>
      '<div class="cargo-row">' +
        '<img src="' + c.img + '" alt="' + esc(c.title) + '" width="36" height="36">' +
        '<div class="cargo-row-txt"><b>' + esc(c.title) + '</b><span>' + esc(c.sub) + '</span></div>' +
        '<div class="cargo-row-qty"><b>' + esc(c.qty) + '</b><span>' + esc(c.wt) + '</span></div>' +
      '</div>'
    ).join('');

    return {
      kpis: [
        ['Eigene Flotte', S.vehicles.length + ' Fahrzeuge', ''],
        ['Strecke heute', '97 km', ''],
        ['Prüftermine', '1 fällig', 'warn'],
        ['Ø Kosten je km', '0,84 €', 'ok']
      ],
      html: '<div class="fp-work">' +
        '<div class="card fp-list">' +
          '<div class="fp-list-hd"><span>Fahrzeuge</span><span>' + S.vehicles.length + '</span></div>' +
          listHtml +
          '<p class="muted" style="margin-top:4px;font-size:11px">Klick zeigt Foto, Laderaum, Verschleiß und Live-GPS jedes eigenen Lieferwagens.</p>' +
        '</div>' +

        '<div class="fp-center">' +
          '<div class="card fp-hero">' +
            '<div class="fp-stage">' +
              '<div class="fp-badges">' +
                '<span class="fp-badge-id">' + esc(v.plate + ' · ' + v.type) + '</span>' +
                '<span class="fp-badge-chip"><i class="dot dot-' + v.statusTone + '"></i>' + esc(v.tourStarted ? 'Tour gestartet' : v.statusText) + '</span>' +
                '<span class="fp-badge-chip">' + esc(v.km) + '</span>' +
              '</div>' +
              '<div class="fp-loadbox">' +
                '<small>Laderaum</small>' +
                '<b>' + v.loadPct + ' % belegt</b>' +
                '<div class="free">' + (100 - v.loadPct) + ' % frei</div>' +
                '<div class="fp-segs">' + segs + '</div>' +
                '<div class="fp-loadmeta"><span>' + esc(v.volUsed + ' / ' + v.volMax) + '</span><span>' + v.weightKg + ' kg</span></div>' +
              '</div>' +
              '<img class="fp-stage-img" src="' + v.img + '" alt="' + esc(v.plate + ' ' + v.type) + '" width="440" height="222">' +
            '</div>' +
            '<div class="fp-tourbar">' +
              '<div><b>Tour ' + esc(v.tourId) + ' · ' + esc(v.tourDate) + ' · ' + v.stopsCount + ' Stopps</b>' +
              '<span>' + esc(v.routeShort) + ' · Kosten ' + esc(v.tourCost) + ' · Marge ' + esc(v.tourMargin) + '</span></div>' +
              '<div class="fp-tour-actions">' +
                '<button type="button" class="btn" data-act="sort-route">Route sortieren</button>' +
                '<button type="button" class="btn btn-primary" data-act="start-tour">' + (v.tourStarted ? 'Tour aktiv ✓' : 'Tour starten') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card card-pad">' +
            '<div class="card-hd">' +
              '<h2>Betrieb, Verschleiß &amp; Kosten</h2>' +
              '<div class="tabs" role="tablist">' +
                [['verschleiss','Verschleiß'],['wartung','Wartung'],['kosten','Kosten'],['touren','Touren']].map(([id, lbl]) =>
                  '<button type="button" class="tab-btn' + (S.vehTab === id ? ' on' : '') + '" data-vtab="' + id + '">' + lbl + '</button>'
                ).join('') +
              '</div>' +
            '</div>' +
            '<div class="fp-metrics-grid">' + mHtml + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="fp-right">' +
          '<div class="card-dark gps-card">' +
            '<div class="gps-hd"><b>Live-GPS · eigene Lieferwagen</b><span class="gps-live"><i></i>LIVE</span></div>' +
            '<div class="gps-map">' +
              '<svg viewBox="0 0 320 158" aria-label="Live-GPS-Route">' +
                '<defs><pattern id="g" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="1"/></pattern></defs>' +
                '<rect width="320" height="158" fill="url(#g)"/>' +
                '<path d="M0 112 L320 74 M80 0 L130 158 M210 0 L240 158" stroke="rgba(148,163,184,0.16)" stroke-width="3" fill="none"/>' +
                '<path d="' + v.gpsPath + '" fill="none" stroke="#3b82f6" stroke-width="4" stroke-linecap="round"/>' +
                gpsNodes +
              '</svg>' +
            '</div>' +
            '<div class="gps-foot">' +
              '<div><small>Nächster Stopp</small><b>' + esc(v.nextStop) + '</b></div>' +
              '<div class="gps-eta"><div><small>Ankunft</small><b>' + esc(v.eta) + '</b></div><div><small>Rest</small><b>' + esc(v.rem) + '</b></div></div>' +
            '</div>' +
          '</div>' +

          '<div class="card driver-card">' +
            '<img src="' + v.driver.img + '" alt="' + esc(v.driver.name) + '" width="42" height="42">' +
            '<div class="driver-card-txt"><b>' + esc(v.driver.name) + '</b><span>' + esc(v.driver.role) + '</span></div>' +
            '<div class="driver-btns">' +
              '<button type="button" class="ico-btn primary" data-act="call-driver" aria-label="Fahrer anrufen">' + ico('phone') + '</button>' +
              '<button type="button" class="ico-btn" data-act="msg-driver" aria-label="Nachricht senden">' + ico('msg') + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="card card-pad">' +
            '<div class="card-hd"><h3>Ladung</h3><span class="muted">' + v.cargo.length + ' Positionen · ' + v.weightKg + ' kg</span></div>' +
            '<div class="cargo-list">' + cargoHtml + '</div>' +
            '<div class="flow-chips">' +
              '<a href="#lager" class="flow-chip" data-nav="lager">Lager</a>' +
              '<a href="#auftraege" class="flow-chip" data-nav="auftraege">→ Aufträge</a>' +
              '<a href="#kundenportal" class="flow-chip" data-nav="kundenportal">→ Zustellnachweis</a>' +
              '<a href="#erechnung" class="flow-chip" data-nav="erechnung">→ E-Rechnung</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    };
  }

  function viewUebersicht() {
    const lowCount = S.products.filter((p) => p.stock < p.min).length;
    const openInv = S.invoices.filter((i) => i.status === 'Prüfung offen').length;
    const openTkt = S.tickets.filter((t) => t.status !== 'Erledigt').length;
    const tiles = [
      { id: 'fuhrpark', title: 'Fuhrpark & Lieferwagen', sub: '4 eigene Fahrzeuge · Live-GPS & Verschleiß', kpi: '83 % Auslastung', warn: '1 TÜV', img: '../business-shared/assets/thumbs/van-sprinter-frei.webp' },
      { id: 'lager', title: 'Lager & Versand', sub: '8 Artikel in Zonen A–C · kein DHL', kpi: '254 Stk Bestand', warn: lowCount ? lowCount + ' knapp' : '', img: '../business-shared/assets/thumbs/parka-nordwind-frei.webp' },
      { id: 'einkauf', title: 'Einkauf & Lieferanten', sub: '4 Stammlieferanten · 93,8 % Termintreue', kpi: '4 offene Best.', warn: lowCount ? 'Bedarf' : '', img: '../business-shared/assets/thumbs/paket-palette-frei.webp' },
      { id: 'kalkulation', title: 'Kalkulation & Controlling', sub: 'EK, Gemeinkosten, VK & Live-Rechner', kpi: 'Ø 57,4 % Marge', warn: '', img: '../business-shared/assets/thumbs/bikerjacke-asphalt-frei.webp' },
      { id: 'produktion', title: 'Produktion & Wartung', sub: 'Stickmaschinen 1 & 2, Packtisch', kpi: '92 % Auslastung', warn: '1 Wartung', img: '../business-shared/assets/thumbs/production-machine-frei.webp' },
      { id: 'personal', title: 'Personal & Schichten', sub: '10 Mitarbeitende · Schichtplan & Anträge', kpi: '8 aktiv heute', warn: '', img: '../business-shared/assets/portraets/ma02.webp', cover: true },
      { id: 'verkauf', title: 'Verkauf & Retail', sub: 'Filiale, Online-Shop, B2B & Social', kpi: '208.750 € Monat', warn: '', img: '../business-shared/assets/thumbs/chelsea-boot-frei.webp' },
      { id: 'social', title: 'Instagram & Social Media', sub: '6 Beiträge · 160.900 Reichweite', kpi: '18.040 € Umsatz', warn: '', img: '../business-shared/assets/social-unboxing.webp', cover: true },
      { id: 'finanzen', title: 'Buchhaltung & Finanzen', sub: 'Liquidität, GuV-Lite & offene Posten', kpi: '142.850 € Bank', warn: openInv ? openInv + ' prüfen' : '', img: '../business-shared/assets/thumbs/paket-einzeln-frei.webp' },
      { id: 'service', title: 'Kundenservice & Retouren', sub: 'Reklamationen mit Artikel-Foto & Ersatz', kpi: '2,4 % Retouren', warn: openTkt ? openTkt + ' offen' : '', img: '../business-shared/assets/thumbs/loafer-bordeaux.webp' },
      { id: 'kundenportal', title: 'Kundenportal (B2B)', sub: 'Eigener Lieferwagen-Status & Belege', kpi: '4 Live-Aufträge', warn: '', img: '../business-shared/assets/thumbs/van-transporter-frei.webp' },
      { id: 'automationen', title: 'Automationen', sub: '5 aktive Regeln zwischen allen Abteilungen', kpi: '233 Läufe/Monat', warn: '', img: '../business-shared/assets/thumbs/packtisch-frei.webp' }
    ];

    return {
      kpis: [
        ['Monatsumsatz', '208.750 €', 'ok'],
        ['Rohertrag / Marge', '51,8 %', 'ok'],
        ['Eigene Lieferungen', '38 Touren', ''],
        ['Offene Hinweise', String(lowCount + openInv + openTkt + 1), 'warn']
      ],
      html: '<div class="ov-hero">' +
        '<div class="card-dark card-pad">' +
          '<div class="card-hd"><h2 style="color:#fff">Geschäftsführungs-Cockpit · Paketstadt</h2><span class="gps-live"><i></i>Alle 17 Module verbunden</span></div>' +
          '<p style="color:#94a3b8;font-size:12.8px">Gesamtüberblick über eigene Lieferwagen, Lager, Produktion, Einkauf, Margen, Buchhaltung, Retail und Social Media. Klick auf jede Kachel springt direkt in die Abteilung.</p>' +
          '<div class="ov-dark-kpi">' +
            '<div class="ov-dk"><small>Deckungsbeitrag (Dez.)</small><b>108.130 €</b><em>+14,2 % ggü. Vormonat</em></div>' +
            '<div class="ov-dk"><small>Ersparnis eigene Flotte</small><b>+2.130 €</b><em>100 % eigene Lieferwagen</em></div>' +
            '<div class="ov-dk"><small>Lagerwert (EK)</small><b>12.940 €</b><em>254 Stk · 8 Artikel</em></div>' +
          '</div>' +
        '</div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Heute im Fokus</h3><span class="pill pill-warn">4 Aktionen</span></div>' +
          '<div class="cargo-list">' +
            '<button type="button" class="cargo-row" data-nav="fuhrpark"><img src="../business-shared/assets/thumbs/van-transporter-frei.webp" alt="PS-L 102"><div class="cargo-row-txt"><b>PS-L 102 · TÜV in 4 Tagen</b><span>DEKRA Termin 31.12. · Reserve PS-L 103 bereit</span></div><span class="pill pill-warn">Prüfen</span></button>' +
            '<button type="button" class="cargo-row" data-nav="lager"><img src="../business-shared/assets/thumbs/chelsea-boot-frei.webp" alt="Chelsea Boot"><div class="cargo-row-txt"><b>2 Artikel unter Mindestbestand</b><span>Chelsea Boot (9/14) &amp; Bikerjacke (11/15)</span></div><span class="pill pill-bad">Bestellen</span></button>' +
            '<button type="button" class="cargo-row" data-nav="erechnung"><img src="../business-shared/assets/thumbs/paket-einzeln-frei.webp" alt="E-Rechnung"><div class="cargo-row-txt"><b>2 Eingangsrechnungen offen</b><span>Nordtextil (XRechnung) &amp; DEKRA (ZUGFeRD)</span></div><span class="pill pill-blue">Freigeben</span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ov-grid">' +
        tiles.map((t) =>
          '<button type="button" class="dept-tile" data-nav="' + t.id + '">' +
            '<div class="dept-img-wrap' + (t.cover ? ' cover' : '') + '">' +
              '<img src="' + t.img + '" alt="' + esc(t.title) + '">' +
              (t.warn ? '<span class="dept-warn">' + esc(t.warn) + '</span>' : '') +
            '</div>' +
            '<b>' + esc(t.title) + '</b>' +
            '<p>' + esc(t.sub) + '</p>' +
            '<div class="dept-meta"><strong>' + esc(t.kpi) + '</strong><span>Öffnen →</span></div>' +
          '</button>'
        ).join('') +
      '</div>'
    };
  }

  function viewLager() {
    const filtered = S.products.filter((p) => {
      if (S.lagerZone === 'Alle') return true;
      if (S.lagerZone === 'Knapp') return p.stock < p.min;
      return p.zone.startsWith(S.lagerZone);
    });
    const sel = S.products.find((p) => p.id === S.prodId) || filtered[0] || S.products[0];
    const db = sel.vk - sel.ek - sel.gk;
    const mPct = Math.round((db / sel.vk) * 100);
    const totalStk = S.products.reduce((a, p) => a + p.stock, 0);
    const lowN = S.products.filter((p) => p.stock < p.min).length;

    return {
      kpis: [
        ['Artikel im Lager', totalStk + ' Stk', ''],
        ['Unter Mindestbestand', lowN + ' Artikel', lowN ? 'bad' : 'ok'],
        ['Reserviert (Touren)', '45 Stk', ''],
        ['Versand heute', 'Eigene Flotte', 'ok']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad">' +
          '<div class="card-hd">' +
            '<h2>Artikelbestand &amp; Regalzonen</h2>' +
            '<div class="tabs">' +
              [['Alle','Alle'],['A','Zone A · Jacken'],['B','Zone B · Hosen'],['C','Zone C · Schuhe'],['Knapp','Nachbestellen']].map(([z, lbl]) =>
                '<button type="button" class="tab-btn' + (S.lagerZone === z ? ' on' : '') + '" data-lzone="' + z + '">' + lbl + '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Artikel</th><th>Zone</th><th class="num">Bestand</th><th class="num">EK / VK</th><th class="num">Marge</th><th>Ampel</th></tr></thead><tbody>' +
            filtered.map((p) => {
              const pDb = p.vk - p.ek - p.gk;
              const pM = Math.round((pDb / p.vk) * 100);
              const low = p.stock < p.min;
              return '<tr class="' + (p.id === sel.id ? 'sel' : '') + '" data-prod="' + p.id + '">' +
                '<td><div class="item-cell"><img class="item-thumb" src="' + p.thumb + '" alt="' + esc(p.name) + '"><div><b>' + esc(p.name) + '</b><small>' + esc(p.sku) + ' · ' + esc(p.cat) + '</small></div></div></td>' +
                '<td><span class="pill pill-mute">' + esc(p.zone) + '</span></td>' +
                '<td class="num"><b>' + p.stock + '</b> <span class="muted">/ min ' + p.min + '</span></td>' +
                '<td class="num">' + eur(p.ek) + ' / <b>' + eur(p.vk) + '</b></td>' +
                '<td class="num"><b>' + pM + ' %</b></td>' +
                '<td><span class="pill ' + (low ? 'pill-bad' : 'pill-ok') + '"><i class="dot dot-' + (low ? 'bad' : 'ok') + '"></i>' + (low ? 'Nachbestellen' : 'OK') + '</span></td>' +
              '</tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>' +

        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Artikel-Detail</h3><span class="pill pill-blue">' + esc(sel.zone) + '</span></div>' +
          '<div class="detail-hero"><img src="' + sel.img + '" alt="' + esc(sel.name) + '"></div>' +
          '<b style="font-size:16px">' + esc(sel.name) + '</b>' +
          '<p class="muted">' + esc(sel.sku) + ' · Lieferant: ' + esc(sel.supplier) + '</p>' +
          '<div class="kv-grid">' +
            '<div class="kv"><span>Bestand / Reserviert</span><b>' + sel.stock + ' Stk (' + sel.reserved + ' res.)</b></div>' +
            '<div class="kv"><span>Mindestbestand</span><b>' + sel.min + ' Stk</b></div>' +
            '<div class="kv"><span>EK + Gemeinkosten</span><b>' + eur(sel.ek + sel.gk) + '</b></div>' +
            '<div class="kv"><span>Deckungsbeitrag</span><b style="color:var(--ok)">' + eur(db) + ' (' + mPct + ' %)</b></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin:10px 0">' +
            '<button type="button" class="btn btn-primary" style="flex:1" data-act="reorder-prod" data-id="' + sel.id + '">+20 Stk nachbestellen</button>' +
            '<button type="button" class="btn" data-nav="fuhrpark">Zur Tour →</button>' +
          '</div>' +
          '<h3 style="font-size:12.5px;margin:12px 0 6px;color:var(--ink-2)">Letzte Lagerbewegungen</h3>' +
          '<div class="cargo-list">' + sel.moves.map((m) => '<div class="cargo-row"><img src="../business-shared/assets/thumbs/paket-einzeln-frei.webp" alt="Bewegung"><div class="cargo-row-txt"><b>' + esc(m) + '</b></div></div>').join('') + '</div>' +
        '</div>' +
      '</div>'
    };
  }

  function viewProduktion() {
    const sel = S.machines.find((m) => m.id === S.machId) || S.machines[0];
    return {
      kpis: [
        ['Maschinen aktiv', '3 / 3', 'ok'],
        ['Wartung fällig', S.machines.filter((m) => m.tone === 'warn').length + ' Maschine', 'warn'],
        ['Heutiger Output', '116 Einheiten', ''],
        ['Ø Effizienz', '92,7 %', 'ok']
      ],
      html: '<div class="split-2">' +
        '<div class="grid-3">' +
          S.machines.map((m) =>
            '<button type="button" class="dept-tile" style="border-color:' + (m.id === sel.id ? 'var(--blue-hi)' : 'var(--line)') + '" data-mach="' + m.id + '">' +
              '<div class="dept-img-wrap"><img src="' + m.thumb + '" alt="' + esc(m.name) + '"></div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b>' + esc(m.name) + '</b><span class="pill pill-' + m.tone + '">' + esc(m.status) + '</span></div>' +
              '<p>' + esc(m.currentJob) + '</p>' +
              '<div><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px"><span>Zustand / Verschleiß</span><b>' + m.wearPct + ' %</b></div>' +
              '<div class="bar-track"><div class="bar-fill bar-' + m.tone + '" style="width:' + m.wearPct + '%"></div></div></div>' +
              '<div class="dept-meta"><strong>' + esc(m.outputToday) + '</strong><span>Details →</span></div>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Maschinen-Detail</h3><span class="pill pill-' + sel.tone + '">' + esc(sel.status) + '</span></div>' +
          '<div class="detail-hero"><img src="' + sel.img + '" alt="' + esc(sel.name) + '"></div>' +
          '<b style="font-size:16px">' + esc(sel.name) + '</b>' +
          '<p class="muted">' + esc(sel.area) + ' · Bediener: ' + esc(sel.operator) + '</p>' +
          '<div class="kv-grid">' +
            '<div class="kv"><span>Betriebsstunden</span><b>' + esc(sel.hours) + '</b></div>' +
            '<div class="kv"><span>Nächste Wartung</span><b>' + esc(sel.nextMaint) + '</b></div>' +
            '<div class="kv"><span>Output heute</span><b>' + esc(sel.outputToday) + '</b></div>' +
            '<div class="kv"><span>Effizienz</span><b style="color:var(--ok)">' + esc(sel.efficiency) + '</b></div>' +
          '</div>' +
          '<p style="font-size:12.5px;margin:8px 0"><b>Aktueller Auftrag:</b> ' + esc(sel.currentJob) + '</p>' +
          '<button type="button" class="btn btn-primary" style="width:100%" data-act="maint-mach" data-id="' + sel.id + '">Wartung als geplant markieren</button>' +
        '</div>' +
      '</div>'
    };
  }

  function viewPersonal() {
    const totalPay = D.STAFF.reduce((a, s) => a + s.cost, 0);
    const activeN = D.STAFF.filter((s) => s.status === 'Aktiv' || s.status === 'Unterwegs').length;
    const shCls = { F: 'sh-f', S: 'sh-s', U: 'sh-u', K: 'sh-k', '0': 'sh-0' };
    return {
      kpis: [
        ['Team gesamt', D.STAFF.length + ' Personen', ''],
        ['Heute im Einsatz', activeN + ' aktiv', 'ok'],
        ['Offene Anträge', S.leaves.filter((l) => l.status === 'Offen').length + ' offen', 'warn'],
        ['Lohnkosten/Monat', eur0(totalPay), '']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h2>Team &amp; Wochen-Schichtplan (Mo–Sa)</h2><span class="muted">F = Früh · S = Spät · U = Urlaub · K = Krank</span></div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Mitarbeitende</th><th>Abteilung</th><th>Status</th><th>Mo–Sa Schichten</th><th class="num">Kosten/M.</th></tr></thead><tbody>' +
            D.STAFF.map((s) =>
              '<tr><td><div class="item-cell"><img class="item-thumb round" src="' + s.img + '" alt="' + esc(s.name) + '"><div><b>' + esc(s.name) + '</b><small>' + esc(s.role) + '</small></div></div></td>' +
              '<td>' + esc(s.dept) + '</td>' +
              '<td><span class="pill pill-' + s.tone + '"><i class="dot dot-' + s.tone + '"></i>' + esc(s.status) + '</span></td>' +
              '<td><div class="shift-grid">' + s.shifts.map((d) => '<span class="shift-day ' + shCls[d] + '">' + (d === '0' ? '—' : d) + '</span>').join('') + '</div></td>' +
              '<td class="num">' + eur0(s.cost) + '</td></tr>'
            ).join('') +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Anträge &amp; Freigaben</h3><span class="pill pill-warn">' + S.leaves.filter((l) => l.status === 'Offen').length + ' offen</span></div>' +
          '<div class="cargo-list">' +
            S.leaves.map((l) =>
              '<div class="card card-pad" style="padding:10px 12px;box-shadow:none">' +
                '<div class="item-cell" style="margin-bottom:8px"><img class="item-thumb round" src="' + l.img + '" alt="' + esc(l.staff) + '"><div><b>' + esc(l.staff) + ' · ' + esc(l.type) + '</b><small>' + esc(l.dates) + '</small></div></div>' +
                (l.status === 'Offen'
                  ? '<div style="display:flex;gap:6px"><button type="button" class="btn btn-ok btn-sm" style="flex:1" data-leave="' + l.id + '" data-lval="Genehmigt">Genehmigen</button><button type="button" class="btn btn-bad btn-sm" style="flex:1" data-leave="' + l.id + '" data-lval="Abgelehnt">Ablehnen</button></div>'
                  : '<span class="pill ' + (l.status === 'Genehmigt' ? 'pill-ok' : 'pill-bad') + '">' + esc(l.status) + '</span>') +
              '</div>'
            ).join('') +
          '</div>' +
        '</div>' +
      '</div>'
    };
  }

  function viewEinkauf() {
    const sel = D.SUPPLIERS.find((s) => s.id === S.supId) || D.SUPPLIERS[0];
    const lowProds = S.products.filter((p) => p.stock < p.min);
    return {
      kpis: [
        ['Stammlieferanten', D.SUPPLIERS.length + ' aktiv', ''],
        ['Ø Termintreue', '93,8 %', 'ok'],
        ['Nachbestell-Bedarf', lowProds.length + ' Artikel', lowProds.length ? 'warn' : 'ok'],
        ['Einkaufsvolumen', '144.300 €', '']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h2>Lieferanten &amp; Termintreue</h2></div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Lieferant</th><th>Artikel</th><th class="num">Termintreue</th><th class="num">Lieferzeit</th><th class="num">Jahresvolumen</th></tr></thead><tbody>' +
            D.SUPPLIERS.map((s) =>
              '<tr class="' + (s.id === sel.id ? 'sel' : '') + '" data-sup="' + s.id + '">' +
                '<td><b>' + esc(s.name) + '</b><div class="muted">' + esc(s.city) + '</div></td>' +
                '<td>' + esc(s.articles) + '</td>' +
                '<td class="num"><span class="pill pill-' + s.tone + '">' + esc(s.onTime) + '</span></td>' +
                '<td class="num">' + esc(s.leadDays) + '</td>' +
                '<td class="num"><b>' + esc(s.volume) + '</b></td>' +
              '</tr>'
            ).join('') +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Bestellvorschläge (unter Mindestbestand)</h3><span class="pill pill-warn">' + lowProds.length + '</span></div>' +
          '<p class="muted" style="margin-bottom:10px">Ausgewählter Lieferant: <b>' + esc(sel.name) + '</b> · ' + esc(sel.nextDelivery) + '</p>' +
          '<div class="cargo-list">' +
            (lowProds.length ? lowProds.map((p) =>
              '<div class="cargo-row"><img src="' + p.thumb + '" alt="' + esc(p.name) + '"><div class="cargo-row-txt"><b>' + esc(p.name) + '</b><span>Bestand ' + p.stock + ' / min ' + p.min + ' · EK ' + eur(p.ek) + '</span></div><button type="button" class="btn btn-primary btn-sm" data-act="reorder-prod" data-id="' + p.id + '">Bestellen</button></div>'
            ).join('') : '<div class="pill pill-ok">Alle Artikel ausreichend auf Lager ✓</div>') +
          '</div>' +
        '</div>' +
      '</div>'
    };
  }

  function viewKalkulation() {
    const db = S.calc.vk - S.calc.ek - S.calc.gk;
    const mPct = S.calc.vk > 0 ? (db / S.calc.vk) * 100 : 0;
    const amp = mPct >= 45 ? ['Stark', 'ok'] : mPct >= 25 ? ['Solide', 'warn'] : ['Zu niedrig', 'bad'];
    return {
      kpis: [
        ['Ø Rohertrag', '57,4 %', 'ok'],
        ['Bester DB/Stück', '130,00 €', 'ok'],
        ['Gemeinkosten-Satz', '14,8 %', ''],
        ['Tour-Kosten/Paket', '3,94 €', 'ok']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h2>Artikel-Kalkulation &amp; Deckungsbeitrag</h2><span class="muted">Zeile anklicken → in Rechner laden</span></div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Artikel</th><th class="num">EK</th><th class="num">Gemeink.</th><th class="num">VK</th><th class="num">DB €</th><th class="num">Marge</th></tr></thead><tbody>' +
            S.products.map((p) => {
              const pDb = p.vk - p.ek - p.gk;
              const pM = Math.round((pDb / p.vk) * 100);
              return '<tr data-loadcalc="' + p.id + '">' +
                '<td><div class="item-cell"><img class="item-thumb" src="' + p.thumb + '" alt="' + esc(p.name) + '"><div><b>' + esc(p.name) + '</b><small>' + esc(p.sku) + '</small></div></div></td>' +
                '<td class="num">' + eur(p.ek) + '</td><td class="num">' + eur(p.gk) + '</td><td class="num"><b>' + eur(p.vk) + '</b></td>' +
                '<td class="num" style="color:var(--ok);font-weight:700">' + eur(pDb) + '</td>' +
                '<td class="num"><span class="pill pill-ok">' + pM + ' %</span></td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Live-Margenrechner</h3><span class="pill pill-' + amp[1] + '">' + amp[0] + '</span></div>' +
          '<div class="calc-row"><label for="c-ek">Einkaufspreis (EK €)</label><input id="c-ek" type="number" step="0.5" value="' + S.calc.ek + '" data-calc="ek"></div>' +
          '<div class="calc-row"><label for="c-gk">Gemein- &amp; Versandkosten (€)</label><input id="c-gk" type="number" step="0.5" value="' + S.calc.gk + '" data-calc="gk"></div>' +
          '<div class="calc-row"><label for="c-vk">Verkaufspreis netto (VK €)</label><input id="c-vk" type="number" step="1" value="' + S.calc.vk + '" data-calc="vk"></div>' +
          '<div class="calc-res">' +
            '<div><small>Deckungsbeitrag</small><b>' + eur(db) + '</b></div>' +
            '<div><small>Marge %</small><b>' + mPct.toFixed(1) + ' %</b></div>' +
            '<div><small>Aufschlag</small><b>' + (S.calc.ek > 0 ? Math.round(((S.calc.vk - S.calc.ek) / S.calc.ek) * 100) : 0) + ' %</b></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    };
  }

  function viewFinanzen(onlyErechnung) {
    const sel = S.invoices.find((i) => i.id === S.invId) || S.invoices[0];
    const openSum = S.invoices.filter((i) => i.dir === 'Ausgang' && i.status !== 'Bezahlt').reduce((a, i) => a + i.gross, 0);
    return {
      kpis: onlyErechnung ? [
        ['XRechnung / ZUGFeRD', S.invoices.length + ' Belege', ''],
        ['Prüfung offen', S.invoices.filter((i) => i.status === 'Prüfung offen').length + ' Eingang', 'warn'],
        ['Versandbereit', S.invoices.filter((i) => i.status === 'Versandbereit').length + ' Ausgang', ''],
        ['DATEV-Export', 'Bereit', 'ok']
      ] : [
        ['Bank / Liquidität', '142.850 €', 'ok'],
        ['Offene Forderungen', eur0(openSum), ''],
        ['Offene Eingänge', '5.313 €', 'warn'],
        ['Betriebsergebnis Dez.', '+44.210 €', 'ok']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h2>' + (onlyErechnung ? 'E-Rechnungen (XRechnung &amp; ZUGFeRD)' : 'Offene Posten &amp; Belege') + '</h2></div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Beleg-Nr.</th><th>Richtung</th><th>Format</th><th>Partner</th><th class="num">Brutto</th><th>Status</th></tr></thead><tbody>' +
            S.invoices.map((i) =>
              '<tr class="' + (i.id === sel.id ? 'sel' : '') + '" data-inv="' + i.id + '">' +
                '<td><b>' + esc(i.id) + '</b><div class="muted">' + esc(i.date) + '</div></td>' +
                '<td>' + esc(i.dir) + '</td>' +
                '<td><span class="pill pill-mute">' + esc(i.format) + '</span></td>' +
                '<td>' + esc(i.party) + '</td>' +
                '<td class="num"><b>' + eur(i.gross) + '</b></td>' +
                '<td><span class="pill pill-' + i.tone + '">' + esc(i.status) + '</span></td>' +
              '</tr>'
            ).join('') +
          '</tbody></table></div>' +
        '</div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Beleg-Vorschau (' + esc(sel.format) + ')</h3><span class="pill pill-' + sel.tone + '">' + esc(sel.status) + '</span></div>' +
          '<div class="doc-mini">' +
            '<div class="doc-mini-hd"><div><b>PROJEKT EX · Paketstadt</b><div>' + esc(sel.format) + ' · EN 16931</div></div><div style="text-align:right"><b>' + esc(sel.id) + '</b><div>Datum ' + esc(sel.date) + '</div></div></div>' +
            '<div class="doc-mini-row"><span>Partner</span><b>' + esc(sel.party) + '</b></div>' +
            '<div class="doc-mini-row"><span>Referenz</span><span>' + esc(sel.ref) + '</span></div>' +
            '<div class="doc-mini-row"><span>Fällig bis</span><span>' + esc(sel.due) + '</span></div>' +
            '<div class="doc-mini-row"><span>Netto</span><span>' + eur(sel.net) + '</span></div>' +
            '<div class="doc-mini-row" style="border:0;font-size:13px"><b>Gesamt brutto</b><b>' + eur(sel.gross) + '</b></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:12px">' +
            '<button type="button" class="btn btn-primary" style="flex:1" data-act="approve-inv" data-id="' + sel.id + '">' + (sel.status === 'Freigegeben' || sel.status === 'Bezahlt' ? 'Geprüft ✓' : 'Prüfen &amp; freigeben') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    };
  }

  function viewVerkauf() {
    return {
      kpis: [
        ['Gesamtumsatz Dez.', '208.750 €', 'ok'],
        ['Retail Filiale', '42.800 €', ''],
        ['Ø Warenkorb', '149,03 €', ''],
        ['Bester Kanal-Trend', '+27,6 % Social', 'ok']
      ],
      html: '<div class="grid-4" style="margin-bottom:12px">' +
        D.RETAIL_CHANNELS.map((c) =>
          '<div class="card card-pad">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:13px">' + esc(c.name) + '</b><span class="pill pill-ok">' + esc(c.trend) + '</span></div>' +
            '<div style="font-size:21px;font-weight:800;letter-spacing:-.02em">' + eur0(c.rev) + '</div>' +
            '<div class="muted" style="margin-top:4px">' + c.orders + ' Bestellungen · Ø ' + eur(c.basket) + ' · Marge ' + esc(c.margin) + '</div>' +
          '</div>'
        ).join('') +
      '</div>' +
      '<div class="card card-pad">' +
        '<div class="card-hd"><h2>Top-Artikel über Retail &amp; Online</h2><button type="button" class="btn btn-sm" data-nav="social">Instagram-Umsätze →</button></div>' +
        '<div class="grid-4">' +
          S.products.slice(0, 4).map((p) =>
            '<button type="button" class="dept-tile" data-nav="lager">' +
              '<div class="dept-img-wrap"><img src="' + p.thumb + '" alt="' + esc(p.name) + '"></div>' +
              '<b>' + esc(p.name) + '</b>' +
              '<p>VK ' + eur(p.vk) + ' · Bestand ' + p.stock + ' Stk</p>' +
              '<div class="dept-meta"><strong>' + Math.round(((p.vk - p.ek - p.gk) / p.vk) * 100) + ' % Marge</strong><span>Lager →</span></div>' +
            '</button>'
          ).join('') +
        '</div>' +
      '</div>'
    };
  }

  function viewSocial() {
    const sel = D.SOCIAL_POSTS.find((p) => p.id === S.socialId) || D.SOCIAL_POSTS[0];
    return {
      kpis: [
        ['Reichweite (30 Tage)', '160.900', 'ok'],
        ['Shop-Klicks', '4.840', ''],
        ['Social-Umsatz', '18.040 €', 'ok'],
        ['Ø Conversion', '3,6 %', 'ok']
      ],
      html: '<div class="split-2">' +
        '<div class="social-grid">' +
          D.SOCIAL_POSTS.map((p) =>
            '<button type="button" class="social-card' + (p.id === sel.id ? ' sel' : '') + '" data-social="' + p.id + '">' +
              '<img src="' + p.img + '" alt="' + esc(p.title) + '">' +
              '<div class="social-card-body"><b>' + esc(p.title) + '</b><span>' + esc(p.channel) + ' · ' + esc(p.date) + '</span>' +
              '<div style="display:flex;justify-content:space-between;margin-top:4px;font-size:12px"><b>' + esc(p.reach) + '</b><strong style="color:var(--ok)">' + esc(p.rev) + '</strong></div></div>' +
            '</button>'
          ).join('') +
        '</div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Beitrags-Auswertung</h3><span class="pill pill-blue">' + esc(sel.status) + '</span></div>' +
          '<div class="detail-hero cover"><img src="' + sel.img + '" alt="' + esc(sel.title) + '"></div>' +
          '<b style="font-size:15.5px">' + esc(sel.title) + '</b>' +
          '<p class="muted">' + esc(sel.channel) + ' · Produktfokus: ' + esc(sel.product) + '</p>' +
          '<div class="kv-grid">' +
            '<div class="kv"><span>Reichweite</span><b>' + esc(sel.reach) + '</b></div>' +
            '<div class="kv"><span>Shop-Klicks</span><b>' + sel.clicks + '</b></div>' +
            '<div class="kv"><span>Zugeordneter Umsatz</span><b style="color:var(--ok)">' + esc(sel.rev) + '</b></div>' +
            '<div class="kv"><span>Conversion-Rate</span><b>' + esc(sel.conv) + '</b></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    };
  }

  function viewCrm() {
    const sel = S.crm.find((c) => c.id === S.crmId) || S.crm[0];
    return {
      kpis: [
        ['Aktive B2B-Kunden', S.crm.length + ' Konten', ''],
        ['Pipeline-Wert', '41.743 €', 'ok'],
        ['Gewonnen Dez.', '17.743 €', 'ok'],
        ['Nächste Wiedervorlage', '29.12.', '']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad"><div class="card-hd"><h2>B2B-Kunden &amp; Angebote</h2></div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Kunde &amp; Kontakt</th><th>Phase</th><th class="num">Chance</th><th class="num">Wert</th></tr></thead><tbody>' +
            S.crm.map((c) =>
              '<tr class="' + (c.id === sel.id ? 'sel' : '') + '" data-crm="' + c.id + '">' +
                '<td><div class="item-cell"><img class="item-thumb round" src="' + c.img + '" alt="' + esc(c.contact) + '"><div><b>' + esc(c.firm) + '</b><small>' + esc(c.contact) + '</small></div></div></td>' +
                '<td><span class="pill pill-' + c.tone + '">' + esc(c.stage) + '</span></td>' +
                '<td class="num">' + c.prob + ' %</td><td class="num"><b>' + eur0(c.val) + '</b></td></tr>'
            ).join('') +
          '</tbody></table></div></div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Kunden-Detail</h3><span class="pill pill-' + sel.tone + '">' + esc(sel.stage) + '</span></div>' +
          '<div class="item-cell" style="margin-bottom:12px"><img class="item-thumb round" style="width:54px;height:54px" src="' + sel.img + '" alt="' + esc(sel.contact) + '"><div><b style="font-size:15px">' + esc(sel.firm) + '</b><small>Ansprechpartner: ' + esc(sel.contact) + '</small></div></div>' +
          '<div class="kv-grid"><div class="kv"><span>Angebotswert</span><b>' + eur0(sel.val) + '</b></div><div class="kv"><span>Abschlusschance</span><b>' + sel.prob + ' %</b></div></div>' +
          '<p style="font-size:12.5px;margin:8px 0"><b>Nächster Schritt:</b> ' + esc(sel.next) + '</p>' +
          '<button type="button" class="btn btn-primary" style="width:100%" data-act="win-crm" data-id="' + sel.id + '">' + (sel.stage === 'Gewonnen' ? 'Auftrag angelegt ✓' : 'Angebot annehmen → Auftrag') + '</button>' +
        '</div></div>'
    };
  }

  function viewAuftraege() {
    const sel = D.ORDERS.find((o) => o.id === S.orderId) || D.ORDERS[0];
    return {
      kpis: [
        ['Aufträge aktiv', D.ORDERS.length + ' Stück', ''],
        ['Auftragswert', '13.817 €', 'ok'],
        ['Eigene Lieferwagen', '100 %', 'ok'],
        ['Zustellung heute', '4 Touren', '']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad"><div class="card-hd"><h2>Kundenaufträge &amp; eigene Auslieferung</h2></div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Auftrag</th><th>Kunde</th><th>Lieferwagen</th><th class="num">Summe</th><th>Status</th></tr></thead><tbody>' +
            D.ORDERS.map((o) =>
              '<tr class="' + (o.id === sel.id ? 'sel' : '') + '" data-ord="' + o.id + '">' +
                '<td><div class="item-cell"><img class="item-thumb" src="' + o.img + '" alt="' + esc(o.item) + '"><div><b>' + esc(o.id) + '</b><small>' + esc(o.item) + '</small></div></div></td>' +
                '<td>' + esc(o.cust) + '</td><td><span class="pill pill-blue">' + esc(o.van) + '</span></td>' +
                '<td class="num"><b>' + eur(o.total) + '</b></td><td><span class="pill pill-' + o.tone + '">' + esc(o.status) + '</span></td></tr>'
            ).join('') +
          '</tbody></table></div></div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Auftrags-Detail</h3><span class="pill pill-' + sel.tone + '">' + esc(sel.status) + '</span></div>' +
          '<div class="detail-hero"><img src="' + sel.img + '" alt="' + esc(sel.item) + '"></div>' +
          '<b style="font-size:15.5px">' + esc(sel.id) + ' · ' + esc(sel.cust) + '</b>' +
          '<p class="muted">' + esc(sel.item) + ' (' + sel.qty + ' Packstücke)</p>' +
          '<div class="kv-grid"><div class="kv"><span>Summe brutto</span><b>' + eur(sel.total) + '</b></div><div class="kv"><span>Eigener Lieferwagen</span><b>' + esc(sel.van) + '</b></div></div>' +
          '<button type="button" class="btn btn-primary" style="width:100%" data-nav="fuhrpark">Live-GPS im Fuhrpark öffnen →</button>' +
        '</div></div>'
    };
  }

  function viewService() {
    const sel = S.tickets.find((t) => t.id === S.ticketId) || S.tickets[0];
    return {
      kpis: [
        ['Offene Tickets', S.tickets.filter((t) => t.status !== 'Erledigt').length + ' offen', 'warn'],
        ['Retourenquote', '2,4 %', 'ok'],
        ['Ø Reaktionszeit', '1,8 Std.', 'ok'],
        ['Ersatz per Flotte', 'Same-Day', 'ok']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad"><div class="card-hd"><h2>Kundenservice &amp; Retouren</h2></div>' +
          '<div class="tbl-wrap"><table class="v2-tbl"><thead><tr><th>Ticket &amp; Artikel</th><th>Kunde</th><th>Grund</th><th>Status</th></tr></thead><tbody>' +
            S.tickets.map((t) =>
              '<tr class="' + (t.id === sel.id ? 'sel' : '') + '" data-tkt="' + t.id + '">' +
                '<td><div class="item-cell"><img class="item-thumb" src="' + t.prodImg + '" alt="' + esc(t.prod) + '"><div><b>' + esc(t.id) + ' · ' + esc(t.prod) + '</b><small>' + esc(t.van) + '</small></div></div></td>' +
                '<td>' + esc(t.cust) + '</td><td>' + esc(t.reason) + '</td>' +
                '<td><span class="pill pill-' + t.tone + '">' + esc(t.status) + '</span></td></tr>'
            ).join('') +
          '</tbody></table></div></div>' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h3>Reklamierter Artikel</h3><span class="pill pill-' + sel.tone + '">' + esc(sel.status) + '</span></div>' +
          '<div class="detail-hero"><img src="' + sel.prodImg + '" alt="' + esc(sel.prod) + '"></div>' +
          '<div class="item-cell" style="margin-bottom:10px"><img class="item-thumb round" src="' + sel.img + '" alt="' + esc(sel.contact) + '"><div><b>' + esc(sel.cust) + ' (' + esc(sel.contact) + ')</b><small>' + esc(sel.reason) + '</small></div></div>' +
          '<p class="muted" style="margin-bottom:10px">Zustellweg: <b>' + esc(sel.van) + '</b> (eigener Lieferwagen)</p>' +
          '<button type="button" class="btn btn-primary" style="width:100%" data-act="replace-tkt" data-id="' + sel.id + '">' + (sel.replacement ? 'Ersatzlieferung veranlasst ✓' : 'Ersatzlieferung per Lieferwagen auslösen') + '</button>' +
        '</div></div>'
    };
  }

  function viewKundenportal() {
    const o = D.ORDERS.find((x) => x.id === S.portalId) || D.ORDERS[0];
    return {
      kpis: [
        ['Portal-Kunde', 'Concept Store Kranich', ''],
        ['Aktive Lieferung', 'PS-L 101 · 09:42', 'ok'],
        ['Zustellnachweis', 'Digital im Portal', 'ok'],
        ['Offene Belege', '1 ZUGFeRD', '']
      ],
      html: '<div class="split-2">' +
        '<div class="card card-pad">' +
          '<div class="card-hd"><h2>Kundenportal · Bestellte Artikel &amp; eigener Lieferwagen</h2><span class="pill pill-ok">Kein externer Paketdienst</span></div>' +
          '<div class="cargo-list">' +
            D.ORDERS.map((x) =>
              '<button type="button" class="cargo-row" style="width:100%;text-align:left;border-color:' + (x.id === o.id ? 'var(--blue-hi)' : '#f0f2f6') + '" data-portal="' + x.id + '">' +
                '<img src="' + x.img + '" alt="' + esc(x.item) + '">' +
                '<div class="cargo-row-txt"><b>' + esc(x.id) + ' · ' + esc(x.item) + '</b><span>' + esc(x.cust) + ' · Eigener Lieferwagen: ' + esc(x.van) + '</span></div>' +
                '<span class="pill pill-' + x.tone + '">' + esc(x.status) + '</span>' +
              '</button>'
            ).join('') +
          '</div>' +
        '</div>' +
        '<div class="card-dark card-pad">' +
          '<div class="card-hd"><h3 style="color:#fff">Live-Status für ' + esc(o.cust) + '</h3><span class="gps-live"><i></i>' + esc(o.van) + '</span></div>' +
          '<div class="detail-hero" style="background:rgba(255,255,255,.06);border-color:var(--dark-line)"><img src="../business-shared/assets/van-sprinter-frei.webp" alt="Eigener Lieferwagen"></div>' +
          '<div class="kv-grid">' +
            '<div class="kv" style="background:rgba(255,255,255,.06);border-color:var(--dark-line)"><span style="color:#94a3b8">Fahrer</span><b style="color:#fff">Kemal A.</b></div>' +
            '<div class="kv" style="background:rgba(255,255,255,.06);border-color:var(--dark-line)"><span style="color:#94a3b8">Ankunft (ETA)</span><b style="color:#6ee7b7">Heute 09:42</b></div>' +
          '</div>' +
          '<p style="color:#cbd5e1;font-size:12px;margin:8px 0">Digitaler Zustellnachweis mit Unterschrift &amp; Foto erscheint automatisch nach Übergabe. ZUGFeRD-Rechnung (' + eur(o.total) + ') liegt bereit.</p>' +
          '<button type="button" class="btn btn-primary" style="width:100%" data-nav="erechnung">ZUGFeRD-Rechnung ansehen →</button>' +
        '</div></div>'
    };
  }

  function viewProjekte() {
    const cols = ['Geplant', 'In Arbeit', 'Erledigt'];
    return {
      kpis: [
        ['Aufgaben gesamt', S.projects.length + ' Karten', ''],
        ['In Arbeit', S.projects.filter((p) => p.col === 'In Arbeit').length + ' aktiv', ''],
        ['Erledigt', S.projects.filter((p) => p.col === 'Erledigt').length + ' fertig', 'ok'],
        ['Nächster Termin', '28.12.', 'warn']
      ],
      html: '<div class="kanban">' +
        cols.map((col) =>
          '<div class="kb-col"><div class="kb-hd"><span>' + col + '</span><span class="pill pill-mute">' + S.projects.filter((p) => p.col === col).length + '</span></div>' +
            S.projects.filter((p) => p.col === col).map((p) =>
              '<div class="kb-card">' +
                '<div style="display:flex;justify-content:space-between;align-items:center"><span class="pill pill-' + p.tone + '">' + esc(p.tag) + '</span><span class="muted">Fällig ' + esc(p.due) + '</span></div>' +
                '<b style="font-size:13px">' + esc(p.title) + '</b>' +
                '<div style="display:flex;justify-content:space-between;align-items:center">' +
                  '<div class="item-cell"><img class="item-thumb round" style="width:26px;height:26px" src="' + p.img + '" alt="' + esc(p.owner) + '"><small>' + esc(p.owner) + '</small></div>' +
                  (col !== 'Erledigt' ? '<button type="button" class="btn btn-sm" data-moveproj="' + p.id + '">Weiter →</button>' : '<span class="pill pill-ok">✓</span>') +
                '</div>' +
              '</div>'
            ).join('') +
          '</div>'
        ).join('') +
      '</div>'
    };
  }

  function viewAutomationen() {
    const active = S.automations.filter((a) => a.on).length;
    return {
      kpis: [
        ['Aktive Regeln', active + ' / ' + S.automations.length, 'ok'],
        ['Ausführungen/Monat', '233×', ''],
        ['Fehlerquote', '0 %', 'ok'],
        ['Abteilungen vernetzt', 'Alle 17', 'ok']
      ],
      html: '<div class="card card-pad"><div class="card-hd"><h2>Verbundene System-Regeln</h2><span class="muted">Das Programm führt diese Schritte automatisch zwischen den Abteilungen aus.</span></div>' +
        '<div class="cargo-list">' +
          S.automations.map((a) =>
            '<div class="cargo-row" style="padding:11px 13px">' +
              '<div class="cargo-row-txt"><b>' + esc(a.name) + '</b><span>' + esc(a.desc) + '</span></div>' +
              '<span class="pill pill-mute">' + esc(a.runs) + '</span>' +
              '<button type="button" class="switch' + (a.on ? ' on' : '') + '" data-auto="' + a.id + '" aria-pressed="' + a.on + '" aria-label="' + esc(a.name) + ' umschalten"></button>' +
            '</div>'
          ).join('') +
        '</div></div>'
    };
  }

  function render() {
    renderNav();
    const meta = D.NAV.find((n) => n.id === S.mod) || D.NAV[0];
    $('#crumbText').textContent = meta.crumb;
    $('#pageTitle').innerHTML = '<i></i><span>' + esc(meta.label) + '</span>';
    $('#pageSub').textContent = meta.sub;

    let res;
    switch (S.mod) {
      case 'fuhrpark': res = viewFuhrpark(); break;
      case 'uebersicht': res = viewUebersicht(); break;
      case 'lager': res = viewLager(); break;
      case 'produktion': res = viewProduktion(); break;
      case 'personal': res = viewPersonal(); break;
      case 'einkauf': res = viewEinkauf(); break;
      case 'kalkulation': res = viewKalkulation(); break;
      case 'finanzen': res = viewFinanzen(false); break;
      case 'erechnung': res = viewFinanzen(true); break;
      case 'verkauf': res = viewVerkauf(); break;
      case 'social': res = viewSocial(); break;
      case 'crm': res = viewCrm(); break;
      case 'auftraege': res = viewAuftraege(); break;
      case 'service': res = viewService(); break;
      case 'kundenportal': res = viewKundenportal(); break;
      case 'projekte': res = viewProjekte(); break;
      case 'automationen': res = viewAutomationen(); break;
      default: res = viewUebersicht();
    }
    $('#pageKpis').innerHTML = kpiHtml(res.kpis);
    $('#view').innerHTML = res.html;
  }

  /* ================= EVENTS ================= */
  document.addEventListener('click', (e) => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) { e.preventDefault(); setMod(navEl.dataset.nav); return; }

    const veh = e.target.closest('[data-veh]');
    if (veh) { S.vehId = veh.dataset.veh; render(); return; }

    const vtab = e.target.closest('[data-vtab]');
    if (vtab) { S.vehTab = vtab.dataset.vtab; render(); return; }

    const lzone = e.target.closest('[data-lzone]');
    if (lzone) { S.lagerZone = lzone.dataset.lzone; render(); return; }

    const prod = e.target.closest('[data-prod]');
    if (prod) { S.prodId = prod.dataset.prod; render(); return; }

    const mach = e.target.closest('[data-mach]');
    if (mach) { S.machId = mach.dataset.mach; render(); return; }

    const sup = e.target.closest('[data-sup]');
    if (sup) { S.supId = sup.dataset.sup; render(); return; }

    const lc = e.target.closest('[data-loadcalc]');
    if (lc) {
      const p = S.products.find((x) => x.id === lc.dataset.loadcalc);
      if (p) { S.calc = { ek: p.ek, gk: p.gk, vk: p.vk }; render(); toast('Kalkulation für ' + p.name + ' geladen'); }
      return;
    }

    const inv = e.target.closest('[data-inv]');
    if (inv) { S.invId = inv.dataset.inv; render(); return; }

    const soc = e.target.closest('[data-social]');
    if (soc) { S.socialId = soc.dataset.social; render(); return; }

    const crm = e.target.closest('[data-crm]');
    if (crm) { S.crmId = crm.dataset.crm; render(); return; }

    const ord = e.target.closest('[data-ord]');
    if (ord) { S.orderId = ord.dataset.ord; render(); return; }

    const tkt = e.target.closest('[data-tkt]');
    if (tkt) { S.ticketId = tkt.dataset.tkt; render(); return; }

    const prt = e.target.closest('[data-portal]');
    if (prt) { S.portalId = prt.dataset.portal; render(); return; }

    const lv = e.target.closest('[data-leave]');
    if (lv) {
      const item = S.leaves.find((x) => x.id === lv.dataset.leave);
      if (item) { item.status = lv.dataset.lval; render(); toast(item.staff + ': ' + item.status); }
      return;
    }

    const mp = e.target.closest('[data-moveproj]');
    if (mp) {
      const p = S.projects.find((x) => x.id === mp.dataset.moveproj);
      if (p) { p.col = p.col === 'Geplant' ? 'In Arbeit' : 'Erledigt'; render(); toast('Aufgabe verschoben nach: ' + p.col); }
      return;
    }

    const au = e.target.closest('[data-auto]');
    if (au) {
      const a = S.automations.find((x) => x.id === au.dataset.auto);
      if (a) { a.on = !a.on; render(); toast(a.name + (a.on ? ' aktiviert' : ' pausiert')); }
      return;
    }

    const act = e.target.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'start-tour') {
        const v = S.vehicles.find((x) => x.id === S.vehId);
        if (v) { v.tourStarted = true; render(); toast('Tour ' + v.tourId + ' (' + v.plate + ') live gestartet'); }
      } else if (a === 'sort-route') {
        toast('Route nach kürzester Strecke und Zeitfenster optimiert (Demo)');
      } else if (a === 'call-driver') {
        const v = S.vehicles.find((x) => x.id === S.vehId);
        toast('Rufe ' + v.driver.name + ' an (' + v.driver.phone + ') – Demo');
      } else if (a === 'msg-driver') {
        const v = S.vehicles.find((x) => x.id === S.vehId);
        toast('Kurznachricht an ' + v.driver.name + ' gesendet – Demo');
      } else if (a === 'reorder-prod') {
        const p = S.products.find((x) => x.id === act.dataset.id);
        if (p) { p.stock += 20; p.moves.unshift('27.12. +20 Stk · Nachbestellung ausgelöst'); render(); toast('+20 Stk ' + p.name + ' bei ' + p.supplier + ' bestellt'); }
      } else if (a === 'maint-mach') {
        const m = S.machines.find((x) => x.id === act.dataset.id);
        if (m) { m.status = 'Wartung geplant'; m.tone = 'ok'; render(); toast('Wartung für ' + m.name + ' im Plan eingetragen'); }
      } else if (a === 'approve-inv') {
        const i = S.invoices.find((x) => x.id === act.dataset.id);
        if (i) { i.status = 'Freigegeben'; i.tone = 'ok'; render(); toast('Beleg ' + i.id + ' geprüft & freigegeben'); }
      } else if (a === 'win-crm') {
        const c = S.crm.find((x) => x.id === act.dataset.id);
        if (c) { c.stage = 'Gewonnen'; c.prob = 100; c.tone = 'ok'; render(); toast('Angebot ' + c.firm + ' als Auftrag angelegt'); }
      } else if (a === 'replace-tkt') {
        const t = S.tickets.find((x) => x.id === act.dataset.id);
        if (t) { t.replacement = true; t.status = 'Erledigt'; t.tone = 'ok'; render(); toast('Ersatzlieferung für ' + t.cust + ' auf eigene Tour gebucht'); }
      }
    }
  });

  document.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-calc]');
    if (inp) {
      S.calc[inp.dataset.calc] = parseFloat(inp.value) || 0;
      const db = S.calc.vk - S.calc.ek - S.calc.gk;
      const mPct = S.calc.vk > 0 ? (db / S.calc.vk) * 100 : 0;
      const res = $('.calc-res');
      if (res) {
        const bs = res.querySelectorAll('b');
        bs[0].textContent = eur(db);
        bs[1].textContent = mPct.toFixed(1) + ' %';
        bs[2].textContent = (S.calc.ek > 0 ? Math.round(((S.calc.vk - S.calc.ek) / S.calc.ek) * 100) : 0) + ' %';
      }
    }
  });

  $('#openNav').addEventListener('click', () => { $('#sidebar').classList.add('open'); $('#navBackdrop').classList.add('open'); });
  $('#closeNav').addEventListener('click', closeMobileNav);
  $('#navBackdrop').addEventListener('click', closeMobileNav);
  $('#resetBtn').addEventListener('click', () => { const cur = S.mod; S = freshState(); S.mod = cur; render(); toast('Beispieldaten zurückgesetzt'); });
  window.addEventListener('hashchange', () => { const h = location.hash.replace('#', ''); if (h && h !== S.mod) setMod(h, false); });

  const initHash = location.hash.replace('#', '');
  S.mod = D.NAV.some((n) => n.id === initHash) ? initHash : 'uebersicht';
  render();
})();
