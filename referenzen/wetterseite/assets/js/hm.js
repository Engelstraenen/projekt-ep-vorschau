/* WETTERSEITE V6 „Höhenmeter“: ein Sinkflug von 300 m auf 0 m. Scroll -> Station + Übergang (Zoom in den Fokuspunkt = tiefer),
   Höhenmesser zählt mit, Sturm springt zurück auf 300 m (Blitz). Filme (falls vorhanden) spulen mit dem Scroll. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sec = $('#hm'); if (!sec) return;
  const figs = $$('.st', sec), txs = $$('.tx', sec), links = $$('.skala a', sec), wert = $('[data-hoehe]', sec), blitz = $('.blitz', sec), hoehe = $('.hoehe', sec);
  const n = figs.length, H = figs.map(f => +f.dataset.h), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const HALT = .58;                                   // Anteil je Station ohne Übergang
  let aktiv = -1, laeuft = false;

  // Punkte (Pins, Ring) bleiben bei object-fit:cover auf ihrer Bildstelle
  function decken() {
    const W = sec.clientWidth, Hh = innerHeight;
    figs.forEach(f => {
      const ar = 16 / 9, iw = Math.max(W, Hh * ar), ih = iw / ar;
      const fx = parseFloat(f.style.getPropertyValue('--fx')) / 100, fy = parseFloat(f.style.getPropertyValue('--fy')) / 100;
      $$('[style*="--px"]', f).forEach(p => {
        const px = parseFloat(p.style.getPropertyValue('--px')) / 100, py = parseFloat(p.style.getPropertyValue('--py')) / 100;
        const sx = clamp(((px * iw) - (iw - W) * fx) / W * 100, 9, 91); p.style.setProperty('--sx', sx.toFixed(2)); p.classList.toggle('links', sx > 52);
        p.style.setProperty('--sy', clamp(((py * ih) - (ih - Hh) * fy) / Hh * 100, 12, 88).toFixed(2));
      });
    });
  }

  function hoeheZw(a, b, t) { return (a + 1) * Math.pow((b + 1) / (a + 1), t) - 1; }

  function rahmen() {
    laeuft = false;
    const r = sec.getBoundingClientRect(), weg = sec.offsetHeight - innerHeight;
    const P = clamp(-r.top / Math.max(1, weg)) * (n - 1), i = Math.min(n - 2, Math.floor(P)), t = P - i;
    const u = ease(clamp((t - HALT) / (1 - HALT))), hoch = H[i + 1] > H[i];   // Sturm: es geht wieder nach oben
    sec.style.setProperty('--p0', (P / (n - 1)).toFixed(3));
    figs.forEach((f, k) => {
      let o = 0, s = 1;
      if (k === i) { o = 1 - u; s = hoch ? 1 - .25 * u : 1 + .04 * clamp(t / HALT) + .9 * u; }
      else if (k === i + 1) { o = u; s = hoch ? 1.12 - .12 * u : 1.3 - .3 * u; }
      else if (P >= n - 1 && k === n - 1) { o = 1; }
      f.style.opacity = o.toFixed(3);
      f.style.transform = still ? '' : `scale(${s.toFixed(4)})`;
      f.classList.toggle('an', o > .5);
      const v = $('video', f);
      if (v && v.duration && o > 0) { const zt = k === i ? clamp(t / HALT) : 0; v.currentTime = zt * (v.duration - .05); }
    });
    if (blitz) blitz.style.opacity = hoch ? (Math.max(0, 1 - Math.abs(u - .45) * 7) * .85).toFixed(3) : 0;
    const h = P >= n - 1 ? H[n - 1] : hoeheZw(H[i], H[i + 1], u);
    if (wert) wert.textContent = Math.round(h);
    if (hoehe) hoehe.style.setProperty('--lauf', ((300 - h) * 2.4).toFixed(1));
    const zeig = u < .3 ? i : u > .7 ? i + 1 : -1;
    if (zeig !== aktiv) {
      aktiv = zeig;
      txs.forEach((x, k) => x.classList.toggle('an', k === zeig));
      links.forEach((a, k) => a.classList.toggle('an', k === zeig));
    }
  }
  const tick = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(rahmen); } };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', () => { decken(); tick(); });
  decken(); rahmen();

  // Höhenmesser-Links springen zur Station
  $$('a[href^="#hm-"]').forEach(a => a.addEventListener('click', e => {
    const k = +a.getAttribute('href').slice(4) - 1; if (isNaN(k)) return; e.preventDefault();
    const y = sec.offsetTop + (k / (n - 1)) * (sec.offsetHeight - innerHeight) + 2;
    scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
  }));

  // Ankunft mit #hm-k (Zurück von Unterseiten) oder #stimmen
  const ziel = location.hash.match(/^#hm-(\d+)$/);
  if (ziel) requestAnimationFrame(() => scrollTo(0, sec.offsetTop + ((+ziel[1] - 1) / (n - 1)) * (sec.offsetHeight - innerHeight) + 2));

  // Dach-Konfigurator: Eindecken von oben nach unten
  const stoffe = $$('.stoffe button'), daecher = $$('.dach');
  daecher.forEach(d => { if (!d.innerHTML.trim()) { const b = stoffe.find(x => x.dataset.k === d.dataset.k); b && b.remove(); } });
  $$('.stoffe button').forEach(b => b.addEventListener('click', () => {
    $$('.stoffe button').forEach(x => { x.classList.toggle('an', x === b); x.setAttribute('aria-checked', x === b); });
    daecher.forEach(d => d.classList.toggle('an', d.dataset.k === b.dataset.k));
  }));

  // Pins: antippen zeigt nur dieses Etikett
  $$('.pin').forEach(p => p.addEventListener('click', () => $$('.pin').forEach(x => x.classList.toggle('auf', x === p))));

  // Stimmen nacheinander einblenden
  const st = $$('.stimmen-hm .hm-stimme'); let j = 0;
  if (st.length) { st[0].classList.add('an'); setInterval(() => { st[j].classList.remove('an'); j = (j + 1) % st.length; st[j].classList.add('an'); }, 4200); }

  // Aktion ab der ersten Sekunde: Startbild fährt beim Laden kurz an
  if (!still && figs[0]) figs[0].animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 1800, easing: 'cubic-bezier(.2,.7,.2,1)' });
})();
