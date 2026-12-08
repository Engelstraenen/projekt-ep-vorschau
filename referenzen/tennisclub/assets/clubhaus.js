/* Clubhaus-Geschichte. Läuft vor main.js (beide defer): setzt die Tische im Luftbild und steuert die Bühne. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const io = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const mob = () => innerWidth < 760;

  /* Tische im Luftbild (viewBox 1600×900), 1–4 direkt am Platz */
  window.TK_TABLES = [[1, 1020, 373], [2, 790, 171], [3, 790, 375], [4, 790, 596], [5, 566, 166], [6, 566, 374], [7, 566, 596], [8, 353, 166], [9, 340, 375], [10, 338, 596]];
  window.TK_TR = mob() ? 62 : 50;
  const svg = $('#terraceSvg');
  const fitPlan = () => svg && svg.setAttribute('viewBox', innerWidth < 700 ? '275 80 810 600' : '0 0 1600 900');
  fitPlan(); addEventListener('resize', fitPlan);

  /* Bühne: Lauf-Film → Kreis öffnet Küche → Zoom auf den Teller */
  const stage = $('#csStage'), top = $('#top');
  const films = ['#c1', '#c2'].map(id => { const el = $(id), v = $('video', el); return { el, v, set: false }; });
  function arm(f) { if (f.set) return; f.set = true; f.v.src = mob() ? f.v.dataset.m : f.v.dataset.d; f.v.preload = 'auto'; f.v.addEventListener('loadeddata', () => f.el.classList.add('has-video'), { once: true }); f.v.load(); }
  function scrub(f, t) { const v = f.v; if (v.readyState >= 2 && v.duration) { const tt = t * (v.duration - 0.05); if (Math.abs(v.currentTime - tt) > 0.03) v.currentTime = tt; } }
  arm(films[0]);
  /* Küchenfilm gleich nach dem Lauf-Film laden, nicht erst kurz vor dem Kapitel (sonst Standbild statt Film) */
  films[0].v.addEventListener('loadeddata', () => setTimeout(() => arm(films[1]), 300), { once: true });
  setTimeout(() => arm(films[1]), 2500);
  /* Aktion ab der ersten Sekunde: der Film läuft beim Laden kurz von selbst an */
  const t0 = performance.now();
  const beats = $$('.cs-beat');
  let p = 0;
  const onScroll = () => { const r = stage.getBoundingClientRect(); p = clamp(-r.top / (r.height - innerHeight)); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function frame() {
    const intro = clamp((performance.now() - t0 - 400) / 1800) * .16;
    const [f1, f2] = films;
    scrub(f1, Math.max(intro, seg(p, 0, .3)));
    if (p > .05) arm(f2);
    const o = io(seg(p, .27, .36));
    f1.el.style.transform = `scale(${1 + o * .5})`; f1.el.style.transformOrigin = '62% 42%';
    f1.el.style.visibility = p < .37 ? 'visible' : 'hidden';
    f2.el.style.clipPath = p >= .36 ? 'none' : `circle(${(o * 150).toFixed(1)}% at 62% 42%)`;
    f2.el.style.visibility = p > .27 ? 'visible' : 'hidden';
    scrub(f2, seg(p, .32, .95));
    const z = io(seg(p, .9, 1)); f2.el.style.transform = `scale(${1 + z * .35})`; f2.el.style.transformOrigin = '48% 72%';
    beats.forEach(el => el.classList.toggle('is-on', p >= +el.dataset.a && p < +el.dataset.b));
    $('#csProg').style.width = (p * 100).toFixed(1) + '%';
    if (top && !document.body.classList.contains('nav-open')) top.classList.toggle('is-solid', stage.getBoundingClientRect().bottom < 90);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Abschnitte, die beim Reinscrollen aufgehen */
  const ob = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('is-in'); }), { threshold: .35 });
  $$('.cs-dish,.cs-res').forEach(el => ob.observe(el));

  /* Empfehlung: Vorbestellen legt eine Match-Bowl in die Vorbestellung */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const d = $(`#menu .dish[data-dish="${b.dataset.add}"]`); if (!d) return;
    $$('button', d)[1].click();
    const n = $('output', d).textContent, c = $('#bowlCount'); c.textContent = n; c.hidden = n === '0';
  });

  /* Gewählter Tisch → Chip im Foto „Ihr Tisch“ + Summe unter der Karte */
  document.addEventListener('tk:table', e => {
    const { sel, time, pers } = e.detail;
    $('#resTime').textContent = time;
    $('#resTitle').innerHTML = sel ? `Tisch ${sel}.<br>${time} Uhr.` : 'Nach dem Match.<br>Zur besten Zeit.';
    $('#resTxt').textContent = sel ? `${pers} Personen${sel <= 4 ? ', direkt am Platz 1' : ''}. Unten noch Essen und Getränke dazu – dann im Plan absenden.` : 'Tisch im Plan antippen – die Uhrzeit richtet sich nach dem Ende deiner Platzbuchung.';
    requestAnimationFrame(() => {
      const items = $$('#tOrder span:not(.small)').map(s => s.textContent), sum = $('#tOrder b');
      $('#sumTxt').textContent = items.length ? `${items.join(' · ')} = ${sum ? sum.textContent : ''}` : 'Noch nichts gewählt';
      const bw = $('#menu .dish[data-dish="Match-Bowl"] output'), c = $('#bowlCount');
      if (bw && c) { c.textContent = bw.textContent; c.hidden = bw.textContent === '0'; }
    });
  });
})();
