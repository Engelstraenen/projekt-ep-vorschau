/* WETTERSEITE – Die Dachlinie. Eine Bühne, acht Szenen; die Dachkante teilt jede Szene in draußen (oben) und drinnen (unten).
   Kapitelwechsel = neue „Reihe“: eine zweite Kante läuft parallel zur Dachlinie von unten rechts nach oben links und deckt die nächste Szene ein. */
(() => {
  const story = document.getElementById('story'); if (!story) return;
  const buehne = story.querySelector('.buehne');
  const szenen = [...story.querySelectorAll('.szene')];
  const N = szenen.length;
  const kante = buehne.querySelector('.kante line');
  const kanteSvg = buehne.querySelector('.kante');
  const griff = buehne.querySelector('.griff');
  const tipp = buehne.querySelector('.griff-tipp');
  const striche = [...buehne.querySelectorAll('.striche button')];
  const zaehler = buehne.querySelector('.zaehler');
  const mq = matchMedia('(max-width:760px), (max-aspect-ratio: 4/5)');
  let L = 0, top0 = 0, aktiv = -1, zug = 0, gezogen = false, intro = 0;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const linie = (s, p) => {            // Start/Ende der Dachlinie je Szene (in % der Höhe, links/rechts)
    const d = mq.matches ? (s.dataset.lm || '66,40,58,33') : (s.dataset.l || '92,30,80,22');
    const [a, b, c, e] = d.split(',').map(Number);
    return [lerp(a, c, p), lerp(b, e, p)];
  };
  const setLinie = (s, yl, yr) => {
    s.querySelector('.oben').style.clipPath = `polygon(0 0,100% 0,100% ${yr}%,0 ${yl}%)`;
    s.querySelector('.unten').style.clipPath = `polygon(0 ${yl}%,100% ${yr}%,100% 100%,0 100%)`;
    const l = s.querySelector('.linie line'); l.setAttribute('y1', yl); l.setAttribute('y2', yr);
  };
  const messen = () => {
    L = innerHeight * (mq.matches ? 1.9 : 2.2);
    story.style.height = (N * L + innerHeight * .6) + 'px';
    top0 = story.getBoundingClientRect().top + scrollY;
  };
  const texte = (s, p, an) => s.querySelectorAll('[data-ab]').forEach(t => {
    const ab = +t.dataset.ab, bis = +(t.dataset.bis || .8);
    t.classList.toggle('an', an && p >= ab && p <= bis);
  });
  function render() {
    const t = clamp((scrollY - top0) / L, 0, N - 0.0001);
    const k = Math.floor(t), p = t - k;
    if (k !== aktiv) {
      aktiv = k; zug = 0;
      striche.forEach((b, i) => b.classList.toggle('an', i === k));
      if (zaehler) zaehler.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
      document.dispatchEvent(new CustomEvent('szene', { detail: k }));
      szenen.forEach((s, i) => { s.querySelectorAll('video').forEach(v => { if (i === k) { if (!v.loop) v.currentTime = 0; v.play && v.play().catch(() => {}); } else if (i === k + 1 && v.loop) { v.play && v.play().catch(() => {}); } else v.pause && v.pause(); }); });
    }
    const pin = clamp(p / .8, 0, 1);
    szenen.forEach((s, i) => {
      const sichtbar = i === k || (i === k + 1 && p > .8);
      s.style.visibility = sichtbar ? '' : 'hidden';
      if (!sichtbar || i === k + 1) { texte(s, 0, false); return; }
      if (i === k) {
        let [yl, yr] = linie(s, pin);
        if (k === 0) { const v = ease(clamp(intro, 0, 1)); yl = lerp(100, yl, v); yr = lerp(100, yr, v); }
        yl += zug; yr += zug;
        setLinie(s, yl, yr); s.style.clipPath = 'none';
        const z = 1 + .06 * (1 - pin);
        s.querySelectorAll('.oben img,.oben video').forEach(m => m.style.transform = `translate(var(--ox,0%),var(--oy,0%)) scale(${z}) translateY(${-pin * 1.5}%)`);
        s.querySelectorAll('.unten img,.unten video').forEach(m => m.style.transform = `translate(var(--ux,0%),var(--uy,0%)) scale(${1.02 + .04 * pin})`);
        texte(s, p, true);
        if (griff) {
          const gx = mq.matches ? .86 : .62, gy = yl + (yr - yl) * gx;
          griff.style.transform = `translate(${gx * innerWidth}px, ${gy / 100 * innerHeight}px)`;
          griff.style.opacity = p > .8 ? 0 : 1;
          if (tipp) { tipp.style.left = Math.max(12, gx * innerWidth - (mq.matches ? 240 : 110)) + 'px'; tipp.style.top = (gy / 100 * innerHeight + (mq.matches ? 30 : 34)) + 'px'; tipp.style.opacity = (!gezogen && k === 0 && p < .5) ? 1 : 0; }
        }
        // Reihe: nächste Szene deckt ein
        if (i + 1 < N && p > .8) {
          const q = ease((p - .8) / .2);
          const smax = 100 - Math.min(yl, yr) + 3, smin = -Math.max(yl, yr) - 3, sv = lerp(smax, smin, q);
          const n = szenen[i + 1]; const [nl, nr] = linie(n, 0);
          setLinie(n, nl, nr);
          n.style.clipPath = `polygon(0 ${yl + sv}%,100% ${yr + sv}%,100% 100%,0 100%)`;
          n.querySelectorAll('img,video').forEach(m => m.style.transform = `scale(1.06) translateY(${(1 - q) * 4}%)`);
          kanteSvg.style.opacity = 1; kante.setAttribute('y1', yl + sv); kante.setAttribute('y2', yr + sv);
          texte(s, p, true);
        } else kanteSvg.style.opacity = 0;
      }
    });
  }
  let rq = 0; const tick = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; render(); }); };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', () => { messen(); tick(); });
  mq.addEventListener && mq.addEventListener('change', () => { messen(); tick(); });
  striche.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: top0 + i * L + L * .3, behavior: 'smooth' })));
  // Dachlinie ziehen
  if (griff) {
    let y0 = 0, z0 = 0, ziehen = false;
    griff.addEventListener('pointerdown', e => { ziehen = true; y0 = e.clientY; z0 = zug; griff.setPointerCapture(e.pointerId); griff.style.cursor = 'grabbing'; });
    griff.addEventListener('pointermove', e => { if (!ziehen) return; zug = clamp(z0 + (e.clientY - y0) / innerHeight * 100, -45, 45); gezogen = true; render(); });
    const los = () => { ziehen = false; griff.style.cursor = ''; };
    griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los);
    griff.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { zug = clamp(zug + (e.key === 'ArrowUp' ? -5 : 5), -45, 45); gezogen = true; render(); e.preventDefault(); } });
  }
  messen();
  // Sprung zurück aus einer Unterseite: index.html#k3 → Szene 3, Text sichtbar
  const m = location.hash.match(/^#k(\d+)$/);
  if (m) { intro = 1; history.scrollRestoration = 'manual'; requestAnimationFrame(() => { scrollTo(0, top0 + (+m[1] - 1) * L + L * .4); render(); }); }
  else { // Aktion ab der ersten Sekunde: die Dachlinie senkt sich und öffnet das Zuhause darunter
    const t0 = performance.now(); const an = now => { intro = (now - t0 - 150) / 1500; render(); if (intro < 1) requestAnimationFrame(an); }; requestAnimationFrame(an);
  }
  render();
  window.DL = { render, messen, get L() { return L; }, get top0() { return top0; } };
})();
