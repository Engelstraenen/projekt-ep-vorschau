/* SERVICE POINT V5 „Klare Sicht“ – Seite. Hero zum Selberwischen, Scheiben mit Abzieher-Übergang, Scroll-Filme, Rechner. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = () => innerWidth < 760;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ---------- Kopfzeile, Menü ---------- */
const nav = $('.nav');
const onNav = () => nav && nav.classList.toggle('on', scrollY > 40);
addEventListener('scroll', onNav, { passive: true }); onNav();
const menu = $('.menu');
$$('[data-menu]').forEach(b => b.addEventListener('click', () => { const o = !menu.classList.contains('open'); menu.classList.toggle('open', o); document.body.style.overflow = o ? 'hidden' : ''; }));
$$('.menu a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); document.body.style.overflow = ''; }));

/* ---------- Gewerblich / Privat: stellt die ganze Seite um ---------- */
const MODE_MSG = { gewerblich: 'Ansicht Gewerblich: Leistungen für Firmen zuerst.', privat: 'Ansicht Privat: Leistungen für Wohnanlagen und Hausverwaltungen zuerst.' };
const setMode = (m, user) => {
  document.documentElement.dataset.mode = m;
  $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $$('[data-only]').forEach(e => e.hidden = e.dataset.only !== m);
  $$('[data-og]').forEach(e => e.style.order = m === 'privat' ? e.dataset.op : e.dataset.og);
  $$('.tile[data-og]').forEach(t => { const r = +(m === 'privat' ? t.dataset.op : t.dataset.og); t.querySelector('.n').textContent = String(r).padStart(2, '0'); t.classList.toggle('top', r <= 4); });
  const msg = $('#msg'); if (msg) msg.placeholder = m === 'privat' ? msg.dataset.phP : msg.dataset.phG;
  document.dispatchEvent(new CustomEvent('spmode', { detail: { m, user } }));
  try { localStorage.spMode = m; } catch (e) {}
  if (user) toast(MODE_MSG[m]);
};
$$('.seg button').forEach(b => b.addEventListener('click', () => { if (document.documentElement.dataset.mode !== b.dataset.mode) setMode(b.dataset.mode, true); }));
const modeStart = (() => { const q = new URLSearchParams(location.search).get('modus'); if (q === 'privat' || q === 'gewerblich') return q; try { return localStorage.spMode || 'gewerblich'; } catch (e) { return 'gewerblich'; } })();

/* ---------- Einblenden ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .25 });
$$('.rv,.kin,.fact,.tm,.rv-card').forEach(e => io.observe(e));

/* ---------- Zähler ---------- */
const cio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const el = e.target, to = parseFloat(el.dataset.count), dec = (el.dataset.dec | 0), t0 = performance.now(), d = 1600;
  const f = t => { const p = clamp((t - t0) / d), v = to * ease(p); el.textContent = v.toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (p < 1) requestAnimationFrame(f); };
  RM ? el.textContent = to.toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : requestAnimationFrame(f);
}), { threshold: .5 });
$$('[data-count]').forEach(e => cio.observe(e));
$$('.stars i').forEach(i => { const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { i.style.width = i.dataset.w; o.disconnect(); } }); o.observe(i); });
$$('.donut .fg').forEach(c => { const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { const L = 2 * Math.PI * 64; c.style.strokeDasharray = (L * parseFloat(c.dataset.v)) + ' ' + L; o.disconnect(); } }); o.observe(c); });

/* ---------- HERO: verstaubte Scheibe, Abzieher wischt ---------- */
const hero = $('.hero');
if (hero) {
  const cv = $('canvas', hero), ctx = cv.getContext('2d'), img = $('picture img', hero), sq = $('.squeegee', hero);
  const dust = new Image(); dust.src = hero.dataset.dust;
  let W, H, ready = false, auto = 0, cleaned = 0;
  const paintDust = () => {
    if (!img.complete || !img.naturalWidth) return; const dOK = dust.complete && dust.naturalWidth;
    const r = devicePixelRatio > 1.5 ? 1.5 : 1; W = cv.width = Math.round(hero.clientWidth * r); H = cv.height = Math.round(hero.clientHeight * r);
    ctx.globalCompositeOperation = 'source-over';
    // verschleiertes Foto: weich, hell, entsättigt
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    ctx.filter = 'blur(' + Math.round(10 * r) + 'px) saturate(.35) brightness(1.08) contrast(.82)';
    ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih); ctx.filter = 'none';
    ctx.globalAlpha = .42; ctx.globalCompositeOperation = 'multiply';
    if (dOK) { const ds = Math.max(W / dust.naturalWidth, H / dust.naturalHeight); ctx.drawImage(dust, (W - dust.naturalWidth * ds) / 2, (H - dust.naturalHeight * ds) / 2, dust.naturalWidth * ds, dust.naturalHeight * ds); }
    else { for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(140,128,110,${Math.random() * .22})`; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 2.2 * r, 0, 7); ctx.fill(); } }
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .38; ctx.fillStyle = '#e6ebee'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
    ready = true;
  };
  // ein Abzieher-Zug: breites Band mit leicht nasser Kante
  const blade = (x, y, ang, len) => {
    const r = W / hero.clientWidth;
    ctx.save(); ctx.translate(x * r, y * r); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, -len * r / 2, 0, len * r / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.06, 'rgba(0,0,0,1)'); g.addColorStop(.94, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-14 * r, -len * r / 2, 28 * r, len * r); ctx.restore();
  };
  let last = null;
  const wipeTo = (x, y) => {
    if (!ready) return;
    const len = mobile() ? 170 : 260, ang = -0.42;
    if (last) { const dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(d / 6)); for (let i = 1; i <= n; i++) blade(last.x + dx * i / n, last.y + dy * i / n, ang, len); }
    else blade(x, y, ang, len);
    last = { x, y }; cleaned += 1;
    sq.style.opacity = 1; sq.style.transform = `translate(${x - 75}px,${y - 30}px) rotate(${ang * 57.3 + 90}deg)`;
  };
  const autoStroke = () => {
    // Startzug: diagonal von links oben nach rechts unten über die Überschrift
    const w = hero.clientWidth, h = hero.clientHeight, t0 = performance.now(), d = RM ? 1 : 1800;
    const p0 = { x: -60, y: h * .18 }, p1 = { x: w + 60, y: h * .78 };
    last = null;
    const f = t => { const p = ease(clamp((t - t0) / d)); wipeTo(p0.x + (p1.x - p0.x) * p, p0.y + (p1.y - p0.y) * p); if (p < 1) requestAnimationFrame(f); else { last = null; sq.style.opacity = 0; auto = 1; } };
    requestAnimationFrame(f);
  };
  const start = () => { paintDust(); if (ready) setTimeout(autoStroke, RM ? 0 : 450); };
  let started = false; const whenReady = () => { if (!started && img.complete && (dust.complete || dust._err)) { started = true; start(); } };
  dust.addEventListener('error', () => { dust._err = 1; whenReady(); });
  img.addEventListener('load', whenReady); dust.addEventListener('load', whenReady); whenReady();
  const pos = e => { const b = hero.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  cv.addEventListener('pointermove', e => { if (!auto) return; if (e.pointerType === 'mouse' || e.buttons) { const p = pos(e); wipeTo(p.x, p.y); } });
  cv.addEventListener('pointerdown', e => { if (!auto) return; last = null; const p = pos(e); wipeTo(p.x, p.y); });
  cv.addEventListener('pointerleave', () => { last = null; sq.style.opacity = 0; });
  cv.addEventListener('pointerup', () => { last = null; });
  let rw = innerWidth; addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 60) { rw = innerWidth; ready = false; start(); } });
}

/* ---------- Scheiben: Abzieher-Übergang + Scroll-Film ---------- */
const panes = $$('.pane');
const bladeSVG = '<svg viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="34" width="192" height="12" rx="3" fill="#1f252b"/><rect x="2" y="24" width="196" height="14" rx="4" fill="#5b93b8"/><rect x="88" y="0" width="24" height="28" rx="6" fill="#2f6489"/><rect x="92" y="-60" width="16" height="66" rx="5" fill="#c9d3da"/></svg>';
panes.forEach((p, i) => {
  const st = $('.stage', p);
  if (i > 0) { const b = document.createElement('div'); b.className = 'blade'; b.innerHTML = bladeSVG; st.appendChild(b); p._blade = b; }
});
// Filme: Blob laden, per Scroll spulen
const vids = $$('video[data-scrub]');
const pickSrc = v => mobile() ? v.dataset.m : v.dataset.d;
const loaded = new Set();
const loadVid = v => {
  if (loaded.has(v)) return; loaded.add(v);
  fetch(pickSrc(v)).then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); v.load(); v.pause(); v._ok = true; }).catch(() => { v.src = pickSrc(v); v._ok = true; });
};
const vio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) loadVid(e.target); }), { rootMargin: '150% 0px' });
vids.forEach(v => vio.observe(v));

let ticking = false;
const frame = () => {
  ticking = false;
  const vh = innerHeight;
  panes.forEach((p, i) => {
    const r = p.getBoundingClientRect(), st = $('.stage', p);
    // Eintritt: Scheibe wird von einem Abzieher-Zug freigelegt
    if (i > 0) {
      const e = clamp(1 - r.top / vh);           // 0 = unten, 1 = oben angekommen
      const entering = r.top > 0 && r.top < vh;
      if (entering) { st.classList.add('fx'); } else st.classList.remove('fx');
      if (e <= 0) { st.style.clipPath = 'polygon(0 0,0 0,0 100%,0 100%)'; st.style.visibility = 'hidden'; }
      else if (e >= 1) { st.style.clipPath = 'none'; st.style.visibility = ''; }
      else {
        st.style.visibility = '';
        const k = ease(e), sk = 22;                   // Schräge in % der Breite
        const x = -sk + k * (100 + 2 * sk);
        st.style.clipPath = `polygon(0 0,${x + sk}% 0,${x}% 100%,0 100%)`;
      }
      const b = p._blade;
      if (b) {
        if (e > 0 && e < 1) {
          const k = ease(e), sk = 22, x = -sk + k * (100 + 2 * sk), w = innerWidth;
          const ang = Math.atan2(vh, -(sk / 100) * w);  // Winkel der Kante
          const cx = (x + sk / 2) / 100 * w, cy = vh / 2;
          b.style.opacity = 1; b.style.width = Math.hypot(vh, sk / 100 * w) * 1.04 + 'px';
          b.style.transform = `translate(${cx - b.offsetWidth / 2}px,${cy - b.offsetHeight / 2}px) rotate(${ang * 57.2958}deg)`;
        } else b.style.opacity = 0;
      }
    }
    // Film spulen: über die Strecke ab Ankunft oben bis 100vh vor Ende
    const v = $('video[data-scrub]', p);
    if (v && v._ok && v.duration) {
      const run = p.offsetHeight - vh - vh;           // letzte 100vh = Übergang zur nächsten
      const prog = clamp(-r.top / Math.max(run, 1));
      const t = prog * (v.duration - .05);
      if (Math.abs(v.currentTime - t) > .03) { v.currentTime = t; }
      st.style.setProperty('--p', prog);
    }
  });
  // Vorher/Nachher-Wisch über Scroll (Winter/Sommer)
  $$('[data-scrollwipe]').forEach(el => {
    const p = el.closest('.pane'), r = p.getBoundingClientRect(), run = p.offsetHeight - 2 * vh;
    const prog = clamp((-r.top) / Math.max(run, 1));
    el.style.setProperty('--x', (100 - prog * 100) + '%');
  });
};
const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); req();

/* ---------- Vorher/Nachher mit Griff (Praxis) ---------- */
$$('.ba[data-drag]').forEach(ba => {
  const set = x => { const b = ba.getBoundingClientRect(); ba.style.setProperty('--x', clamp((x - b.left) / b.width, .02, .98) * 100 + '%'); };
  const h = $('.grip', ba); let drag = false;
  h.addEventListener('pointerdown', e => { drag = true; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointermove', e => drag && set(e.clientX));
  h.addEventListener('pointerup', () => drag = false);
  ba.addEventListener('click', e => { if (e.target.closest('.cap')) return; set(e.clientX); });
  h.addEventListener('keydown', e => { const cur = parseFloat(getComputedStyle(ba).getPropertyValue('--x')) || 50; if (e.key === 'ArrowLeft') ba.style.setProperty('--x', Math.max(2, cur - 5) + '%'); if (e.key === 'ArrowRight') ba.style.setProperty('--x', Math.min(98, cur + 5) + '%'); });
  // kleiner Hinweis-Wisch beim ersten Sichtkontakt
  const o = new IntersectionObserver(es => { if (es[0].isIntersecting && !RM) { o.disconnect(); let t0 = performance.now(); const f = t => { const p = clamp((t - t0) / 1600); ba.style.setProperty('--x', (50 + Math.sin(p * Math.PI * 2) * 18) + '%'); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); } }, { threshold: .6 });
  o.observe(ba);
});

/* ---------- Leistungs-Kacheln: Staub wegwischen beim Drüberfahren ---------- */
$$('.tile').forEach(t => {
  const c = document.createElement('canvas'); t.prepend(c);
  const draw = () => { const r = 1; c.width = t.clientWidth * r; c.height = t.clientHeight * r; const x = c.getContext('2d'); x.fillStyle = 'rgba(214,220,224,.7)'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(150,140,125,${Math.random() * .16})`; x.beginPath(); x.arc(Math.random() * c.width, Math.random() * c.height, Math.random() * 2.4, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; };
  draw();
  let lp = null;
  const wipe = (px, py) => { const x = c.getContext('2d'); x.lineWidth = 58; x.lineCap = 'round'; x.strokeStyle = '#000'; x.beginPath(); x.moveTo(lp ? lp.x : px, lp ? lp.y : py); x.lineTo(px, py); x.stroke(); lp = { x: px, y: py }; };
  t.addEventListener('pointermove', e => { const b = t.getBoundingClientRect(); wipe(e.clientX - b.left, e.clientY - b.top); });
  t.addEventListener('pointerleave', () => lp = null);
  // auf Touch-Geräten wischt sich die Kachel beim Reinscrollen selbst sauber
  const o = new IntersectionObserver(es => { if (es[0].isIntersecting && (matchMedia('(hover:none)').matches || RM)) { o.disconnect(); let k = 0; const w = c.width, h = c.height; const f = () => { k++; wipe(-20 + (w + 40) * k / 24, h * (.15 + .7 * (k % 2))); if (k < 24) requestAnimationFrame(f); else { c.style.transition = 'opacity .8s'; c.style.opacity = 0; } }; lp = { x: -20, y: h * .15 }; requestAnimationFrame(f); } }, { threshold: .7 });
  o.observe(t);
});

/* ---------- Rechner: Fläche, Intervall, Betriebsferien ---------- */
const calc = $('#calc');
if (calc) {
  const RW = { buero: [150, 110], praxis: [110, 90], treppe: [140, 120], glas: [0, 0] };
  const out = () => {
    const f = new FormData(calc), art = f.get('art'), m2 = +f.get('m2'), x = +f.get('x'), fe = +f.get('fe');
    $('#m2v').textContent = m2.toLocaleString('de-DE'); $('#xv').textContent = x; $('#fev').textContent = fe;
    const per = x >= 5 ? RW[art][0] : RW[art][1];
    let h, nights = Math.round((52 - fe) * x);
    if (art === 'glas') { h = m2 / 60; $('#einheit').textContent = 'Stunden je Glasreinigung'; $('#rw').textContent = 'ca. 60 m² Glas/h (Richtwert)'; $('#n').textContent = Math.round(52 / Math.max(1, 52 / (x * 2))) + ' Einsätze/Jahr'; }
    else { h = m2 / per * nights / 12; $('#einheit').textContent = 'Reinigungsstunden pro Monat'; $('#rw').textContent = per + ' m²/h Richtwert (' + (x >= 5 ? 'tägliche' : 'seltenere') + ' Reinigung)'; $('#n').textContent = nights + ' Einsätze/Jahr'; }
    $('#h').textContent = (Math.round(h * 2) / 2).toLocaleString('de-DE', { maximumFractionDigits: 1 });
    $('#sum').value = `Objekt: ${calc.querySelector('[name=art]:checked').dataset.l}, ${m2} m², ${x}×/Woche, ${fe} Wochen Pause, ca. ${$('#h').textContent} ${$('#einheit').textContent}, Kundenart: ${document.documentElement.dataset.mode === 'privat' ? 'Privat / Wohnanlage' : 'Gewerblich'}`;
  };
  calc.addEventListener('input', out);
  const preset = m => {
    const P = m === 'privat' ? { art: 'treppe', m2: 150, x: 1, fe: 0 } : { art: 'buero', m2: 400, x: 5, fe: 3 };
    calc.querySelector(`[name=art][value=${P.art}]`).checked = true;
    $('#m2').value = P.m2; $('#x').value = P.x; $('#fe').value = P.fe; out();
  };
  document.addEventListener('spmode', e => preset(e.detail.m));
  $('#send').addEventListener('click', e => {
    e.preventDefault();
    const n = $('#nm').value.trim(), t = $('#tel').value.trim();
    if (!n || !t) { toast('Bitte Name und Telefon eintragen.'); return; }
    const body = encodeURIComponent(`${$('#sum').value}\nName: ${n}\nTelefon: ${t}\nNachricht: ${$('#msg').value}`);
    location.href = `mailto:info@service-point-ratingen.de?subject=${encodeURIComponent('Anfrage über die Webseite (' + (document.documentElement.dataset.mode === 'privat' ? 'Privat' : 'Gewerblich') + ')')}&body=${body}`;
  });
}
function toast(m) { const t = $('.toast'); if (!t) return alert(m); t.textContent = m; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => t.hidden = true, 3200); }

/* ---------- Bewerbung in 60 Sekunden ---------- */
const mod = $('#bewerben');
if (mod) {
  let step = 0, t0 = 0, iv;
  const show = () => { $$('.q', mod).forEach((q, i) => q.classList.toggle('on', i === step)); $$('.steps i', mod).forEach((s, i) => s.classList.toggle('on', i <= step)); };
  $$('[data-apply]').forEach(b => b.addEventListener('click', () => { step = 0; show(); mod.showModal(); t0 = Date.now(); clearInterval(iv); iv = setInterval(() => { const s = Math.max(0, 60 - Math.round((Date.now() - t0) / 1000)); $('.timer', mod).textContent = s + ' s'; }, 500); }));
  $$('.q [data-next]', mod).forEach(b => b.addEventListener('click', () => { step++; show(); }));
  $$('.q .chips input', mod).forEach(i => i.addEventListener('change', () => setTimeout(() => { if (step < 3) { step++; show(); } }, 250)));
  $('#ap-send', mod).addEventListener('click', e => {
    e.preventDefault();
    const f = new FormData($('form', mod)); const n = f.get('an'), t = f.get('at');
    if (!n || !t) { toast('Bitte Name und Telefon eintragen.'); return; }
    const body = encodeURIComponent(`Bewerbung über die Webseite\nBereich: ${f.get('bereich')}\nStunden: ${f.get('std')}\nFührerschein: ${f.get('fs')}\nName: ${n}\nTelefon: ${t}`);
    location.href = `mailto:info@service-point-ratingen.de?subject=${encodeURIComponent('Bewerbung: ' + f.get('bereich'))}&body=${body}`;
  });
  mod.addEventListener('close', () => clearInterval(iv));
}
$$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
setMode(modeStart, false);
})();
