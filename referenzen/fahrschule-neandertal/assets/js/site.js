/* Fahrschule Neandertal – „Die Fahrstunde“ (Storyboard 1b). Ein Scroll-Takt für alle Kapitel. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const M = window.MEDIA || { vid: {} };
const small = () => innerWidth <= 640;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Kopfzeile + Menü */
const top = $('#top'), sub = document.body.classList.contains('sub');
const sheet = $('#sheet');
$$('[data-open-sheet]').forEach(b => b.addEventListener('click', () => { sheet.hidden = false; b.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; }));
const closeSheet = () => { sheet.hidden = true; document.body.style.overflow = ''; $$('[data-open-sheet]').forEach(b => b.setAttribute('aria-expanded', 'false')); };
$$('[data-close-sheet]').forEach(b => b.addEventListener('click', closeSheet));
$$('#sheet a').forEach(a => a.addEventListener('click', closeSheet));
addEventListener('keydown', e => { if (e.key === 'Escape' && sheet && !sheet.hidden) closeSheet(); });

/* Evolution: Figuren aus dem Vektor holen */
const evoReady = fetch('assets/img/evo.svg').then(r => r.text()).then(t => {
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:1000px';
  host.innerHTML = t; document.body.appendChild(host);
  const svg = host.querySelector('svg');
  const figs = $$('path', svg).map(p => { const b = p.getBBox(); return { d: p.getAttribute('d'), vb: `${b.x - 4} ${b.y - 4} ${b.width + 8} ${b.height + 8}`, w: b.width, h: b.height }; });
  const maxH = Math.max(...figs.map(f => f.h));
  host.remove();
  const one = (f, h = '100%') => `<svg viewBox="${f.vb}" style="height:${(f.h / maxH * 100).toFixed(1)}%" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${f.d}"/></svg>`;
  return { figs, one, full: t };
});

/* Evolutionsleiste: wächst mit dem Kapitel (Eugen 28.11.) */
const bar = $('#evoBar');
let figSlots = [];
evoReady.then(E => {
  const host = $('#evoFigs'); if (host) {
    host.innerHTML = E.figs.map((f, i) => `<div class="evo-fig-slot" data-i="${i}">${E.one(f)}<span class="dot"></span></div>`).join('');
    figSlots = $$('.evo-fig-slot', host);
  }
  $$('[data-fig]').forEach(el => { const f = E.figs[+el.dataset.fig - 1]; el.innerHTML = `<svg viewBox="${f.vb}" fill="currentColor"><path fill-rule="evenodd" d="${f.d}"/></svg>`; });
  const fe = $('#finalEvo'); if (fe) fe.innerHTML = E.full.replace('<svg', '<svg class="evo-full"');
  tick();
});
const chapters = $$('[data-ch]');
let curCh = -1;
function evoUpdate() {
  if (!bar) return;
  const mid = innerHeight * .5; let ch = 0, label = 'Start';
  for (const s of chapters) { const r = s.getBoundingClientRect(); if (r.top <= mid) { ch = +s.dataset.ch; label = s.dataset.label; } }
  const doc = document.documentElement, p = clamp(scrollY / (doc.scrollHeight - innerHeight));
  $('#evoLine').style.setProperty('--p', p.toFixed(4));
  if (ch !== curCh) { figSlots.forEach((s, i) => { s.classList.toggle('on', i <= ch); s.classList.toggle('now', i === ch); }); curCh = ch; }
  $('#evoLabel').innerHTML = `<b>Station</b>${label}`;
  const fe = $('#finalEvo'); bar.classList.toggle('away', !!fe && fe.getBoundingClientRect().top < innerHeight * .8 && fe.getBoundingClientRect().bottom > 0);
}

/* Fortschritt je Sticky-Kapitel */
const prog = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

/* Videos (Scroll spult), nur wenn vorhanden */
const vids = {};
/* Scroll-Filme als Blob laden (V2.88: sonst hängt das Spulen beim Nachladen), erst wenn das Kapitel nah ist */
function loadVid(v) {
  if (v.dataset.req) return; v.dataset.req = 1;
  const k = v.dataset.src, src = M.vid[k], url = small() && src.m ? src.m : src.d;
  fetch(url).then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); v.load(); }).catch(() => { v.src = url; });
  v.addEventListener('loadeddata', () => {
    v.dataset.ok = 1; v.style.opacity = 1;
    if (k === 'f1' && scrollY < 40 && !reduce) { // Film läuft beim Laden kurz an (Aktion ab der ersten Sekunde)
      const t0 = performance.now(); const run = t => { const e = Math.min(1, (t - t0) / 1600); v.introT = e * 1.4; v.currentTime = v.introT; if (e < 1) requestAnimationFrame(run); }; requestAnimationFrame(run);
    }
  }, { once: true });
}
$$('video[data-src]').forEach(v => {
  const k = v.dataset.src; if (!(M.vid && M.vid[k])) return;
  v.hidden = false; v.style.opacity = 0; v.style.transition = 'opacity .6s'; v.muted = true; vids[k] = v;
  const sec = v.closest('section');
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { loadVid(v); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(sec);
});
const scrub = (k, p) => { const v = vids[k]; if (!v || !v.dataset.ok || !v.duration) return; const t = Math.max(v.introT || 0, p * (v.duration - .05)); if (Math.abs(v.currentTime - t) > .03) v.currentTime = t; };

/* 1 Start: Scheibenwischer wischt das Tal weg */
const start = $('#start'), wNext = $('.wiper .next'), blade = $('.wiper .blade');
function wedge(a0, a1) { // Keil um Drehpunkt (50%,120%)
  const pts = ['50% 120%']; const R = 260;
  for (let a = a0; a <= a1 + .01; a += Math.max(3, (a1 - a0) / 16)) { const r = (Math.min(a, a1) - 90) * Math.PI / 180; pts.push(`${50 + Math.cos(r) * R}% ${120 + Math.sin(r) * R}%`); }
  return `polygon(${pts.join(',')})`;
}
function heroTick() {
  if (!start) return; const p = prog(start); start.style.setProperty('--p', p.toFixed(3));
  scrub('f1', clamp(p / .7));
  const w = clamp((p - .62) / .34); const a = -75 + w * 150;
  if (blade) { blade.style.opacity = w > 0 && w < 1 ? 1 : 0; blade.style.transform = `rotate(${a}deg)`; }
  if (wNext) wNext.style.clipPath = w <= 0 ? 'polygon(50% 120%,50% 120%,50% 120%)' : wedge(-75, a);
  const card = $('.hero-card'); if (card) card.style.opacity = 1 - clamp((p - .55) / .12);
  const he = $('.hero-evo'); if (he) he.style.opacity = 1 - clamp((p - .5) / .12);
}

/* Antrag-Checkliste */
const checks = $('#checks');
if (checks) {
  const upd = () => { const vis = $$('.check', checks).filter(c => !c.hidden), ok = vis.filter(c => c.classList.contains('ok')).length; $('#mtxt').textContent = `${ok} von ${vis.length} erledigt${ok === vis.length ? ' – bereit für die Anmeldung!' : ''}`; $('#mbar').style.width = (ok / vis.length * 100) + '%'; };
  $$('.check', checks).forEach(c => c.addEventListener('click', () => { c.classList.toggle('ok'); c.setAttribute('aria-pressed', c.classList.contains('ok')); upd(); }));
  $$('[data-mode]').forEach(t => t.addEventListener('click', () => { $$('[data-mode]').forEach(x => x.setAttribute('aria-selected', x === t)); $$('.check.bf', checks).forEach(c => c.hidden = t.dataset.mode !== 'bf'); upd(); }));
  upd();
}

/* 2 Theorie: heute + nächster Termin */
(() => {
  const now = new Date(), d = now.getDay();
  $$('.tt-day span[data-d]').forEach(s => s.classList.toggle('today', +s.dataset.d === d));
  const plan = [[1, 'Ratingen'], [2, 'Mettmann'], [3, 'Ratingen'], [4, 'Ratingen'], [5, 'Mettmann']];
  const el = $('#nextTheo'); if (!el) return;
  for (let i = 0; i < 8; i++) {
    const day = (d + i) % 7, hit = plan.find(p => p[0] === day);
    if (!hit) continue;
    if (i === 0 && (now.getHours() * 60 + now.getMinutes()) > 19 * 60 + 15) continue;
    const name = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][day];
    el.textContent = `${i === 0 ? 'Heute' : i === 1 ? 'Morgen' : name} 19:00 Uhr Theorie in ${hit[1]} – komm einfach vorbei.`; break;
  }
})();

/* Zahlen + Balken beim Reinscrollen */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const t = e.target; io.unobserve(t);
  if (t.id === 'stats') { $$('[data-count]', t).forEach(n => countUp(n, +n.dataset.count, 0, '')); $$('[data-w]', t).forEach(b => b.style.width = b.dataset.w + '%'); }
  if (t.classList.contains('rating')) {
    const s = parseFloat(t.dataset.score), n = +t.dataset.n;
    countUp($('[data-num]', t), s, 1, ''); countUp($('[data-cnt]', t), n, 0, '');
    $$('.s-fg', t).forEach((g, i) => setTimeout(() => g.style.setProperty('--fill', clamp(s - i) * 100 + '%'), 200 + i * 160));
  }
  if (t.classList.contains('ben')) t.classList.add('in');
  if (t.id === 'chat') chatStart();
  if (t.id === 'finalEvo') $$('.evo-fig', t).forEach((f, i) => { f.style.cssText += `opacity:0;transform:translateY(20px);transition:opacity .6s ${i * .25}s,transform .8s ${i * .25}s cubic-bezier(.2,.8,.2,1.3)`; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.opacity = 1; f.style.transform = 'none'; })); });
}), { threshold: .35 });
function countUp(el, to, dec, suf) {
  if (!el) return; if (reduce) { el.textContent = to.toFixed(dec).replace('.', ',') + suf; return; }
  const t0 = performance.now(), D = 1400;
  const f = t => { const k = clamp((t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = (to * e).toFixed(dec).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') + suf; if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
const star = '<svg viewBox="0 0 24 24"><path class="s-bg" d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z"/><path class="s-fg" d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.3 5.5 22l1.7-7.4-5.7-5 7.5-.7z"/></svg>';
$$('.rating .stars').forEach(s => s.innerHTML = star.repeat(5));
['#stats', '#chat'].forEach(s => $(s) && io.observe($(s)));
$$('.rating,.ben').forEach(e => io.observe(e));
evoReady.then(() => { const fe = $('#finalEvo'); if (fe) setTimeout(() => io.observe(fe), 50); });

/* 3 Klassen: Seitenfenster fährt am Fuhrpark vorbei */
const K = {
  b: { t: 'Klasse B', img: 'kl-b', d: [['Alter', 'ab 18 · mit BF17 ab 17'], ['Theorie', '12 + 2 Doppelstunden'], ['Sonderfahrten', '12 (5 Überland, 4 Autobahn, 3 Nacht)'], ['Fahrzeug', 'Pkw bis 3,5 t · Golf 8, Automatik oder Schalter']] },
  be: { t: 'Klasse BE', img: 'kl-be', d: [['Alter', 'ab 18, Klasse B vorhanden'], ['Sonderfahrten', '5'], ['Fahrzeug', 'Pkw mit Anhänger über 750 kg']] },
  a2: { t: 'Klasse A2 / A', img: 'kl-a2', d: [['Alter', 'A2 ab 18 · A ab 24 oder nach 2 Jahren A2'], ['Theorie', '12 + 4 Doppelstunden'], ['Leistung', 'A2 max. 35 kW'], ['Fahrzeug', 'Honda-Motorräder']] },
  a1: { t: 'Klasse A1', img: 'kl-a1', d: [['Alter', 'ab 16'], ['Theorie', '12 + 4 Doppelstunden'], ['Leistung', 'bis 125 cm³ / 11 kW'], ['Fahrzeug', 'Leichtkraftrad']] },
  m: { t: 'Mofa', img: 'kl-mofa', d: [['Alter', 'ab 15'], ['Prüfung', 'Mofa-Prüfbescheinigung'], ['Fahrzeug', 'Mofa bis 25 km/h']] },
};
const lot = $('#lot'), card = $('#clsCard');
let selK = 'b', manualK = 0;
function showK(k) {
  if (!card || !K[k]) return; selK = k; const c = K[k];
  card.innerHTML = `<img src="assets/img/${c.img}.webp" alt="${c.t}"><div><h3>${c.t}</h3><dl>${c.d.map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl><a href="klassen.html#${k}">Alles zu ${c.t} →</a></div>`;
  $$('.tag').forEach(t => t.setAttribute('aria-pressed', t.dataset.k === k));
}
$$('.tag').forEach(t => t.addEventListener('click', () => { manualK = performance.now(); showK(t.dataset.k); }));
showK('b');
const lotImg = $('#lotimg');
function lotTick() {
  if (!lot || !lotImg) return;
  const sec = $('#klassen'), p = prog(sec);
  const W = lot.clientWidth, H = lot.clientHeight, ratio = 3584 / 2016;
  let iw = Math.max(W, H * ratio), ih = iw / ratio; if (ih < H) { ih = H; iw = H * ratio; }
  const pan = (iw - W) * (small() ? p : .15 + p * .7) ;
  const x0 = -Math.min(iw - W, pan), y0 = (H - ih) / 2;
  lotImg.style.cssText = `width:${iw}px;height:${ih}px;object-fit:fill;transform:translate3d(${x0}px,${y0}px,0)`;
  let best = null, bd = 1e9;
  $$('.tag').forEach(t => { const x = x0 + iw * t.dataset.x / 100, y = y0 + ih * (t.dataset.y - (small() ? 7 : 0)) / 100; t.style.left = x + 'px'; t.style.top = y + 'px'; const dd = Math.abs(x - W * .5); if (dd < bd) { bd = dd; best = t.dataset.k; } t.style.visibility = x < 20 || x > W - 20 ? 'hidden' : ''; });
  if (small() && best && best !== selK && performance.now() - manualK > 2500) showK(best);
}
if (lot) lot.parentElement.style.height = small() ? '320vh' : '200vh';

/* 4 Weg: Rückspiegel + Stufen */
const weg = $('#weg'), mirror = $('#mirror'), steps = $$('#steps .step');
function wegTick() {
  if (!weg) return; const p = prog(weg);
  if (mirror) mirror.style.setProperty('--s', (2.3 - clamp(p / .3) * 1.3).toFixed(3));
  steps.forEach((s, i) => { const a = .18 + i * .14, f = clamp((p - a) / .14); s.classList.toggle('done', f > .5); s.style.setProperty('--f', i === 0 ? 0 : clamp((p - (a - .14)) / .14).toFixed(3)); });
}

/* 5 Autobahn: Sonderfahrten zählen, Sonne blendet */
const auto = $('#autobahn');
function autoTick() {
  if (!auto) return; const p = prog(auto);
  scrub('f2', p);
  const n = Math.round(clamp((p - .08) / .6) * 12); const el = $('#sfNum'); if (el && el.textContent != n) el.textContent = n;
  const img = $('#p5img'); if (img && !vids.f2) img.style.transform = `scale(${1 + p * .12})`;
  const fl = $('#flash'); if (fl) fl.style.opacity = clamp((p - .82) / .16).toFixed(3);
}

/* Kinetik-Reihen */
const kin = $('.kin');
function kinTick() { if (!kin) return; const r = kin.getBoundingClientRect(), p = clamp(1 - (r.bottom) / (innerHeight + r.height)); $$('.kin-row', kin).forEach(row => row.style.setProperty('--x', `${(+row.dataset.dir) * (p * 30 - 15)}%`)); }

/* 6 Geschafft: Karte fliegt ins Museum */
const done = $('#geschafft'), cf = $('#cardFly');
function doneTick() {
  if (!done) return; const p = prog(done);
  scrub('f3', clamp(p / .7));
  const img = $('#p6img'); if (img && !vids.f3) img.style.transform = `scale(${1.04 - p * .04})`;
  if (cf) { const k = clamp((p - .55) / .45); cf.style.opacity = k > 0 && k < .98 ? 1 : 0; const W = innerWidth, H = innerHeight;
    const sx = small() ? .5 : .27; cf.style.left = (W * sx + k * W * (.95 - sx)) + 'px'; cf.style.top = (H * .47 + k * H * .58) + 'px';
    cf.style.transform = `translate(-50%,-50%) rotate(${-12 + k * 22}deg) scale(${1 + k * .5})`; }
}

/* Zitate (Beispiele) im Wechsel */
const qs = $$('#quotes .q'); let qi = 0;
if (qs.length > 1 && !reduce) setInterval(() => { qs[qi].classList.remove('on'); qi = (qi + 1) % qs.length; qs[qi].classList.add('on'); }, 5200);

/* 8 Karriere: Bewerbung in 60 Sekunden (Demo, sendet nichts) */
const chat = $('#chat'); let chatOn = false;
function bub(txt, side = 'l') { const b = document.createElement('div'); b.className = `bub ${side}`; b.textContent = txt; chat.appendChild(b); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('in'))); return b; }
function chips(opts, cb) { const c = document.createElement('div'); c.className = 'chips'; opts.forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o; b.onclick = () => { c.remove(); bub(o, 'r'); setTimeout(() => cb(o), 500); }; c.appendChild(b); }); chat.appendChild(c); }
function chatStart() {
  if (!chat || chatOn) return; chatOn = true;
  $$('.bub', chat).forEach((b, i) => setTimeout(() => b.classList.add('in'), 200 + i * 500));
  const first = $('[data-a="1"]', chat); if (!first) return;
  first.style.opacity = 0; setTimeout(() => { first.style.transition = 'opacity .5s'; first.style.opacity = 1; }, 1300);
  $$('button', first).forEach(b => b.onclick = () => { first.remove(); bub(b.textContent, 'r'); setTimeout(step2, 500); });
}
function step2() { bub('Ab wann könntest du starten?'); chips(['Sofort', 'In 1–3 Monaten', 'Später'], step3); }
function step3() {
  bub('Wie erreichen wir dich? Wir rufen innerhalb von 24 Stunden zurück.');
  const f = document.createElement('form'); f.innerHTML = '<input name="kontakt" placeholder="Name + Telefon" aria-label="Name und Telefonnummer" required><button class="btn btn-or" type="submit" style="min-height:48px;padding:0 18px">Senden</button>';
  f.onsubmit = e => { e.preventDefault(); const v = f.kontakt.value; f.remove(); bub(v, 'r'); setTimeout(() => bub('Danke! Willkommen an Bord. (Demo – es wurde nichts gesendet.)'), 600); };
  chat.appendChild(f);
}

/* 9 Ziel: Route + Öffnungsstatus */
const route = $('#route'), rider = $('#rider'), navi = $('#navi');
let RL = 0; if (route) { RL = route.getTotalLength(); route.style.setProperty('--len', RL); }
function naviTick() {
  if (!navi || !route) return; const r = navi.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (innerHeight * .9));
  route.style.setProperty('--p', p.toFixed(3)); const pt = route.getPointAtLength(RL * p); rider.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
  $$('.loc').forEach(l => l.classList.toggle('on', (l.dataset.loc === 'r' && p < .5) || (l.dataset.loc === 'm' && p >= .5)));
}
(() => {
  const n = new Date(), d = n.getDay(), m = n.getHours() * 60 + n.getMinutes();
  const open = { r: d >= 1 && d <= 5 ? [960, 1140] : d === 6 ? [600, 780] : null, m: d >= 1 && d <= 5 ? [960, 1140] : d === 6 ? [540, 720] : null };
  $$('.loc').forEach(l => { const o = open[l.dataset.loc], e = $('[data-open]', l); if (!e) return; const isO = o && m >= o[0] && m < o[1]; e.textContent = isO ? 'Büro geöffnet' : 'Büro gerade zu'; e.classList.toggle('open', !!isO); });
})();

/* YouTube erst nach Klick */
$$('[data-yt]').forEach(b => b.addEventListener('click', () => { b.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0" title="Film der Fahrschule Neandertal" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`; }, { once: true }));

/* Ein Takt für alles */
let raf = 0;
function tick() {
  raf = 0;
  
  heroTick(); lotTick(); wegTick(); autoTick(); kinTick(); doneTick(); { const ks = $('#karriere'); if (ks) scrub('f4', prog(ks)); } naviTick(); evoUpdate();
}
if (top) top.classList.add('solid');
addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(tick); });
tick();
})();
