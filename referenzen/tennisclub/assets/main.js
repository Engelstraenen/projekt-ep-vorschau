/* TC Kreidelinie – Demo. Keine Fremdanfragen, alles lokal. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = (t) => { const el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('is-on'), 2600); };
  const euro = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' €';

  /* Farbwelt per ?farbe= testbar */
  const farben = { gruen: ['#f1ece2', '#2e5a44', '46,90,68'], petrol: ['#ececea', '#1f5f63', '31,95,99'], sand: ['#efe6d8', '#6b5b3e', '107,91,62'] };
  const f = new URLSearchParams(location.search).get('farbe');
  if (f && farben[f]) { const [bg, or, rgb] = farben[f]; const st = document.documentElement.style; st.setProperty('--bg', bg); st.setProperty('--or', or); st.setProperty('--or-rgb', rgb); }

  /* Kopfzeile + Menü */
  const top = $('#top');
  const hero = $('.hero');
  const onScrollTop = () => { if (!top) return; const solid = !hero || scrollY > hero.offsetHeight - 90; top.classList.toggle('is-solid', solid); };
  addEventListener('scroll', onScrollTop, { passive: true }); onScrollTop();
  const burger = $('.burger'), nav = $('#nav');
  if (burger) {
    burger.addEventListener('click', () => { const o = nav.classList.toggle('is-open'); document.body.classList.toggle('nav-open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Menü schließen' : 'Menü öffnen'); });
    $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); document.body.classList.remove('nav-open'); burger.setAttribute('aria-expanded', false); }));
  }

  /* Einblenden */
  const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- Die Linie + der Ball ---------- */
  const layer = $('#lineLayer'), draw = $('#lineDraw'), track = $('#lineTrack'), ball = $('#ball'), main = $('#opening') || $('#main');
  let samples = [], total = 0, anchors = [], lastAnchor = -1, endPt = null, landed = false;
  function buildLine() {
    if (!layer) return;
    const W = main.offsetWidth, H = main.scrollHeight;
    layer.setAttribute('width', W); layer.setAttribute('height', H); layer.style.height = H + 'px';
    layer.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const secs = $$('[data-anchor]', main);
    const mob = W < 700, mL = mob ? 14 : Math.max(26, W * 0.035), mR = W - mL;
    const pts = [{ x: mob ? 12 : W * 0.5, y: (secs[0]?.offsetHeight || innerHeight) - 40 }];
    anchors = [];
    secs.slice(1).forEach((s, i) => {
      const y = s.offsetTop + Math.min(120, s.offsetHeight * 0.12);
      const x = mob ? (i % 2 ? 16 : 9) : (i % 2 ? mR : mL);
      pts.push({ x, y }); anchors.push({ y, x, el: s });
    });
    if (!$('#opening')) pts.push({ x: mob ? 12 : W * 0.5, y: H - 10 });
    /* Ziel: Ballkorb der Ballmaschine im Regal – dort endet die Ball-Animation */
    const tgt = $('#ballTarget');
    endPt = null;
    if (tgt && tgt.offsetWidth) {
      const r = tgt.getBoundingClientRect(), m = main.getBoundingClientRect();
      endPt = { x: r.left - m.left + r.width * 0.47, y: r.top - m.top + r.height * 0.38 };
      if (endPt.x > W - 10) endPt.x = W - 30;
      pts.push(endPt);
      ball.style.setProperty('--bs', Math.round(Math.max(34, Math.min(64, r.width * 0.15))) + 'px');
    }
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], my = (a.y + b.y) / 2;
      d += ` C${a.x},${my} ${b.x},${my} ${b.x},${b.y}`;
    }
    draw.setAttribute('d', d); track.setAttribute('d', d);
    total = draw.getTotalLength();
    draw.style.strokeDasharray = total; draw.style.strokeDashoffset = total;
    samples = []; const N = 600;
    for (let i = 0; i <= N; i++) { const l = total * i / N; const p = draw.getPointAtLength(l); samples.push({ l, x: p.x, y: p.y }); }
    update();
  }
  function lenAtY(y) {
    let lo = 0, hi = samples.length - 1;
    if (y <= samples[0].y) return samples[0];
    while (lo < hi) { const m = (lo + hi) >> 1; if (samples[m].y < y) lo = m + 1; else hi = m; }
    return samples[lo];
  }
  function update() {
    if (!samples.length) return;
    const y = scrollY + innerHeight * 0.62 - main.offsetTop;
    const s = lenAtY(y);
    draw.style.strokeDashoffset = Math.max(0, total - s.l);
    let bounce = 0, near = -1;
    anchors.forEach((a, i) => { const dy = Math.abs(a.y - s.y); if (dy < 140) { bounce = Math.max(bounce, 1 - dy / 140); near = i; } });
    const lift = Math.sin(bounce * Math.PI) * 26;
    const endY = samples[samples.length - 1].y;
    if (endPt) {
      /* im Korb angekommen: Ball sinkt zwischen die anderen Bälle, danach ist Schluss */
      const into = Math.min(1, Math.max(0, (y - endY) / 140));
      ball.style.transform = `translate(${s.x}px,${s.y - lift + into * 18}px) scale(${(1 + bounce * 0.15) * (1 - into * 0.25)})`;
      ball.style.opacity = s.y > 30 ? (1 - into).toFixed(2) : 0;
      if (into > 0.6 && !landed) { landed = true; if (!reduce) { const r = document.createElement('div'); r.className = 'ring'; r.style.left = endPt.x + 'px'; r.style.top = endPt.y + 'px'; main.appendChild(r); setTimeout(() => r.remove(), 1100); } }
      if (into < 0.2) landed = false;
    } else {
      ball.style.transform = `translate(${s.x}px,${s.y - lift}px) scale(${1 + bounce * 0.15})`;
      ball.style.opacity = s.y > 30 && y < endY + 160 ? 1 : 0;
      layer.style.opacity = y < endY + 400 ? 1 : 0;
    }
    if (near > -1 && near !== lastAnchor && bounce > 0.92) {
      lastAnchor = near;
      if (!reduce) { const r = document.createElement('div'); r.className = 'ring'; r.style.left = anchors[near].x + 'px'; r.style.top = anchors[near].y + 'px'; main.appendChild(r); setTimeout(() => r.remove(), 1100); }
      const w = $('[data-window]', anchors[near].el); if (w) w.classList.add('is-open');
    }
  }
  let raf = 0; addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
  let rt = 0; const rebuild = () => { clearTimeout(rt); rt = setTimeout(buildLine, 150); };
  addEventListener('resize', rebuild); addEventListener('load', buildLine);
  if ('ResizeObserver' in window && main) new ResizeObserver(rebuild).observe(main);
  const rackEl = $('#rack'); if (rackEl) rackEl.addEventListener('scroll', rebuild, { passive: true });
  const tImg = $('#ballTarget'); if (tImg && !tImg.complete) tImg.addEventListener('load', rebuild);
  buildLine();
  /* Fenster auch ohne Ball öffnen, wenn sichtbar */
  const wio = new IntersectionObserver(es => es.forEach(e => { if (e.intersectionRatio > .55) e.target.classList.add('is-open'); }), { threshold: [.55] });
  $$('[data-window]').forEach(w => wio.observe(w));

  /* ---------- Platz-Diagramm ---------- */
  const csvg = $('#courtSvg');
  if (csvg) {
    const hot = (k, on) => { $$(`g[data-go="${k}"]`, csvg).forEach(g => g.classList.toggle('is-hot', on)); $$(`a[data-line="${k}"]`).forEach(a => a.classList.toggle('is-hot', on)); };
    $$('g[data-go]', csvg).forEach(g => {
      const k = g.dataset.go;
      g.addEventListener('mouseenter', () => hot(k, true)); g.addEventListener('mouseleave', () => hot(k, false));
      g.addEventListener('click', () => document.getElementById(k)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }));
    });
    $$('a[data-line]').forEach(a => { a.addEventListener('mouseenter', () => hot(a.dataset.line, true)); a.addEventListener('mouseleave', () => hot(a.dataset.line, false)); a.addEventListener('focus', () => hot(a.dataset.line, true)); a.addEventListener('blur', () => hot(a.dataset.line, false)); });
    let t = 0; const order = ['buchen', 'training', 'partner', 'jugend', 'mitglied', 'samstag', 'clubhaus'];
    const tio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !t && !reduce) { let i = 0; t = setInterval(() => { order.forEach(k => hot(k, false)); if (i < order.length) hot(order[i++], true); else { clearInterval(t); } }, 380); } }), { threshold: .5 });
    tio.observe(csvg);
  }

  /* ---------- Buchungen für die Club-App (gemeinsamer Browser-Speicher mit der Club-App) ---------- */
  const tkSave = (b) => { try { const L = JSON.parse(localStorage.getItem('tk-bookings') || '[]'); L.push(Object.assign({ id: 'w' + Date.now(), src: 'web', ts: Date.now() }, b)); localStorage.setItem('tk-bookings', JSON.stringify(L)); } catch (e) {} };
  const tkIso = (d) => { const x = new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

  /* ---------- Buchung ---------- */
  const bookForm = $('#bookForm');
  if (bookForm) {
    const days = $('#days'), heat = $('#heat'), courts = $('#courts');
    const wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    const today = new Date();
    let state = { day: 0, hour: 18, court: null, who: 'gast' };
    const rnd = (seed) => { let x = Math.sin(seed) * 10000; return x - Math.floor(x); };
    const busy = (d, h, c) => { const dow = (today.getDay() + d) % 7, we = dow === 0 || dow === 6; let p = 0.15 + (h >= 17 && h <= 20 ? .45 : 0) + (we && h >= 9 && h <= 13 ? .45 : 0) + (h <= 8 ? -.1 : 0); return rnd(d * 97 + h * 13 + c * 7) < p; };
    for (let d = 0; d < 7; d++) {
      const dt = new Date(today); dt.setDate(today.getDate() + d);
      const b = document.createElement('button'); b.type = 'button'; b.dataset.d = d;
      b.innerHTML = `${d === 0 ? 'Heute' : wd[dt.getDay()]}<small>${dt.getDate()}.${dt.getMonth() + 1}.</small>`;
      b.setAttribute('aria-pressed', d === 0); days.appendChild(b);
    }
    for (let h = 7; h <= 21; h++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.h = h; b.innerHTML = `<span>${h}</span>`; b.setAttribute('aria-label', `${h} Uhr`); heat.appendChild(b); }
    const courtSvg = '<svg viewBox="0 0 40 80" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="1.6"><rect x="2" y="2" width="36" height="76"/><path d="M7 2v76M33 2v76M7 20h26M7 60h26M20 20v40"/><path d="M0 40h40" stroke-dasharray="2 2"/></g></svg>';
    for (let c = 1; c <= 6; c++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'court-btn'; b.dataset.c = c; b.innerHTML = `${courtSvg}<span class="no">${c}</span><span class="st"></span>`; courts.appendChild(b); }
    const render = () => {
      $$('button', days).forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === state.day));
      $$('button', heat).forEach(b => { const h = +b.dataset.h; let n = 0; for (let c = 1; c <= 6; c++) n += busy(state.day, h, c); b.style.setProperty('--a', (0.1 + n / 6 * 0.9).toFixed(2)); b.style.color = n > 3 ? '#f8f5ee' : ''; b.setAttribute('aria-pressed', h === state.hour); b.setAttribute('aria-label', `${h} Uhr, ${6 - n} von 6 Plätzen frei`); });
      let free = 0;
      $$('.court-btn', courts).forEach(b => { const c = +b.dataset.c, bz = busy(state.day, state.hour, c); if (!bz) free++; b.classList.toggle('busy', bz); b.disabled = bz; $('.st', b).textContent = bz ? 'belegt' : 'frei'; b.setAttribute('aria-pressed', state.court === c); b.setAttribute('aria-label', `Platz ${c}, ${bz ? 'belegt' : 'frei'}`); if (bz && state.court === c) state.court = null; });
      $('#slotTxt').textContent = state.court ? `Platz ${state.court} · ${state.hour}:00–${state.hour + 1}:00 Uhr` : `${free} von 6 Plätzen frei um ${state.hour} Uhr – Platz wählen`;
      const rentSum = $$('.rent__row', bookForm).reduce((a, r) => a + (+$('output', r).textContent) * (+r.dataset.p), 0);
      $('#bSum').textContent = euro((state.who === 'gast' ? 20 : 0) + rentSum);
    };
    $$('.rent__row', bookForm).forEach(r => { const [mi, pl] = $$('button', r), out = $('output', r), mx = +r.dataset.max; mi.addEventListener('click', () => { out.textContent = Math.max(0, +out.textContent - 1); render(); }); pl.addEventListener('click', () => { out.textContent = Math.min(mx, +out.textContent + 1); render(); }); });
    days.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.day = +b.dataset.d; render(); });
    heat.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.hour = +b.dataset.h; render(); });
    courts.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; state.court = +b.dataset.c; render(); });
    $$('[data-who]', bookForm).forEach(b => b.addEventListener('click', () => { state.who = b.dataset.who; $$('[data-who]', bookForm).forEach(x => x.setAttribute('aria-pressed', x === b)); render(); }));
    bookForm.addEventListener('submit', e => {
      e.preventDefault();
      if (bookForm.website.value) return;
      if (!state.court) { toast('Bitte zuerst einen freien Platz wählen'); return; }
      if (!$('#bName').value.trim()) { $('#bName').focus(); toast('Bitte Namen eintragen'); return; }
      const code = String(1000 + Math.floor(Math.random() * 9000)).split('').join(' ');
      $('#bCode').textContent = code;
      const rent = $$('.rent__row', bookForm).filter(r => +$('output', r).textContent > 0).map(r => `${$('output', r).textContent}× ${r.dataset.r}`);
      $('#bOkTxt').textContent = `Platz ${state.court} · ${state.hour}:00 Uhr · ${$('#bSum').textContent}${rent.length ? ' · Verleih: ' + rent.join(', ') + ' (am Tresen)' : ''} (Demo)`;
      $$('.days,.heat,.heat-legend,#slotTxt,.courts,.seg,.field,.book__sum,.demo-note,.check,.rent', bookForm).forEach(x => x.style.display = 'none');
      $('#bookOk').classList.add('is-on');
      tkSave({ type: 'platz', date: tkIso(state.day), hour: state.hour, court: state.court, who: state.who, mates: [], rent, sum: (state.who === 'gast' ? 20 : 0) + $$('.rent__row', bookForm).reduce((x, r) => x + (+$('output', r).textContent) * (+r.dataset.p), 0), code });
      if ($('#bTable')?.checked && window.TK_afterMatch) { window.TK_afterMatch(state.court, state.hour); $('#bOkTxt').textContent += ' · Terrassentisch vorgemerkt'; }
    });
    $('#bAgain').addEventListener('click', () => { $$('.days,.heat,.heat-legend,#slotTxt,.courts,.seg,.field,.book__sum,.demo-note,.check,.rent', bookForm).forEach(x => x.style.display = ''); $('#bookOk').classList.remove('is-on'); state.court = null; render(); });
    render();
    const mg = $('#miniGrid'); if (mg) { for (let i = 0; i < 18; i++) { const e = document.createElement('i'); if (busy(0, 9 + (i % 9), 1 + (i % 6))) e.className = 'b'; mg.appendChild(e); } }
  }

  /* ---------- Probetraining-Slots ---------- */
  $$('.slots').forEach(box => {
    const coach = box.dataset.coach, base = { Lena: [['Di', '18:00'], ['Do', '19:00'], ['Sa', '10:00']], Marco: [['Mo', '19:00'], ['Mi', '18:00'], ['So', '11:00']], Jonas: [['Mi', '16:00'], ['Fr', '15:30'], ['Sa', '09:00']] }[coach] || [];
    base.forEach(([d, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.innerHTML = `${d} ${t}<small>60 min · kostenlos</small>`; b.setAttribute('aria-pressed', false); b.addEventListener('click', () => { $$('.slot', box).forEach(x => x.setAttribute('aria-pressed', x === b)); toast(`Probetraining bei ${coach}, ${d} ${t} angefragt (Demo)`); }); box.appendChild(b); });
  });

  /* ---------- LK ---------- */
  const lkR = $('#lkRange');
  if (lkR) {
    const txt = (v) => v >= 22 ? 'Einstieg oder Wiedereinstieg: Probetraining bei Lena, danach Base-Gruppe am Dienstag.' : v >= 16 ? 'Solide Hobbyspieler: Doppel-Taktik und Aufschlag bei Marco, Partnerbörse für feste Runden.' : v >= 9 ? 'Mannschaftsniveau: Leistungstraining und Medenspiel in unseren Teams.' : 'Spitzenniveau: Einzeltraining und Turnierplanung – sprich uns direkt an.';
    const up = () => { $('#lkOut').textContent = 'LK ' + lkR.value; $('#lkTxt').textContent = txt(+lkR.value); };
    lkR.addEventListener('input', up); up();
  }

  /* ---------- Partnerbörse ---------- */
  const people = $('#people');
  if (people) {
    const P = [['Anna', 17, 'Doppel', 'abends', 'Sucht feste Doppelrunde, mittwochs'], ['Tobias', 19, 'Einzel', 'morgens', 'Frühaufsteher, vor der Arbeit'], ['Mira', 15, 'Einzel', 'abends', 'Spielt Medenspiel, will Matchpraxis'], ['Kemal', 21, 'Doppel', 'morgens', 'Wiedereinsteiger nach 10 Jahren'], ['Sophie', 23, 'Einzel', 'abends', 'Gerade Probetraining gemacht'], ['Jan', 12, 'Einzel', 'morgens', 'Sucht Gegner für Trainingsmatches'], ['Ute', 18, 'Doppel', 'morgens', 'Damen-Doppel am Vormittag'], ['Felix', 16, 'Doppel', 'abends', 'Mixed nach Feierabend']];
    let form = 'alle', zeit = 'alle';
    P.forEach(([n, lk, fm, z, t]) => { const el = document.createElement('article'); el.className = 'person'; el.dataset.lk = lk; el.dataset.form = fm; el.dataset.zeit = z; el.innerHTML = `<div class="person__top"><span class="avatar">${n[0]}</span><span><b>${n}</b><br><span class="small">LK ${lk} · ${fm} · ${z}</span></span></div><p class="small" style="margin:0">${t}</p><button type="button">Anfragen</button>`; $('button', el).addEventListener('click', (e) => { e.target.classList.add('is-sent'); e.target.textContent = 'Angefragt ✓'; toast(`Anfrage an ${n} gesendet (Demo)`); }); people.appendChild(el); });
    const pLk = $('#pLk');
    const filt = () => { const me = +pLk.value; $('#pLkOut').textContent = 'LK ' + me; let n = 0; $$('.person', people).forEach(el => { const ok = Math.abs(+el.dataset.lk - me) <= 3 && (form === 'alle' || el.dataset.form === form) && (zeit === 'alle' || el.dataset.zeit === zeit); el.classList.toggle('is-out', !ok); n += ok; }); $('#pCount').textContent = n; };
    pLk.addEventListener('input', filt);
    $$('[data-form]').forEach(b => b.addEventListener('click', () => { form = b.dataset.form; $$('[data-form]').forEach(x => x.setAttribute('aria-pressed', x === b)); filt(); }));
    $$('[data-zeit]').forEach(b => b.addEventListener('click', () => { zeit = b.dataset.zeit; $$('[data-zeit]').forEach(x => x.setAttribute('aria-pressed', x === b)); filt(); }));
    filt();
  }

  /* ---------- Jugend: Spielfeld wächst ---------- */
  const agePick = $('#agePick');
  if (agePick) {
    // Kleinfeld ca. 11 m, Midcourt ca. 18 m, Großfeld 23,77 m (Längen, gerundet)
    const stufen = [
      { a: [4, 5], name: 'Ballschule', len: 0, txt: 'Bewegung, Fangen, Werfen, erste Schläge mit Schaumstoffbällen – noch ohne festes Spielfeld.', l: 'ohne festes Feld' },
      { a: [6, 7, 8], name: 'Kleinfeld', len: 11, txt: 'Quer auf dem Großfeld, niedriges Netz, sehr langsame Bälle: Der erste echte Ballwechsel klappt sofort.', l: 'ca. 11 m lang' },
      { a: [9, 10], name: 'Midcourt', len: 18, txt: 'Größeres Feld, etwas schnellere Bälle, erste Spiele gegen andere Vereine.', l: 'ca. 18 m lang' },
      { a: [11, 12, 13, 14], name: 'Großfeld', len: 23.77, txt: 'Normale Bälle, normales Feld, Jugend-Mannschaften im Medenspiel.', l: '23,77 m lang' }
    ];
    let age = 7;
    for (let a = 4; a <= 14; a++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = a; b.dataset.a = a; b.setAttribute('aria-label', a + ' Jahre'); agePick.appendChild(b); }
    const set = () => {
      $$('button', agePick).forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === age));
      const s = stufen.find(x => x.a.includes(age));
      const r = $('#kidRect'), fw = 240, fh = 110;
      const w = s.len ? fw * s.len / 23.77 : 40, h = s.len ? fh * (0.45 + 0.55 * s.len / 23.77) : 30;
      r.setAttribute('width', w.toFixed(1)); r.setAttribute('height', h.toFixed(1)); r.setAttribute('x', (130 - w / 2).toFixed(1)); r.setAttribute('y', (65 - h / 2).toFixed(1));
      $('#kidRes').innerHTML = `<span class="eyebrow">${age} Jahre</span><h3>${s.name}</h3><p class="lead" style="font-size:19px">${s.txt}</p><p class="small">Spielfeld: ${s.l}</p><a class="btn btn--solid" href="#training">Probetraining bei Jonas <span class="arr">→</span></a>`;
    };
    agePick.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; age = +b.dataset.a; set(); });
    set();
  }

  /* ---------- Beitragsrechner + Break-even ---------- */
  const calc = $('#calcBox');
  if (calc) {
    const cnt = { erw: 1, kind: 0, stud: 0 }; let tarif = 'voll';
    const PREIS = { voll: { erw: 240, kind: 90, stud: 120, fam: 460 }, schnupper: { erw: 120, kind: 45, stud: 60, fam: 230 } };
    let shown = 240;
    const roll = (to) => { const el = $('#price'), from = shown, t0 = performance.now(), dur = reduce ? 0 : 700; const step = (t) => { const k = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3); el.textContent = euro(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); else shown = to; }; requestAnimationFrame(step); };
    const calcP = () => { const p = PREIS[tarif]; let sum = cnt.erw * p.erw + cnt.kind * p.kind + cnt.stud * p.stud; const pers = cnt.erw + cnt.kind + cnt.stud; const capped = pers >= 3 && cnt.erw >= 1 && sum > p.fam; if (capped) sum = p.fam; $('#priceTxt').textContent = capped ? `Familienbeitrag gedeckelt – ihr spart ${euro(cnt.erw * p.erw + cnt.kind * p.kind + cnt.stud * p.stud - p.fam)}.` : pers === 0 ? 'Bitte mindestens eine Person wählen.' : tarif === 'schnupper' ? 'Schnupperjahr: halber Beitrag im ersten Jahr, jederzeit zum Saisonende kündbar.' : 'Familien ab 3 Personen zahlen den gedeckelten Familienbeitrag.'; roll(sum); drawBE(); };
    $$('.stepper', calc).forEach(st => { const k = st.dataset.k, [minus, plus] = $$('button', st), out = $('output', st); minus.addEventListener('click', () => { cnt[k] = Math.max(0, cnt[k] - 1); out.textContent = cnt[k]; calcP(); }); plus.addEventListener('click', () => { cnt[k] = Math.min(6, cnt[k] + 1); out.textContent = cnt[k]; calcP(); }); });
    $$('[data-tarif]').forEach(b => b.addEventListener('click', () => { tarif = b.dataset.tarif; $$('[data-tarif]').forEach(x => x.setAttribute('aria-pressed', x === b)); calcP(); }));
    const svg = $('#beChart'), hR = $('#hRange');
    function drawBE() {
      const GAST = 20, WEEKS = 40, beitrag = PREIS[tarif].erw, maxH = 4, X0 = 44, Y0 = 200, W = 360, Hh = 180, maxEur = GAST * WEEKS * maxH;
      const x = h => X0 + W * h / maxH, y = e => Y0 - Hh * e / maxEur;
      const h = +hR.value, be = beitrag / (GAST * WEEKS);
      let s = `<line class="ax" x1="${X0}" y1="${Y0}" x2="${X0 + W}" y2="${Y0}"/><line class="ax" x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y0 - Hh}"/>`;
      for (let i = 0; i <= maxH; i++) s += `<text x="${x(i)}" y="${Y0 + 18}" text-anchor="middle">${i} h</text>`;
      [0, 1600, 3200].forEach(e => s += `<text x="${X0 - 8}" y="${y(e) + 4}" text-anchor="end">${e}</text>`);
      s += `<path class="guest" d="M${x(0)},${y(0)} L${x(maxH)},${y(GAST * WEEKS * maxH)}"/>`;
      s += `<path class="mem" d="M${x(0)},${y(beitrag)} L${x(maxH)},${y(beitrag)}"/>`;
      s += `<circle class="be" cx="${x(be)}" cy="${y(beitrag)}" r="6"/><text x="${x(be) + 10}" y="${y(beitrag) - 10}" style="fill:#2e5a44;font-weight:700">lohnt ab ${be.toLocaleString('de-DE', { maximumFractionDigits: 1 })} h/Woche</text>`;
      s += `<line x1="${x(h)}" y1="${Y0}" x2="${x(h)}" y2="${Y0 - Hh}" stroke="#24262a" stroke-width="1" stroke-dasharray="2 3"/>`;
      s += `<text x="${X0 + W}" y="${y(GAST * WEEKS * maxH) - 6}" text-anchor="end">Gast</text><text x="${X0 + W}" y="${y(beitrag) - 8}" text-anchor="end" style="fill:#2e5a44">Mitglied</text>`;
      svg.innerHTML = s;
      const g = GAST * WEEKS * h;
      $('#beTxt').textContent = h === 0 ? 'Schieb den Regler auf deine Spielzeit.' : g > beitrag ? `Bei ${h.toLocaleString('de-DE')} h pro Woche sparst du als Mitglied ${euro(g - beitrag)} im Jahr.` : `Bei ${h.toLocaleString('de-DE')} h pro Woche bist du als Gast günstiger (${euro(g)} statt ${euro(beitrag)}).`;
    }
    hR.addEventListener('input', drawBE);
    calcP();
  }
  const bars = $('#dtbBars');
  if (bars) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { $$('i', bars).forEach(i => i.style.width = i.dataset.w + '%'); o.disconnect(); } }), { threshold: .4 }).observe(bars);

  /* ---------- Samstag: Liveticker + Schiene ---------- */
  const score = $('#score');
  if (score) {
    const rows = [['Einzel 1', 6, 4, 3], ['Einzel 2', 3, 6, 5], ['Einzel 3', 6, 2, 0]];
    const draw = () => { score.innerHTML = rows.map(r => `<span>${r[0]}</span><span class="s">${r[1]}</span><span class="s">${r[2]}</span><span class="s">${r[3]}</span>`).join(''); };
    draw(); setInterval(() => { const r = rows[Math.floor(Math.random() * rows.length)]; if (r[3] < 6) { r[3]++; draw(); } }, 7000);
  }
  const rail = $('#dayRail');
  $$('[data-rail]').forEach(b => b.addEventListener('click', () => rail.scrollBy({ left: +b.dataset.rail * Math.min(540, rail.clientWidth * .8), behavior: reduce ? 'auto' : 'smooth' })));

  /* ---------- Terrasse + Vorbestellung (Gastro 3 + 2) ---------- */
  const tSvg = $('#terraceSvg');
  if (tSvg) {
    const NS = 'http://www.w3.org/2000/svg';
    const tables = window.TK_TABLES || [[1, 90, 225], [2, 190, 225], [3, 300, 225], [4, 410, 225], [5, 250, 120], [6, 350, 120], [7, 450, 120], [8, 450, 50]], TR = window.TK_TR || 40;
    const order = {};
    const tf = $('#tableForm'), tTime = $('#tTime');
    let sel = null;
    for (let h = 15; h <= 21; h++) ['00', '30'].forEach(m => { if (h === 21 && m === '30') return; const o = document.createElement('option'); o.value = o.textContent = `${h}:${m}`; tTime.appendChild(o); });
    tTime.value = '19:00';
    const busyT = (n) => ((n * 7 + parseInt(tTime.value, 10)) % 5) === 0;
    tables.forEach(([n, x, y]) => {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'tbl'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.dataset.n = n;
      g.innerHTML = `<circle cx="${x}" cy="${y}" r="${TR}"/><text x="${x}" y="${y + TR * .14}" text-anchor="middle" style="font-size:${Math.round(TR * .5)}px">${n}</text>`;
      const pick = () => { if (g.classList.contains('busy')) { toast(`Tisch ${n} ist um ${tTime.value} schon reserviert`); return; } sel = n; renderT(); };
      g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      tSvg.appendChild(g);
    });
    const renderT = () => {
      $$('.tbl', tSvg).forEach(g => { const n = +g.dataset.n, b = busyT(n) && n !== sel; g.classList.toggle('busy', b); g.classList.toggle('sel', n === sel); g.setAttribute('aria-label', `Tisch ${n}${n <= 4 ? ', Blick auf Platz 1' : ''}, ${b ? 'reserviert' : 'frei'}`); g.setAttribute('aria-pressed', n === sel); });
      $('#tTitle').textContent = sel ? `Tisch ${sel}${sel <= 4 ? ' · Blick auf Platz 1' : ''}` : 'Tisch wählen';
      document.dispatchEvent(new CustomEvent('tk:table', { detail: { sel, time: tTime.value, pers: $('#tPers').value } }));
      const items = Object.entries(order).filter(([, v]) => v.n > 0);
      const sum = items.reduce((a, [, v]) => a + v.n * v.p, 0);
      $('#tOrder').innerHTML = items.length ? items.map(([k, v]) => `<span>${v.n} × ${k}</span>`).join('') + `<b>${sum.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €</b>` : '<span class="small">Vorbestellung: noch nichts – unten Gerichte und Getränke antippen.</span>';
    };
    tTime.addEventListener('change', renderT);
    $$('#menu .dish').forEach(d => { const k = d.dataset.dish, p = +d.dataset.price, [mi, pl] = $$('button', d), out = $('output', d); order[k] = { n: 0, p }; mi.addEventListener('click', () => { order[k].n = Math.max(0, order[k].n - 1); out.textContent = order[k].n; renderT(); }); pl.addEventListener('click', () => { order[k].n = Math.min(9, order[k].n + 1); out.textContent = order[k].n; renderT(); toast(`${k} zur Vorbestellung`); }); });
    $$('#drinks button').forEach(b => { const k = b.dataset.drink; order[k] = { n: 0, p: +b.dataset.price }; b.setAttribute('aria-pressed', false); b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); order[k].n = on ? +$('#tPers').value : 0; renderT(); }); });
    $('#tPers').addEventListener('change', () => { $$('#drinks button[aria-pressed=true]').forEach(b => { order[b.dataset.drink].n = +$('#tPers').value; }); renderT(); });
    tf.addEventListener('submit', e => { e.preventDefault(); if (tf.website.value) return; if (!sel) { toast('Bitte zuerst einen Tisch im Plan antippen'); return; } $('#tNoticeTxt').textContent = `Tisch ${sel} · ${tTime.value} Uhr · ${$('#tPers').value} Personen${Object.values(order).some(v => v.n) ? ' · Vorbestellung steht bereit' : ''} (Demo)`; $('#tNotice').classList.add('is-on'); const it = Object.entries(order).filter(([, v]) => v.n > 0); tkSave({ type: 'tisch', date: tkIso(0), time: tTime.value, table: sel, pers: +$('#tPers').value, order: it.map(([k, v]) => [k, v.n, v.p]), sum: it.reduce((x, [, v]) => x + v.n * v.p, 0) }); });
    /* Kopplung mit der Platzbuchung */
    window.TK_afterMatch = (court, hour) => { const t = `${Math.min(21, hour + 1)}:00`; tTime.value = t; $('#tMatch').textContent = `Dein Platz ${court} endet um ${hour + 1}:00 Uhr – Tisch ab ${t} vorgemerkt.`; if (!sel) sel = [1, 2, 3, 4].find(n => !busyT(n)) || null; renderT(); };
    $$('[data-table]').forEach(a => a.addEventListener('click', () => { sel = +a.dataset.table; renderT(); }));
    renderT();
  }

  /* ---------- Bistro: heute geöffnet? ---------- */
  const on = $('#openNow');
  if (on) { const d = new Date(), h = d.getHours(), we = d.getDay() === 0 || d.getDay() === 6; const open = we ? h >= 9 && h < 22 : h >= 15 && h < 22; on.textContent = open ? 'Jetzt geöffnet' : (we ? 'Öffnet um 9 Uhr' : (h < 15 ? 'Öffnet heute um 15 Uhr' : 'Morgen wieder geöffnet')); }

  /* ---------- Bewertungen ---------- */
  const revs = $$('#revStage .rev');
  if (revs.length > 1) { let i = 0; setInterval(() => { revs[i].classList.remove('is-on'); i = (i + 1) % revs.length; revs[i].classList.add('is-on'); }, 5200); }

  /* ---------- Hinweis-Banner ---------- */
  const c = $('#consent');
  if (c) { if (!localStorage.getItem('tk-consent')) c.classList.add('is-on'); $$('[data-consent]').forEach(b => b.addEventListener('click', () => { localStorage.setItem('tk-consent', '1'); c.classList.remove('is-on'); })); $$('[data-consent-open]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); c.classList.add('is-on'); })); }

  /* ================= Geschichte „Dein erster Samstag“ ================= */
  /* Spielstand */
  const tally = $('#tally');
  if (tally) {
    const chs = $$('[data-score]');
    let cur = null;
    const setT = (el) => { if (el === cur) return; cur = el; $('#tallyScore').textContent = el.dataset.score; $('#tallyTime').textContent = el.dataset.time; $('#tallyLbl').textContent = el.dataset.lbl; tally.classList.remove('bump'); void tally.offsetWidth; tally.classList.add('bump'); };
    const onT = () => { const mid = innerHeight * 0.5; let pick = null; chs.forEach(c => { const r = c.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) pick = c; }); tally.classList.toggle('is-on', scrollY > innerHeight * 0.6 && !!pick); if (pick) setT(pick); };
    addEventListener('scroll', onT, { passive: true }); onT();
  }
  /* Schreibmaschine */
  $$('[data-type]').forEach(el => {
    const html = el.innerHTML; const txt = el.textContent; el.innerHTML = '&nbsp;';
    new IntersectionObserver((es, o) => es.forEach(e => { if (!e.isIntersecting) return; o.disconnect(); if (reduce) { el.innerHTML = html; return; } let i = 0; const t = setInterval(() => { i++; el.textContent = txt.slice(0, i); el.insertAdjacentHTML('beforeend', '<span class="cur"></span>'); if (i >= txt.length) { clearInterval(t); el.innerHTML = html; } }, 42); }), { threshold: .6 }).observe(el);
  });
  /* Heute frei */
  const tb = $('#todayBar');
  if (tb) { const rnd = (s) => { const x = Math.sin(s) * 10000; return x - Math.floor(x); }; const now = new Date().getHours(); for (let h = 7; h <= 21; h++) { let n = 0; for (let c = 1; c <= 6; c++) { const we = [0, 6].includes(new Date().getDay()); const p = .15 + (h >= 17 && h <= 20 ? .45 : 0) + (we && h >= 9 && h <= 13 ? .45 : 0); n += rnd(h * 13 + c * 7) < p; } const a = document.createElement('a'); a.href = 'platzbuchung.html'; a.textContent = h; const past = h < now; a.className = n >= 6 || past ? 'full' : ''; a.style.setProperty('--a', (0.12 + n / 6 * .7).toFixed(2)); a.setAttribute('aria-label', past ? `${h} Uhr vorbei` : `${h} Uhr: ${6 - n} Plätze frei`); tb.appendChild(a); } }
  /* Erster Ball: Linie → Ball → Hawk-Eye */
  const first = $('#ersterball');
  if (first) {
    const A = $('.first__a', first), Bb = $('.first__b', first), steps = $$('.step', first), hawk = $('#hawk');
    const onF = () => { const r = first.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); const k = Math.min(3, Math.floor(p * 4)); steps.forEach((s, i) => s.classList.toggle('is-on', i === k)); Bb.style.opacity = Math.min(1, Math.max(0, (p - .3) / .2)); A.style.transform = `scale(${1.08 - p * .08})`; Bb.style.transform = `scale(${1 + Math.max(0, p - .5) * .12})`; hawk.classList.toggle('is-on', p > .72); };
    addEventListener('scroll', () => requestAnimationFrame(onF), { passive: true }); onF();
  }
  /* Chat-Blasen nacheinander */
  const bubbles = $('#bubbles');
  if (bubbles) new IntersectionObserver((es, o) => es.forEach(e => { if (!e.isIntersecting) return; o.disconnect(); $$('.bub', bubbles).forEach((b, i) => setTimeout(() => b.classList.add('is-on'), reduce ? 0 : 350 + i * 900)); }), { threshold: .4 }).observe(bubbles);
  /* Zahlen hochzählen */
  $$('[data-count]').forEach(el => new IntersectionObserver((es, o) => es.forEach(e => { if (!e.isIntersecting) return; o.disconnect(); const to = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = reduce ? 0 : 1400; const st = (t) => { const k = dur ? Math.min(1, (t - t0) / dur) : 1; el.textContent = (to * (1 - Math.pow(1 - k, 3))).toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }), { threshold: .5 }).observe(el));
  /* Terrasse: leichte Parallaxe */
  const tbg = $('.terr2__bg');
  if (tbg && !reduce && innerWidth > 640) addEventListener('scroll', () => { const r = tbg.parentElement.getBoundingClientRect(); tbg.style.transform = `translateY(${(r.top * -0.12).toFixed(1)}px)`; }, { passive: true });

  /* Mitgliedschafts-Formular (Unterseite) */
  const mf = $('#memForm');
  if (mf) mf.addEventListener('submit', e => { e.preventDefault(); if (mf.website.value) return; if (!$('#mName').value.trim() || !/.+@.+\..+/.test($('#mMail').value) || !$('#mDs').checked) { toast('Bitte Name, E-Mail und Datenschutz-Haken ausfüllen'); return; } toast('Anfrage aufgenommen (Demo, nichts gesendet)'); mf.reset(); });

  /* Rücksprung von Unterseiten an dieselbe Stelle */
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 60); }
})();
