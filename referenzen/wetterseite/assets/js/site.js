/* WETTERSEITE – Menü, Live-Wetter Dortmund, Modale (Sturm, Bewerbung), Rechner, Diagramme, Konfigurator, Formulare (Demo) */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Kopfzeile
  const kopf = $('.kopf');
  const kopfCheck = () => kopf && kopf.classList.toggle('voll', scrollY > 40 && !document.getElementById('story') || (document.getElementById('story') && scrollY > document.getElementById('story').offsetHeight - innerHeight));
  addEventListener('scroll', kopfCheck, { passive: true }); kopfCheck();
  // Menü
  const menue = $('.menue');
  // Geschlossen: Menü zusätzlich inert (nicht fokussierbar, nicht im Screenreader) und aria-expanded=false am Burger; CSS setzt visibility:hidden
  const menueSetzen = (auf) => {
    if (!menue) return;
    menue.classList.toggle('auf', auf);
    menue.inert = !auf;
    $$('[data-menue]').forEach(b => b.setAttribute('aria-expanded', String(auf)));
    document.body.style.overflow = auf ? 'hidden' : '';
  };
  menueSetzen(false);
  $$('[data-menue]').forEach(b => b.addEventListener('click', () => menueSetzen(true)));
  $$('.menue .zu, .menue a').forEach(b => b.addEventListener('click', () => menueSetzen(false)));
  // Modale
  const auf = id => { const m = document.getElementById(id); if (!m) return; m.classList.add('auf'); document.body.style.overflow = 'hidden'; m.dispatchEvent(new Event('auf')); };
  const zu = m => { m.classList.remove('auf'); document.body.style.overflow = ''; };
  $$('[data-modal]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); menueSetzen(false); auf(b.dataset.modal); }));
  $$('.modal').forEach(m => { m.addEventListener('click', e => { if (e.target === m) zu(m); }); $$('.zu', m).forEach(b => b.addEventListener('click', () => zu(m))); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { $$('.modal.auf').forEach(zu); menueSetzen(false); } });
  // Schritt-Modale (Sturmschaden / Bewerbung in 60 Sekunden)
  $$('.modal[data-schritte]').forEach(m => {
    const st = $$('.schritt', m), bar = $('.fortschritt i', m), uhr = $('.uhr b', m);
    let i = 0, t0 = 0, iv = 0;
    const zeig = n => { i = n; st.forEach((s, k) => s.classList.toggle('an', k === n)); if (bar) bar.style.width = (n / (st.length - 1) * 100) + '%'; };
    m.addEventListener('auf', () => { zeig(0); t0 = Date.now(); clearInterval(iv); if (uhr) iv = setInterval(() => { const r = Math.max(0, 60 - Math.round((Date.now() - t0) / 1000)); uhr.textContent = r; }, 250); });
    $$('[data-weiter]', m).forEach(b => b.addEventListener('click', e => { e.preventDefault(); const f = b.closest('.schritt'); const pflicht = $$('[required]', f).find(x => !x.value.trim()); if (pflicht) { pflicht.focus(); pflicht.reportValidity && pflicht.reportValidity(); return; } zeig(Math.min(i + 1, st.length - 1)); if (i === st.length - 1) clearInterval(iv); }));
    $$('[data-zurueck]', m).forEach(b => b.addEventListener('click', e => { e.preventDefault(); zeig(Math.max(0, i - 1)); }));
  });
  // Chips (Einfach- oder Mehrfachwahl)
  $$('.chips').forEach(c => $$('button', c).forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (!c.dataset.mehr) $$('button', c).forEach(x => x.classList.remove('an')); b.classList.toggle('an'); })));
  // Formulare: Demo, nichts wird gesendet
  $$('form[data-demo]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const d = $('.danke', f.parentElement); f.style.display = 'none'; if (d) d.style.display = 'block'; }));

  // Live-Wetter Dortmund (Open-Meteo, ohne Schlüssel)
  const pill = $('.wetter'), lang = $('.wetter .lang'), kurz = $('.wetter .kurz');
  const marke = $('.beaufort .marke'), boe = $$('[data-boe]');
  const bft = kmh => [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118].findIndex(g => kmh < g);
  fetch('https://api.open-meteo.com/v1/forecast?latitude=51.514&longitude=7.468&current=temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation&wind_speed_unit=kmh&timezone=Europe%2FBerlin')
    .then(r => r.json()).then(d => {
      const c = d.current; if (!c) throw 0;
      const g = Math.round(c.wind_gusts_10m), w = Math.round(c.wind_speed_10m), T = Math.round(c.temperature_2m);
      const zeit = (c.time || '').slice(11, 16);
      if (kurz) kurz.textContent = `${T}°`;
      if (lang) lang.textContent = ` · Böen ${g} km/h`;
      if (pill) pill.title = `Dortmund, Open-Meteo, Stand ${zeit} Uhr: ${T} °C, Wind ${w} km/h, Böen ${g} km/h`;
      boe.forEach(e => e.textContent = g);
      if (marke) { marke.style.left = Math.min(100, g / 130 * 100) + '%'; marke.dataset.t = `Dortmund jetzt: Böen ${g} km/h`; }
      const b = bft(g); const bt = $('[data-bft]'); if (bt) bt.textContent = b < 0 ? '12' : b;
      const zt = $$('[data-wetterzeit]'); zt.forEach(e => e.textContent = zeit);
      if (g >= 62 || new URLSearchParams(location.search).has('sturm')) document.body.classList.add('sturm');
    }).catch(() => { if (pill) pill.style.display = 'none'; const bf = $('.beaufort .marke'); if (bf) bf.style.display = 'none'; });

  // Dach-Alter-Rechner
  const r = $('#alter');
  if (r) {
    const out = $('#alterWert'), rows = $$('.balken [data-min]'), satz = $('#alterSatz');
    const upd = () => {
      const a = +r.value; out.textContent = a + ' Jahre';
      let alt = [];
      rows.forEach(z => { const mn = +z.dataset.min, mx = +z.dataset.max; const pct = Math.min(100, a / mx * 100); const i = $('i', z); i.style.setProperty('--w', pct + '%'); i.style.setProperty('--c', a >= mn ? '#ff5a3c' : a >= mn * .66 ? '#e8c07a' : '#7fd6a7'); if (a >= mn * .66) alt.push(z.dataset.n); });
      satz.textContent = alt.length ? `Bei ${a} Jahren lohnt ein Blick bei: ${alt.join(', ')}.` : `Bei ${a} Jahren ist meist nur Wartung fällig.`;
    };
    r.addEventListener('input', upd); upd();
  }
  // Diagramme beim Reinscrollen / Szenenwechsel füllen
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('an'); io.unobserve(e.target); } }), { threshold: .35 });
  $$('.u-diag, .fakten').forEach(d => io.observe(d));
  document.addEventListener('szene', e => {
    const k = e.detail;
    $$('.szene .diag').forEach(d => d.classList.toggle('an', +d.closest('.szene').dataset.k === k));
    $$('.kinetik span').forEach((s, i) => { s.classList.remove('an'); if (+s.closest('.szene').dataset.k === k) setTimeout(() => s.classList.add('an'), 500 + i * 420); });
    clearInterval(window._stIv); const st = $$('.stimme'); st.forEach(s => s.classList.remove('an'));
    if (st.length && +st[0].closest('.szene').dataset.k === k) {
      if (matchMedia('(max-width:760px), (max-height:500px)').matches) { let j = 0; st[0].classList.add('an'); window._stIv = setInterval(() => { st[j].classList.remove('an'); j = (j + 1) % st.length; st[j].classList.add('an'); }, 3800); }
      else st.forEach((s, i) => setTimeout(() => s.classList.add('an'), 400 + i * 600));
    }
  });
  // Zahlen hochzählen
  const zio = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target, z = +el.dataset.zahl, t0 = performance.now(); const f = n => { const v = Math.min(1, (n - t0) / 1400); el.textContent = Math.round(z * (1 - Math.pow(1 - v, 3))).toLocaleString('de-DE'); if (v < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); zio.unobserve(el); }), { threshold: .5 });
  $$('[data-zahl]').forEach(e => zio.observe(e));
  // Material-Konfigurator
  $$('.konf').forEach(k => { const bs = $$('.wahl button', k), im = $$('.bild img', k), inf = $('.info', k); bs.forEach((b, i) => b.addEventListener('click', () => { bs.forEach(x => x.classList.toggle('an', x === b)); im.forEach((m, j) => m.classList.toggle('an', j === i)); if (inf) inf.textContent = b.dataset.info; })); });
})();
