import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 860px)').matches;
const touch = matchMedia('(pointer: coarse)').matches; // Handy/Tablet: natürliches Scrollen, kein Smooth-Scroll, kein Einrasten
const N = mobile ? 14000 : 80000; // mobil deutlich weniger Teilchen
const SAT0 = Math.floor(N * .91); // die letzten 9 % der Teilchen bilden am Ende den großen Papierflieger am "Projekt starten"-Button

// ---------- Text-Choreografie: Texte in Buchstaben/Wörter zerlegen, damit sie sich mit dem Schwarm aufbauen ----------
// Jede Überschrift bekommt eine eigene Bewegungsart, pro Seitenaufruf zufällig verteilt (nie zweimal hintereinander dieselbe):
// swarm = Buchstaben fliegen wie Teilchen ein · right/left = von der Seite · drop = fallen von oben · zoom = aus der Tiefe
// flip = kippen auf · mask = sinken aus einer Kante · blur = werden scharf (Manifest)
const manifest = document.getElementById('manifest');
const H2_POOL = ['swarm', 'right', 'left', 'drop', 'zoom', 'flip', 'mask'];
const CHAR_STYLES = new Set(['swarm', 'right', 'drop', 'flip', 'type']);
let lastStyle = '';
const pickStyle = () => { let st; do st = H2_POOL[Math.floor(Math.random() * H2_POOL.length)]; while (st === lastStyle); lastStyle = st; return st; };
const rnd = (a) => ((Math.random() - .5) * a);
function splitText(el, how, opts = {}) {
  const chars = CHAR_STYLES.has(how);
  const make = (txt) => {
    const c = document.createElement('span'); c.className = 'rv t-' + how; c.textContent = txt;
    if (how === 'swarm' || how === 'drop' || how === 'right') { c.style.setProperty('--dx', rnd(2.4).toFixed(2) + 'em'); c.style.setProperty('--dy', rnd(1.8).toFixed(2) + 'em'); c.style.setProperty('--r', rnd(80).toFixed(0) + 'deg'); }
    if (how === 'drift') c.style.setProperty('--px', opts.px);
    if (how === 'swarm' || how === 'drop') c.dataset.jit = '1';
    return c;
  };
  const walk = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === 1) return walk(n);
    if (n.nodeType !== 3 || !n.textContent.trim()) return;
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { frag.append(w); return; }
      if (chars) { const wd = document.createElement('span'); wd.className = 'wd'; for (const ch of w) wd.append(make(ch)); frag.append(wd); }
      else if (how === 'mask') { const mk = document.createElement('span'); mk.className = 'mk'; mk.append(make(w)); frag.append(mk); }
      else frag.append(make(w));
    });
    n.replaceWith(frag);
  });
  walk(el);
}
const textSecs = [];
document.querySelectorAll('main > section[data-key]').forEach((sec) => {
  if (sec.id === 'intro') return; // die Startseite hat ihre eigene Einblendung
  const own = (sel) => [...sec.querySelectorAll(sel)].filter((e) => !e.closest('#answer, #team, #kundenreferenzen') && !e.closest('.rv'));
  // Kicker sind Flex-Container mit Abstand: reinen Text erst in einen Span packen, sonst würde jedes Wort zum eigenen Flex-Element
  own('.kicker').slice(0, 1).forEach((e) => { if (!e.children.length) e.innerHTML = `<span>${e.innerHTML}</span>`; splitText(e, 'type'); });
  own('h2').forEach((e) => splitText(e, sec.id === 'manifest' ? 'blur' : sec.id === 'kontakt' ? (mobile || touch ? 'fog' : 'swarm') : pickStyle())); // Schluss-Slogan: Buchstaben wie Schwarm-Teilchen; mobil/Touch ruhiger (Wörter blenden weich ein, keine fliegenden Buchstaben)
  const pDir = Math.random() < .5 ? 1 : -1, pStyle = Math.random() < .35 ? 'fog' : 'drift';
  own('.copy > p:not(.kicker), .section-head > p:not(.kicker), #lab .head > p, #manifest .lead').forEach((e) => splitText(e, sec.id === 'manifest' ? 'blur' : pStyle, { px: (pDir * (.6 + Math.random() * .8)).toFixed(2) + 'em' }));
  const ang = Math.random() * Math.PI * 2, bx = (Math.cos(ang) * 46).toFixed(0) + 'px', by = (Math.sin(ang) * 30).toFixed(0) + 'px';
  own('dl.chain > div, .copy > .plat, .copy > .more, .copy > .sub, .tabs, ol.steps > li, .principles > div, .prices > a, #faq details, .mf-index a, #kontakt .ctas').forEach((e) => { e.classList.add('rv', 't-block'); e.style.setProperty('--bx', bx); e.style.setProperty('--by', by); });
  const els = [...sec.querySelectorAll('.rv')];
  if (!els.length) return;
  els.forEach((e, i) => e.style.setProperty('--i', (i + (e.dataset.jit ? (Math.random() - .5) * 9 : (Math.random() - .5) * 1.5)).toFixed(2)));
  sec.dataset.text = '';
  sec.style.setProperty('--n', els.length);
  sec.style.setProperty('--w', Math.max(4, Math.round(els.length * .2)));
  textSecs.push(sec);
});

// ---------- Smooth Scroll ----------
let lenis = null;
if (!reduced && !touch) {
  try {
    const { default: Lenis } = await import('/assets/vendor/lenis/lenis.mjs');
    lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.65, touchMultiplier: 1.8, autoRaf: false }); // direkter: weniger Nachlauf, mehr Weg pro Mausrad-Raste
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      e.preventDefault(); lenis.scrollTo(id, { duration: 2 });
    }));
  window.__lenis = lenis; } catch { lenis = null; }
}

// ---------- Formen ----------
const R = Math.random;
const gauss = () => (R() + R() + R() - 1.5) / 1.5;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ease = (x) => { x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
function build(parts) {
  const pos = new Float32Array(N * 3), total = parts.reduce((s, p) => s + p[0], 0);
  for (let i = 0; i < N; i++) {
    let r = R() * total, k = 0;
    while (r > parts[k][0] && k < parts.length - 1) { r -= parts[k][0]; k++; }
    const v = parts[k][1](); pos[i * 3] = v[0]; pos[i * 3 + 1] = v[1]; pos[i * 3 + 2] = v[2];
  }
  return { pos, col: null };
}
const ball = (cx, cy, cz, r) => () => { const u = R() * 2 - 1, a = R() * 6.2832, s = Math.sqrt(1 - u * u), rr = r * Math.cbrt(R()); return [cx + rr * s * Math.cos(a), cy + rr * u, cz + rr * s * Math.sin(a)]; };
const makers = {
  cloud: () => build([[1, () => { const r = Math.pow(R(), 1.6) * 2.4, u = R() * 2 - 1, a = R() * 6.28, s = Math.sqrt(1 - u * u); return [r * s * Math.cos(a) * 1.4, r * u * .8, r * s * Math.sin(a)]; }]]),
  stream: () => build([[1, () => { const t = R() * 2 - 1, th = .16 * (1 - Math.abs(t) * .5); return [t * 6.2 + gauss() * th, Math.sin(t * 2.6) * .6 + gauss() * th, Math.cos(t * 1.9) * .9 + gauss() * th]; }]]),
  dust: () => build([[.018, () => [(R() - .5) * 16, (R() - .5) * 9, -3 - R() * 5]], [.982, ball(0, 0, -500, 1)]]),
  stairs: () => build([
    ...Array.from({ length: 7 }, (_, i) => { const x = -2.4 + i * .8, h = .3 + i * .38; return [h, () => [x + (R() - .5) * .58, -1.45 + R() * h, (R() - .5) * .58]]; }),
    [.18, ball(2.4, 1.45, 0, .14)],
  ]),
  ring: () => build([[1, () => { const a = R() * 6.28, b = R() * 6.28, r = .3 * Math.sqrt(R()); return [(1.6 + r * Math.cos(b)) * Math.cos(a), (1.6 + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b)]; }]]),
  flock1: () => build([[1, () => [gauss() * 1.15, gauss() * .5, gauss() * .7]]]),
  flock3: () => build([[1, () => [(R() * 2 - 1) * 1.45, gauss() * .42, gauss() * .14]]]), // Tintenfläche (Siebdruck)
  flock2: () => build([[1, () => { const a = R() * 6.2832, r = 1 + gauss() * .32; return [Math.cos(a) * r, Math.sin(a) * r, gauss() * .4]; }]]),
  cube: () => build([[1, () => { const f = Math.floor(R() * 6), ax = f >> 1, v = [(R() - .5) * 2.2, (R() - .5) * 2.2, (R() - .5) * 2.2]; v[ax] = (f & 1 ? 1.1 : -1.1); return v; }]]),
};
async function textShape(txt, colorFn) {
  const c = document.createElement('canvas'); c.width = 1000; c.height = 420;
  const g = c.getContext('2d'); g.font = `700 360px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, 500, 225);
  const d = g.getImageData(0, 0, c.width, c.height).data, pts = [];
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 140) pts.push([x, y]);
  const pos = new Float32Array(N * 3), col = colorFn ? new Float32Array(N * 3) : null;
  const split = (500 - g.measureText(txt).width / 2 + g.measureText(txt[0]).width) / 1000; // Grenze erstes/zweites Zeichen: X komplett blau
  for (let i = 0; i < N; i++) {
    const p = pts[Math.floor(R() * pts.length)];
    pos[i * 3] = (p[0] - 500) / 118 + gauss() * .01; pos[i * 3 + 1] = -(p[1] - 215) / 118 + gauss() * .01; pos[i * 3 + 2] = gauss() * .14;
    if (col) col.set(colorFn(p[0] / 1000, split), i * 3);
  }
  return { pos, col };
}
const IMG_W = 4.5, IMG_H = 3.0;
const imgCache = {};
const loadImg = (name) => imgCache[name] ||= new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = `img/kapitel/${name}-640.webp`; });
async function imageShape(name) {
  const im = await loadImg(name);
  const W = 300, H = 200, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = R(), v = R(), x = Math.min(W - 1, Math.floor(u * W)), y = Math.min(H - 1, Math.floor(v * H)), o = (y * W + x) * 4;
    const r = d[o] / 255, gg = d[o + 1] / 255, b = d[o + 2] / 255, lum = .3 * r + .59 * gg + .11 * b;
    pos[i * 3] = (u - .5) * IMG_W; pos[i * 3 + 1] = (.5 - v) * IMG_H; pos[i * 3 + 2] = (lum - .5) * .45 + gauss() * .02;
    col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
  }
  return { pos, col };
}
const epColor = (u, s = .5) => u < s ? [.114, .114, .122] : [0, .443, .89];
// Symbole für den Weg zum Kontakt: Frage -> Lösung -> Pfeil -> Gespräch -> Häkchen (fast geschafft) -> EX + Papierflieger
const ICON_SIZE = 2.6; // Kantenlänge der Zeichenfläche in Szenen-Einheiten
const BLUE = [0, .443, .89], INK = [.114, .114, .122];
const ICONS = {
  frage: { col: INK, draw: (g) => { g.font = '700 520px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 300, 320); } },
  euro: { col: BLUE, draw: (g) => { g.font = '700 470px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('€', 300, 320); } },
  zeit: { col: BLUE, draw: (g) => { g.beginPath(); g.arc(300, 300, 225, 0, 7); g.stroke(); g.beginPath(); g.moveTo(300, 300); g.lineTo(300, 150); g.moveTo(300, 300); g.lineTo(410, 360); g.stroke(); g.beginPath(); g.arc(300, 300, 26, 0, 7); g.fill(); } },
  reichweite: { col: BLUE, draw: (g) => { g.beginPath(); g.arc(150, 300, 42, 0, 7); g.fill(); for (const r of [130, 230, 330]) { g.beginPath(); g.arc(150, 300, r, -.85, .85); g.stroke(); } } },
  anfragen: { col: BLUE, draw: (g) => { g.beginPath(); g.roundRect(70, 150, 460, 300, 46); g.stroke(); g.beginPath(); g.moveTo(95, 180); g.lineTo(300, 330); g.lineTo(505, 180); g.stroke(); } },
  produkt: { col: BLUE, draw: (g) => { g.beginPath(); g.arc(300, 235, 165, Math.PI * .78, Math.PI * 2.22); g.lineTo(365, 420); g.lineTo(235, 420); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(245, 478); g.lineTo(355, 478); g.moveTo(270, 532); g.lineTo(330, 532); g.moveTo(255, 255); g.lineTo(300, 310); g.lineTo(345, 255); g.stroke(); } },
  pfeil: { col: BLUE, draw: (g) => { g.lineWidth = 60; g.beginPath(); g.moveTo(300, 50); g.lineTo(300, 500); g.moveTo(140, 345); g.lineTo(300, 515); g.lineTo(460, 345); g.stroke(); } },
  sprechblase: { col: null, draw: (g) => { g.beginPath(); g.roundRect(45, 90, 510, 330, 100); g.moveTo(150, 400); g.lineTo(115, 530); g.lineTo(260, 415); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const x of [190, 300, 410]) { g.beginPath(); g.arc(x, 255, 36, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; } },
  haken: { col: BLUE, draw: (g) => { g.beginPath(); g.arc(300, 300, 235, 0, 7); g.stroke(); g.lineWidth = 58; g.beginPath(); g.moveTo(175, 312); g.lineTo(265, 400); g.lineTo(435, 210); g.stroke(); } },
  flieger: { col: BLUE, draw: (g) => { g.beginPath(); g.moveTo(40, 300); g.lineTo(565, 85); g.lineTo(420, 515); g.closePath(); g.fill(); g.beginPath(); g.moveTo(275, 365); g.lineTo(300, 525); g.lineTo(372, 432); g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 16; g.beginPath(); g.moveTo(565, 85); g.lineTo(262, 372); g.stroke(); g.globalCompositeOperation = 'source-over'; } },
};
function iconShape(name) {
  const ic = ICONS[name], c = document.createElement('canvas'); c.width = c.height = 600;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 40; g.lineCap = 'round'; g.lineJoin = 'round';
  ic.draw(g);
  const d = g.getImageData(0, 0, 600, 600).data, pts = [];
  for (let y = 0; y < 600; y += 2) for (let x = 0; x < 600; x += 2) if (d[(y * 600 + x) * 4 + 3] > 140) pts.push([x, y]);
  const pos = new Float32Array(N * 3), col = ic.col ? new Float32Array(N * 3) : null;
  for (let i = 0; i < N; i++) {
    const p = pts[Math.floor(R() * pts.length)];
    pos[i * 3] = (p[0] - 300) / 600 * ICON_SIZE + gauss() * .008; pos[i * 3 + 1] = -(p[1] - 300) / 600 * ICON_SIZE + gauss() * .008; pos[i * 3 + 2] = gauss() * .1;
    if (col) col.set(ic.col, i * 3);
  }
  return Promise.resolve({ pos, col });
}
const shapeCache = {};
function getShape(key) {
  if (!shapeCache[key]) {
    if (key.startsWith('img:')) shapeCache[key] = imageShape(key.slice(4));
    else if (key.startsWith('icon:')) shapeCache[key] = iconShape(key.slice(5));
    else if (key === 'ep') shapeCache[key] = textShape('EX', epColor); // Logo-Farben: E schwarz, P blau – am Anfang und am Ende gleich
    // Ende: der Großteil wird zum EX-Logo, ein kleiner Teil bleibt Papierflieger (eigene Platzierung im Shader, siehe uSat)
    else if (key === 'ep2') shapeCache[key] = Promise.all([textShape('EX', epColor), iconShape('flieger')]).then(([e, f]) => {
      for (let i = SAT0; i < N; i++) { e.pos.set(f.pos.subarray(i * 3, i * 3 + 3), i * 3); e.col.set(BLUE, i * 3); }
      return e;
    });
    else shapeCache[key] = Promise.resolve(makers[key]());
  }
  return shapeCache[key];
}

// ---------- Durchgehende Zeitachse ----------
// Jedes Kapitel hat einen Ankerpunkt (Mitte seines Scrollbereichs). Zwischen zwei Ankern
// fließt der Schwarm kontinuierlich von Form A zu Form B – gekoppelt an die Scrollposition.
const chapters = [...document.querySelectorAll('[data-key]')];
chapters.forEach((s) => getShape(s.dataset.key));
let anchors = [];
// Kapitel mit viel Text (z. B. Ads-Management): Das Foto bleibt immer gleich groß (Handy: Bildschirmbreite − 32 px).
// Passen Foto und Text nicht zusammen in eine Bildschirmhöhe, bekommt das Kapitel einen Überhang (_over px):
// Abschnitt und angeheftete Fläche werden um _over länger, die Fläche gleitet beim Weiterscrollen 1:1 nach oben
// (Frame-Loop), und der Schwarm-Zeitplan steht in dieser Zeit still (timeline) – das Kapitel wird zu Ende gelesen,
// bevor das nächste Motiv beginnt. Foto und Schwarm entstehen weiter in Endgröße an fester Stelle.
const svhProbe = Object.assign(document.createElement('div'), { ariaHidden: 'true' });
svhProbe.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
document.body.append(svhProbe);
function fitChapters() {
  const W = innerWidth, svh = svhProbe.offsetHeight, stacked = W <= 860 && W < innerHeight;
  for (const s of document.querySelectorAll('section.ch[data-dom]')) {
    const st = s.querySelector('.sticky'), cp = s.querySelector('.copy'), cs = getComputedStyle(st);
    const padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom);
    let need;
    if (stacked) { // tatsächliche Bildhöhe (CSS kann das Foto unter 3:2-Vollbreite schrumpfen, damit der Link sichtbar bleibt)
      // Mindesthöhe der Bildzeile (CSS: minmax(96px, 1fr)) statt gemessener Höhe – die gemessene wächst mit dem Kapitel mit
      // und schaukelte die Höhe bei jedem Aufruf um 20 px hoch (Funktionscheck 30.11.: Detail-Links unter dem sichtbaren Bereich)
      const img = s.querySelector('.dom-img');
      need = padT + (img ? 96 + 20 : 16) + cp.offsetHeight + padB;
    }
    else if (W > 860) need = padT + 32 + cp.offsetHeight + 32; // Text neben dem Foto
    else need = 0;
    const over = Math.max(0, Math.ceil(need - svh));
    if (s._over !== over) {
      s._over = over;
      s.style.height = over ? `calc(100svh + ${over}px)` : '';
      st.style.height = over ? `calc(100svh + ${over}px)` : '';
      if (!over) st.style.transform = '';
    }
  }
}
fitChapters(); addEventListener('load', fitChapters); document.fonts && document.fonts.ready.then(fitChapters);
function measure() {
  fitChapters();
  const vh = innerHeight;
  anchors = chapters.map((s, i) => {
    if (i === 0) return 0;
    const slot = s.querySelector('.swarm-slot, .ep-slot'); // Schluss: EX ist fertig, wenn es in der Bildmitte steht (vorher lag der Anker tief im Team-Bereich und der Slogan war beim Lesen noch halb zerfallen)
    if (slot) { const r = slot.getBoundingClientRect(); return r.top + scrollY + r.height / 2 - vh / 2; }
    if (s._over) return (s._anchor = s.offsetTop); // Kapitel mit Überhang: Anker = Ankunft, danach gleitet der Text nach oben
    return s.offsetTop + Math.max(0, s.offsetHeight - vh) * .5 - (s.classList.contains('block') ? vh * .25 : 0);
  });
  for (let i = 1; i < anchors.length; i++) anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1);
}
// Themenbild in den freien Raum setzen, den der Text übrig lässt – nie in die Schrift hinein.
// Nebeneinander (Desktop, Tablet, Handy quer): Fläche zwischen Textspalte und Bildschirmrand.
// Untereinander (Handy hochkant): Fläche zwischen Kopfzeile und Textoberkante.
const SW_K = 1.15, SW_UP = .2, SW_UP3 = .4; // Handy hochkant: Schwarm um das (jetzt fast bildschirmbreite) Foto – etwas größer als das Bild, leicht nach oben versetzt
function flockPlace(s) {
  const r = s.querySelector('.dom-img').getBoundingClientRect(), W = innerWidth, H = innerHeight, hh = 3.154, hw = hh * W / H, pxU = H / (2 * hh);
  const f = Math.min(1, Math.max(0, (scrollY - (s._shift || 0) - s.offsetTop + H) / (s.offsetHeight - (s._over || 0) + H))); // Überhang herausgerechnet: der Schwarm bleibt beim Nachobengleiten am Foto
  const stacked = s.querySelector('.copy').getBoundingClientRect().top >= r.bottom - 4, away = s.dataset.side === 'left' ? -1 : 1; // vom Text weg: Desktop zur Außenseite, Handy nach oben
  const cy = r.top + r.height / 2 + (f - .5) * r.height * .5 - (stacked ? r.height * (s.dataset.flock === '3' ? SW_UP3 : SW_UP) : 0);
  return { x: ((r.left + r.width / 2 + (stacked ? 0 : away * r.width * ({ 2: .3, 3: .32 }[s.dataset.flock] || .18))) / W * 2 - 1) * hw, y: -(cy / H * 2 - 1) * hh, s: r.width / pxU / ({ 2: 1.7, 3: 1.45 }[s.dataset.flock] || 2.2) * (stacked ? SW_K : 1) }; // Handy hochkant: Bild fast bildschirmbreit, Schwarm etwas größer als das Bild, damit er rundherum sichtbar ist
}
function imgPlace(s) {
  const c = s.querySelector('.copy').getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const sh = s._shift || 0, hh = 3.154, hw = hh * W / H, pxU = H / (2 * hh), top = 64 + 16 - sh; // sh: Überhang-Verschiebung, das Foto gleitet mit dem Text
  const stacked = c.width > W * .6;
  let box;
  if (stacked) box = { l: 16, r: W - 16, t: top, b: c.top - 20 };
  else {
    const gap = Math.max(28, W * .03), edge = Math.max(16, W * .02), bottom = H - (W > 860 ? 64 : 12) - sh;
    box = s.dataset.side === 'left' ? { l: edge, r: c.left - gap, t: top, b: bottom } : { l: c.right + gap, r: W - edge, t: top, b: bottom };
  }
  let w = Math.min(box.r - box.l, stacked ? W : W * .58), h = w * IMG_H / IMG_W; // untereinander volle Breite, nebeneinander max. 58 %
  const maxH = Math.max(60, box.b - box.t); if (h > maxH) { h = maxH; w = h * IMG_W / IMG_H; }
  const cx = stacked ? W / 2 : s.dataset.side === 'left' ? box.l + w / 2 : box.r - w / 2;
  return { x: (cx / W * 2 - 1) * hw, y: -((box.t + (box.b - box.t) / 2) / H * 2 - 1) * hh, s: w / (IMG_W * pxU) };
}
window.__imgRect = (id) => { const s = document.getElementById(id), p = placeOf(s), hh = 3.154, pxU = innerHeight / (2 * hh), w = IMG_W * p.s * pxU, h = IMG_H * p.s * pxU, cx = innerWidth / 2 + p.x * pxU, cy = innerHeight / 2 - p.y * pxU; return { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 }; };
const teamFoto = document.querySelector('#team .person-foto');
const EP_W = 3.7, EP_H = 2.3; // sichtbare Ausdehnung der EX-Buchstaben in Szenen-Einheiten (gemessen, nicht die Canvas-Fläche)
function placeOf(s) {
  const key = s.dataset.key, side = s.dataset.side;
  if (s.id === 'intro') { // EX groß hinter der Film-Vorschau, gleiche Farben und Dichte wie das EX im Footer (Mitte = Vorschau-Mitte, deutlich breiter als sie)
    // Oberkante direkt unter dem Einleitungstext (kein dichtes Schwarz hinter Schrift), Breite deutlich über die Vorschau hinaus;
    // ragt es unten zu weit aus dem Bild, wird es kleiner. Mobil fast bildschirmbreit, damit E und P neben der Vorschau sichtbar bleiben.
    const c = document.querySelector('.vthumb').getBoundingClientRect(), lead = document.querySelector('#intro .lead').getBoundingClientRect();
    const hh = 3.154, pxU = innerHeight / (2 * hh), top = lead.bottom + (mobile ? 4 : 12);
    let w = Math.min(c.width * (mobile ? 1.6 : 2.05), innerWidth * (mobile ? 1.02 : .62)), h = w * EP_H / EP_W;
    const maxH = innerHeight - top - 12; if (h > maxH) { h = Math.max(maxH, c.height * 1.25); w = h * EP_W / EP_H; }
    return { x: ((c.left + c.width / 2) / innerWidth * 2 - 1) * hh * innerWidth / innerHeight, y: -((top + h / 2) / innerHeight * 2 - 1) * hh, s: w / (EP_W * pxU) };
  }
  const epSlot = s.querySelector('.ep-slot');
  if (epSlot) { // Schluss-EX: groß unter dem Slogan; erreicht es die Bildmitte, bleibt es dort stehen und das Team scrollt darüber –
    // bis die Team-Fotos auf Höhe der EX-Mitte (Mitte des E) stehen, dann laufen EX und Team gemeinsam weiter
    const r = epSlot.getBoundingClientRect(), hh = 3.154, pxU = innerHeight / (2 * hh), f = teamFoto.getBoundingClientRect();
    const w = Math.min(r.height * EP_W / EP_H, innerWidth * (mobile ? .66 : .46)), cy = Math.max(r.top + r.height / 2, Math.min(innerHeight / 2, f.top + f.height / 2));
    return { x: 0, y: -(cy / innerHeight * 2 - 1) * hh, s: w / (EP_W * pxU) };
  }
  const slot = s.querySelector('.swarm-slot');
  if (slot) {
    const r = slot.getBoundingClientRect(), hh = 3.154, hw = hh * innerWidth / innerHeight;
    const size = Math.min(r.height, r.width) / innerHeight * 2 * hh;
    return { x: ((r.left + r.width / 2) / innerWidth * 2 - 1) * hw, y: -((r.top + r.height / 2) / innerHeight * 2 - 1) * hh, s: size / ICON_SIZE * 1.08 };
  }
  if (mobile) {
    if (s.id === 'intro') return { x: 0, y: -2.35, s: .38 };
    if (key.startsWith('img:')) return imgPlace(s);
    if (key.startsWith('flock')) return flockPlace(s);
    if (key === 'stream') return { x: 0, y: -2.05, s: .5 };
    if (s.id === 'kontakt') return { x: 0, y: -1.55, s: .42 };
    return { x: 0, y: 1.3, s: .45 };
  }
  if (s.id === 'intro') return { x: 0, y: -2.2, s: .46 };
  if (s.id === 'manifest') return { x: 0, y: -1.8, s: 1 };
  if (s.id === 'kontakt') return { x: 0, y: -1.4, s: .8 };
  if (key.startsWith('img:')) return imgPlace(s);
  if (key.startsWith('flock')) {
    return flockPlace(s);
  }
  if (key === 'stairs') {
    const hw = 3.154 * innerWidth / innerHeight, s = Math.min(1.12 * hw / IMG_W, .62 * 6.308 / IMG_H), w = IMG_W * s;
    const x = hw * .955 - w / 2;
    const st = key === 'stairs' ? s * .76 : s; // die Treppe (5,4 Einheiten) ist breiter als ein Bild (4,5)
    return { x: side === 'left' ? -x : x, y: .04, s: st };
  }
  if (s.id === 'finder' || s.id === 'prozess') return { x: 3.2, y: 1.6, s: .5 };
  return { x: 0, y: 0, s: 1 };
}
function timeline(y) {
  let k = 0;
  while (k < anchors.length - 1 && y >= anchors[k + 1]) k++;
  const last = k >= anchors.length - 1, ov = chapters[k]._over || 0; // Überhang: Zeitplan steht, solange der Text nach oben gleitet
  const u = last ? 0 : clamp01((y - anchors[k] - ov) / Math.max(1, anchors[k + 1] - anchors[k] - ov));
  const A = chapters[k], B = chapters[Math.min(k + 1, chapters.length - 1)];
  // linear an den Scrollweg gekoppelt: je weiter gescrollt, desto mehr vom nächsten Bild steht.
  // Kurze Haltezone nach jedem Anker (u < .1) und vor dem nächsten (u > .9): das fertige Bild steht einen Moment.
  const mix = clamp01((u - .1) / .8); // auch bei "Bewegung reduzieren": der Aufbau folgt nur dem eigenen Scrollen
  const night = lerp(+(A.dataset.night || 0), +(B.dataset.night || 0), sm((u - .1) / .45));
  return { k, u, A, B, mix, night };
}

// ---------- WebGL ----------
// Gemeinsame GLSL-Bausteine: Simplex-Noise + "Flecken"-Feld, das bestimmt, welche Bildpartie wann entsteht.
// Partikel und Foto benutzen exakt dieselbe Funktion, damit das Foto genau dort scharf wird, wo der Schwarm gelandet ist.
const GLSL_NOISE = /* glsl */`
  vec4 permute(vec4 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
  vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + 2.0 * C.xxx; vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0; vec4 s1 = floor(b1) * 2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
  // 0..1: wann eine Partie (lokale Bildkoordinate) an der Reihe ist – große, unregelmäßige Flecken
  float patchT(vec2 p, float seed){
    float n = .6 * snoise(vec3(p * .48, seed)) + .4 * snoise(vec3(p * 1.25, seed + 3.7));
    return clamp(n * .7 + .5, 0., 1.);
  }
  // Zeitplan (Anteil des Scrollwegs zwischen zwei Kapiteln)
  const float ARR = .45;  // Streuung der Ankunft je nach Bildpartie
  const float DEP = .14;  // Streuung des Abflugs je nach Herkunft
  const float RND = .06;  // Zufall pro Teilchen
  const float FLY = .30;  // Flugdauer eines Teilchens
  float landEnd(float pt){ return ARR * pt + DEP + RND + FLY; }      // bis hier ist eine Partie komplett gelandet
  float photoIn(float pt, float m){ return smoothstep(landEnd(pt) - .1, landEnd(pt) + .015, m); }
  float photoOut(float pf, float m){ return 1. - smoothstep(.22 * pf, .22 * pf + .1, m); }
`;

const canvas = document.getElementById('stage');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch {}
if (!renderer) { canvas.remove(); root.classList.add('no-gl'); window.__glInfo = 'WebGL nicht verfügbar'; }
else {
  const dpr = Math.min(devicePixelRatio, mobile ? 1.25 : 2);
  renderer.setPixelRatio(dpr);
  root.classList.add('gl');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100); camera.position.set(0, 0, 11);
  const group = new THREE.Group(); scene.add(group);

  // Hintergrund: Weiß wie die bisherige Seite, im Film-Kapitel Nacht
  const bgU = { uDark: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false,
    vertexShader: `void main(){ gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: /* glsl */`
      uniform float uDark; uniform vec2 uRes;
      void main(){
        vec2 uv = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y;
        float r = length((uv - vec2(.5, .55)) * vec2(asp, 1.));
        vec3 day = mix(vec3(1.), vec3(.961,.961,.969), smoothstep(.35, 1.3, r));
        vec3 night = mix(vec3(.105,.105,.12), vec3(.05,.05,.058), smoothstep(.2, 1.2, r));
        gl_FragColor = vec4(pow(mix(day, night, uDark), vec3(2.2)), 1.);
      }`,
  }));
  bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

  // Schwarm: Start- und Zielform liegen jeweils in lokalen Koordinaten, die Platzierung (x, y, Skalierung)
  // kommt als Uniform dazu – so bleiben gelandete Partien ruhig an ihrem Platz stehen.
  // Jede Form liegt einmalig als Float-Textur auf der Grafikkarte (xyz = Position, w = Farbe als 24-Bit-Zahl, -1 = Markenfarbe).
  // Beim Kapitelwechsel werden nur noch Texturen umgeschaltet – keine Daten-Uploads mehr, die mit den
  // Einstellungen (Uniforms) aus dem Takt geraten und alte/neue Formen aufblitzen lassen könnten.
  const TEX_W = 512, TEX_H = Math.ceil(N / TEX_W);
  function shapeTexture(shape) {
    const data = new Float32Array(TEX_W * TEX_H * 4);
    for (let i = 0; i < N; i++) {
      data[i * 4] = shape.pos[i * 3]; data[i * 4 + 1] = shape.pos[i * 3 + 1]; data[i * 4 + 2] = shape.pos[i * 3 + 2];
      data[i * 4 + 3] = shape.col ? Math.round(shape.col[i * 3] * 255) * 65536 + Math.round(shape.col[i * 3 + 1] * 255) * 256 + Math.round(shape.col[i * 3 + 2] * 255) : -1;
    }
    const t = new THREE.DataTexture(data, TEX_W, TEX_H, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  }
  const geo = new THREE.BufferGeometry();
  const idx = new Float32Array(N), rnd = new Float32Array(N);
  for (let i = 0; i < N; i++) { idx[i] = i; rnd[i] = R(); }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); // nur für die Punktanzahl
  geo.setAttribute('aIndex', new THREE.BufferAttribute(idx, 1));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
  const U = {
    uMix: { value: 0 }, uTime: { value: 0 }, uSize: { value: mobile ? 6.6 : 5.0 }, uDpr: { value: dpr }, uDark: { value: 0 },
    uA: { value: new THREE.Vector3(0, 0, 1) }, uB: { value: new THREE.Vector3(0, 0, 1) },
    uPhotoA: { value: 0 }, uPhotoB: { value: 0 }, uFocus: { value: 11 }, uFlow: { value: reduced ? .4 : 1 },
    uFrom: { value: null }, uTo: { value: null }, uTexSize: { value: new THREE.Vector2(TEX_W, TEX_H) },
    // Papierflieger-Vorhut am Ende: eigene Platzierung für die Teilchen ab SAT0, wenn Start- bzw. Zielform 'ep2' ist
    uDimA: { value: 1 }, uDimB: { value: 1 }, uFlkA: { value: 0 }, uFlkB: { value: 0 }, // Hintergrund-Schwarm: Deckkraft und Verhalten (1 Stare, 2 Fische)
    uSeed: { value: 0 }, uFx: { value: new THREE.Vector4(0, 0, 0, 0) }, // pro Übergang zufällig: Muster + Bogen, Wirbel, Explosion
    uSat: { value: new THREE.Vector3(0, 0, 1) }, uSatFrom: { value: 0 }, uSatTo: { value: 0 }, uSatStart: { value: SAT0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */`
      attribute float aIndex, aRand;
      uniform sampler2D uFrom, uTo; uniform vec2 uTexSize;
      uniform float uMix, uTime, uSize, uDpr, uDark, uPhotoA, uPhotoB, uFocus, uFlow; uniform vec3 uA, uB;
      uniform vec3 uSat; uniform float uSatFrom, uSatTo, uSatStart, uSeed, uDimA, uDimB, uFlkA, uFlkB; uniform vec4 uFx;
      varying vec3 vCol; varying float vA, vBokeh, vPlane;
      ${GLSL_NOISE}
      vec3 tone(vec3 c, float spark) {
        if (c.r >= 0.0) return c;
        vec3 ink = mix(vec3(.114,.114,.122), vec3(.0,.443,.89), spark);
        vec3 glow = mix(vec3(.93,.92,.97), vec3(.45,.7,1.), spark);
        return mix(ink, glow, uDark);
      }
      // Schwarmverhalten im Hintergrund. q = Punkt der Grundform, Rückgabe = lebende Position (läuft ständig, auch ohne Scrollen)
      vec3 flockMove(vec3 q, float style){
        float tm = uTime;
        if (style < 1.5) { // Starenschwarm: Wolke streckt, staucht, dreht und faltet sich; Dichtewellen laufen hindurch
          float a = tm * .23 + sin(tm * .11) * 1.4, ca = cos(a), sa = sin(a);
          vec3 p = q;
          p.x *= 1.5 + .6 * sin(tm * .41);
          p.y *= .8 + .45 * sin(tm * .53 + 1.3);
          p.xy = vec2(ca * p.x - sa * p.y, sa * p.x + ca * p.y);
          p.y += sin(p.x * 1.6 + tm * 1.3) * .32;
          p.z += cos(p.x * 1.1 - tm * .9) * .3;
          vec3 n = q * .9 + vec3(0., 0., tm * .18);
          p += vec3(sin(n.y * 2.3 + tm * .7), sin(n.z * 2.1 - tm * .5), sin(n.x * 1.9 + tm * .6)) * .2;
          return p * (1. + .12 * sin(tm * .8 + length(q) * 2.5));
        }
        if (style > 2.5) { // Tintenwelle (Siebdruck): Fläche zieht wie die Rakel hin und her, biegt sich in Wellen; Tropfen lösen sich und fallen
          vec3 p = q;
          float sweep = sin(tm * .42);
          p.x = p.x * (.75 + .25 * cos(tm * .42)) + sweep * .55;
          p.y += sin(p.x * 2.4 - tm * 1.6) * .28 + sin(p.x * 5.1 + tm * .9) * .07;
          p.z += cos(p.x * 1.7 + tm * .8) * .25;
          float d = fract(sin(dot(q.xy, vec2(12.9898, 78.233))) * 43758.5453);
          if (d > .9) { float fall = fract(tm * .22 + d * 7.); p.y -= fall * fall * .85; p.x += sin(d * 40.) * .05; }
          p += vec3(sin(q.y * 6. + tm), sin(q.x * 3.1 - tm * .7), 0.) * .04;
          return p;
        }
        // Fischschwarm (Köderball): rotierender Ring, innen schneller, pulsiert, kippt langsam in der Tiefe
        float r = length(q.xy), ang = atan(q.y, q.x) + tm * (.55 + .35 / (r + .4));
        vec3 p = vec3(cos(ang) * r, sin(ang) * r * (.65 + .2 * sin(tm * .37)), q.z);
        p *= 1. + .18 * sin(tm * .9 + ang * 3.);
        vec3 n = q * 1.3 + vec3(tm * .2);
        p += vec3(sin(n.y * 2.7 + tm), sin(n.z * 2.2 - tm * .8), sin(n.x * 2.5 + tm * .6)) * .16;
        float ta = sin(tm * .17) * .9, cz = cos(ta), sz2 = sin(ta);
        return vec3(p.x, cz * p.y - sz2 * p.z, sz2 * p.y + cz * p.z);
      }
      vec3 unpackCol(float w) { return w < 0. ? vec3(-1.) : vec3(floor(w / 65536.), mod(floor(w / 256.), 256.), mod(w, 256.)) / 255.; }
      void main() {
        vec2 st = (vec2(mod(aIndex, uTexSize.x), floor(aIndex / uTexSize.x)) + .5) / uTexSize;
        vec4 sFrom = texture2D(uFrom, st), sTo = texture2D(uTo, st);
        vec3 from = sFrom.xyz, to = sTo.xyz, cFrom = unpackCol(sFrom.w), cTo = unpackCol(sTo.w);
        float spark = step(.9, fract(aRand * 13.71));
        float pt = patchT(to.xy, 1.3 + uSeed), pf = patchT(from.xy, 7.9 + uSeed);
        float d = ARR * pt + DEP * pf + RND * aRand;
        float sat = step(uSatStart, aIndex), satF = sat * uSatFrom, satT = sat * uSatTo;
        d = mix(d, .02 + .12 * aRand, satT); // die Vorhut hebt als Erstes ab
        float t = clamp((uMix - d) / FLY, 0.0, 1.0);
        t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
        vec3 plA = mix(uA, uSat, satF);
        vec3 fromL = uFlkA > .5 ? flockMove(from, uFlkA) : from, toL = uFlkB > .5 ? flockMove(to, uFlkB) : to;
        vec3 pa = fromL * plA.z + vec3(plA.xy, 0.), pb = toL * uB.z + vec3(uB.xy, 0.);
        vec3 p = mix(pa, pb, t);
        // Vorhut: landet zuerst als großer Flieger im EX, startet dann – während das EX entsteht – zum Button
        float t2 = satT * smoothstep(.46 + .05 * aRand, .8 + .05 * aRand, uMix);
        p = mix(p, to * uSat.z + vec3(uSat.xy, 0.), t2);
        float b = max(sin(t * 3.14159), sin(t2 * 3.14159) * .35) * uFlow;
        // Flug: Strömung durch ein Noise-Feld, das bei jedem Übergang woanders liegt
        vec3 q = p * .3 + vec3(uSeed * 3.1, uSeed * 1.7, uTime * .05 + aRand * .4);
        vec3 fl = vec3(snoise(q), snoise(q + vec3(17.3, 5.1, 2.7)), snoise(q + vec3(-8.2, 13.9, 21.4)));
        p += fl * b * (.9 + aRand * .8);
        // je Übergang andere Choreografie: gemeinsamer Bogen, Wirbel um die Mitte, Explosion in zufällige Richtungen
        p.xy += uFx.xy * b * (.5 + aRand);
        vec2 mid = (pa.xy + pb.xy) * .5, rel = p.xy - mid; float ang = uFx.z * b * (.4 + aRand * 1.2);
        p.xy = mid + vec2(rel.x * cos(ang) - rel.y * sin(ang), rel.x * sin(ang) + rel.y * cos(ang));
        vec3 dir = vec3(fract(aRand * 91.7) - .5, fract(aRand * 47.3) - .5, fract(aRand * 13.9) - .5);
        p += normalize(dir + 1e-4) * b * uFx.w * (.2 + fract(aRand * 7.3) * 1.3);
        p.z += b * (.25 + aRand * .8);
        p += vec3(sin(uTime * .6 + aRand * 41.), cos(uTime * .5 + aRand * 29.), sin(uTime * .7 + aRand * 17.)) * .01 * uFlow;
        // Wo das Foto steht, treten die Partikel zurück
        float hideA = uPhotoA * step(0., cFrom.r) * photoOut(pf, uMix) * (1. - smoothstep(0., .05, t));
        float hideB = uPhotoB * step(0., cTo.r) * photoIn(pt, uMix);
        float hide = max(hideA, hideB);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float coc = clamp(abs(-mv.z - uFocus) * .14, 0.0, 1.0);
        vBokeh = coc;
        float sz = (.55 + pow(aRand, 5.0) * 1.0 + spark * .2) * (1.0 + coc * .3) * mix(mix(mix(uA.z, .5, satF), uB.z, t), .5, t2);
        gl_PointSize = uSize * uDpr * sz * (11.0 / -mv.z);
        vCol = mix(tone(cFrom, spark), tone(cTo, spark), t);
        float plane = clamp(max(satF, satT * smoothstep(.55, .85, t2)), 0.0, 1.0);
        vPlane = plane;
        float dim = mix(uDimA, uDimB, t);
        dim = mix(dim, 1.0, plane * .5); // Flieger nur halb so weit ausblenden wie der übrige Schwarm, etwa so sichtbar wie das EX
        vA = (1.0 - .97 * hide * (1.0 - plane)) / (1.0 + coc * 3.0) * dim;
        vA *= mix(.86, .62, uDark) * (.8 + .2 * sin(uTime * (1.2 + aRand * 2.5) + aRand * 90.));
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vCol; varying float vA, vBokeh, vPlane;
      void main() {
        float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, mix(.3, .45, vBokeh), d);
        if (a < .02) discard;
        gl_FragColor = vec4(pow(vCol, vec3(2.2)), a * vA);
      }`,
  });
  const points = new THREE.Points(geo, mat); points.renderOrder = 2; group.add(points);

  // Fotokarten: A zerfällt fleckenweise, B entsteht fleckenweise – im Takt der gelandeten Partikel
  const PAD = .5;
  const texLoader = new THREE.TextureLoader(), texCache = {};
  const TEX_PX = [640, 1280, 1920, 2560].find((w) => w >= innerWidth * .6 * dpr) || 2560; // Karte ist höchstens ~58 % der Breite
  const tex = (name) => texCache[name] ||= (() => { const t = texLoader.load(`img/kapitel/${name}-${TEX_PX}.webp`); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; })();
  chapters.forEach((s) => { if (s.dataset.key.startsWith('img:')) tex(s.dataset.key.slice(4)); });
  function makeCard(role) {
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { map: { value: null }, uMix: { value: 0 }, uSeed: U.uSeed, uRole: { value: role }, uSize: { value: new THREE.Vector2(IMG_W, IMG_H) }, uPad: { value: PAD }, uDark: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform float uMix, uRole, uPad, uDark, uSeed; uniform vec2 uSize; varying vec2 vUv;
        ${GLSL_NOISE}
        float rbox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
        void main(){
          vec2 p = (vUv - .5) * (uSize + 2. * uPad);
          vec2 iuv = p / uSize + .5;
          float a, front;
          if (uRole > .5) { float pt = patchT(p, 1.3 + uSeed); a = photoIn(pt, uMix); front = smoothstep(landEnd(pt) - .16, landEnd(pt) - .06, uMix) * (1. - a); }
          else { float pf = patchT(p, 7.9 + uSeed); a = photoOut(pf, uMix); front = (1. - a) * (1. - smoothstep(.22 * pf + .1, .22 * pf + .2, uMix)); }
          float cover = uRole > .5 ? smoothstep(.45, .96, uMix) : 1. - smoothstep(.0, .3, uMix);
          float shadow = (1. - smoothstep(-.05, .45, rbox(p + vec2(0., .12), uSize * .5, .25))) * .14 * cover * (1. - uDark);
          if (rbox(p, uSize * .5, .2) > 0.) { gl_FragColor = vec4(0., 0., 0., shadow); return; }
          vec3 c = texture2D(map, iuv).rgb;
          // zarter Lichtsaum dort, wo die Partie gerade entsteht bzw. zerfällt
          c = mix(c, mix(vec3(.0,.443,.89), vec3(1.), .55), front * .35);
          float alpha = max(a, front * .22);
          gl_FragColor = vec4(pow(c, vec3(${mobile ? '1.' : '2.2'})), max(alpha, shadow * (1. - alpha))); // mobil ohne Bloom-Pass gibt es keine sRGB-Umrechnung am Ende: Foto direkt ausgeben, sonst zu dunkel
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(IMG_W + 2 * PAD, IMG_H + 2 * PAD), m);
    mesh.renderOrder = 1; mesh.visible = false; group.add(mesh); return mesh;
  }
  const cardA = makeCard(0), cardB = makeCard(1);
  function placeCard(card, chapter, pl) {
    const key = chapter.dataset.key;
    card.visible = key.startsWith('img:');
    if (!card.visible) return;
    card.material.uniforms.map.value = tex(key.slice(4));
    card.position.set(pl.x, pl.y, 0); card.scale.setScalar(pl.s);
  }
  // Scharfe Bildebene: Sobald ein Bildkapitel steht, liegt exakt über der WebGL-Karte das echte <picture> (AVIF/WebP per
  // srcset in voller Gerätepixeldichte). Die WebGL-Bühne rendert mobil nur mit 1,25-facher Dichte und dient für Auf- und Abbau.
  const sharp = document.createElement('div'), sharpG = document.createElement('div'), sharpOf = new Map(), TAN16 = Math.tan(16 * Math.PI / 180);
  sharp.id = 'sharp'; sharp.setAttribute('aria-hidden', 'true'); sharp.append(sharpG); canvas.after(sharp);
  chapters.forEach((s) => {
    const pic = s.dataset.key.startsWith('img:') && s.querySelector('.fb-img picture'); if (!pic) return;
    const d = document.createElement('div'), c = pic.cloneNode(true); c.querySelector('img').alt = ''; d.className = 'sh'; d.append(c); sharpG.append(d); sharpOf.set(s, d);
  });
  function sharpPlace(d, pl, op) {
    if (!pl) { if (d._v !== 'none') { d._v = 'none'; d.style.display = 'none'; } return; } // nur Bilder der beiden aktiven Kapitel laden
    const H = innerHeight, pxU = H / (2 * TAN16 * camera.position.z), w = IMG_W * pl.s * pxU, h = IMG_H * pl.s * pxU;
    const v = `display:block;opacity:${op.toFixed(3)};width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;border-radius:${(.2 * pl.s * pxU).toFixed(1)}px;transform:translate(${(innerWidth / 2 + pl.x * pxU - w / 2).toFixed(1)}px,${(H / 2 - pl.y * pxU - h / 2).toFixed(1)}px)`;
    if (d._v !== v) { d._v = v; d.style.cssText = v; }
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, .4, .82);
  if (!mobile) composer.addPass(bloom); // mobil ohne Leuchteffekt (spart GPU, ruhigeres Scrollen)

  // Formen werden vorab berechnet und als Texturen hochgeladen; beim Kapitelwechsel werden nur Texturen
  // umgeschaltet – im selben Frame wie alle übrigen Einstellungen.
  const shapeData = {};
  const shapeTex = {};
  const shapeNow = (key) => {
    if (!shapeData[key]) getShape(key).then((v) => { if (shapeData[key]) return; shapeData[key] = v; shapeTex[key] = shapeTexture(v); renderer.initTexture(shapeTex[key]); });
    return shapeTex[key] || null;
  };
  chapters.forEach((s) => shapeNow(s.dataset.key)); ['cloud', 'ep', 'icon:zeit', 'icon:reichweite', 'icon:anfragen', 'icon:produkt'].forEach(shapeNow);
  let pairKey = '', pairReady = '';
  const choreo = {};
  function ensurePair(a, b) {
    const key = a + '>' + b; if (key === pairKey) return true;
    const A = shapeNow(a), B = shapeNow(b);
    if (!A || !B) return false; // noch nicht berechnet: alten Zustand stehen lassen
    pairKey = key;
    U.uFrom.value = A; U.uTo.value = B; // nur Umschalten, kein Hochladen
    // Choreografie für diesen Übergang: Wechsel passiert nur bei mix 0 bzw. 1 – da fliegt nichts, also kein Sprung
    const fx = choreo[key] ||= (() => {
      const r = Math.random, a = r() * 6.283, mode = Math.floor(r() * 4); // 0 Strom, 1 Bogen, 2 Wirbel, 3 Explosion
      const arc = (mode === 1 ? 1.4 : .35) + r() * .8, swirl = (r() < .5 ? -1 : 1) * (mode === 2 ? 1.2 + r() * .9 : r() * .35), boom = mode === 3 ? 1.1 + r() * .9 : r() * .3;
      return [r() * 40, Math.cos(a) * arc, Math.sin(a) * arc, swirl, boom];
    })();
    U.uSeed.value = fx[0]; U.uFx.value.set(fx[1], fx[2], fx[3], fx[4]);
    pairReady = key;
    return true; // fehlte vorher -> der Wechsel-Frame wurde mit alten Einstellungen gezeichnet = Aufblitzen
  }

  let lastW = 0, lastH = 0, stageW = 0, stageH = 0;
  // Bühne (Zeichenfläche + Kamera) folgt immer exakt der Fenstergröße – auch wenn die iOS-Adressleiste ein-/ausfährt.
  // Vorher blieb die Kamera dabei auf der alten Höhe stehen: Platzierung (innerHeight) und Projektion passten nicht mehr
  // zusammen, das Schwarm-Foto entstand ~10 % schmaler und sprang am Ende auf die Größe des scharfen Bildes.
  function stageFit() {
    const w = innerWidth, h = innerHeight; if (w === stageW && h === stageH) return;
    stageW = w; stageH = h;
    renderer.setSize(w, h, false); composer.setSize(w, h); bgU.uRes.value.set(w * dpr, h * dpr);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function resize() {
    stageFit();
    const w = innerWidth, h = innerHeight;
    if (w === lastW && Math.abs(h - lastH) < 120) return; // iOS-Adressleiste ein-/ausfahren: Kapitel-Anker nicht neu vermessen (kein Springen beim Scrollen)
    lastW = w; lastH = h; measure();
  }
  addEventListener('resize', resize); resize();
  addEventListener('load', measure);
  // Anker neu berechnen, sobald sich das Layout ändert (Bilder, Antworten im Potenzialfinder, aufgeklappte FAQ …)
  new ResizeObserver(() => measure()).observe(document.querySelector('main'));

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { pointer.tx = e.clientX / innerWidth - .5; pointer.ty = e.clientY / innerHeight - .5; });
  const st = { dark: 0, intro: reduced || new URLSearchParams(location.search).has('zeige') ? 1 : 0 };
  const timer = new THREE.Timer(); timer.connect(document);
  let fpsN = 0, fpsT = 0; window.__fps = 0;
  const track = document.getElementById('track');
  const stickies = [...document.querySelectorAll('.ch')].map((s) => [s, s.querySelector('.sticky')]);
  const intro = chapters[0];
  const finder = document.getElementById('finder');
  let finderMorph = null;
  const kontakt = document.getElementById('kontakt'), team = document.getElementById('team');
  const lab = document.getElementById('lab');
  const labCards = track ? [...track.querySelectorAll('figure')] : [];
  labCards.forEach((fig, i) => { fig.style.setProperty('--cr', ((i % 2 ? -1 : 1) * (4 + Math.random() * 8)).toFixed(1) + 'deg'); fig.style.setProperty('--cy', (Math.random() * 90 - 20).toFixed(0) + 'px'); });
  root.classList.add('fx'); // Texte der Kapitel fest ins Bild legen – nur wenn der Schwarm-Takt sie auch steuert
  const services = ['websites', 'seo', 'systeme', 'automatisierung', 'apps', 'loesch', 'film', 'ads', 'newsletter', 'logo', 'print', 'merch', 'raeume'].map((id) => document.getElementById(id));
  const firstService = chapters.indexOf(services[0]);
  const hud = document.getElementById('hud'), hudN = document.getElementById('hud-n'), hudName = document.getElementById('hud-name'), hudBar = document.getElementById('hud-bar');
  let lastSi = -1;
  // Ziel der Vorhut: auf dem Desktop "Projekt starten" oben rechts, mobil (dort ist er ausgeblendet) der Haupt-Button im Kontakt
  // Ziel ist immer der sichtbare "Projekt starten": oben in der Kopfzeile oder – in schmalen Fenstern, wo er dort ausgeblendet ist – im Kontakt.
  // Wird pro Frame geprüft, damit es auch nach dem Verkleinern des Fensters stimmt.
  const headBtn = document.querySelector('header.top .btn.small'), kontaktBtn = headBtn; // Kontakt-Button im Schluss entfernt: Ziel ist immer "Projekt starten" in der Kopfzeile (auch mobil sichtbar)
  const fliegerLink = document.getElementById('flieger-link');
  let satBtn = headBtn, lastPing = -1;
  function satPlace(time) {
    const top = headBtn.offsetWidth > 0, mobile = innerWidth <= 860; satBtn = top ? headBtn : kontaktBtn;
    const r = satBtn.getBoundingClientRect(); if (!r.width) return null;
    const hh = 3.154, hw = hh * innerWidth / innerHeight, pxU = innerHeight / (2 * hh);
    const size = mobile ? 72 : 130; // Breite des Fliegers in Pixeln
    // alle 2,4 s ein kurzer Stups Richtung Button (Spitze zeigt nach rechts oben); unterhalb der Kopfzeile, damit nichts abgeschnitten wird
    const cyc = 2.4, n = Math.floor(time / cyc), ph = (time % cyc) / cyc, dart = (ph < .2 ? Math.sin(ph / .2 * Math.PI) : 0);
    const hit = ph > .1 && n !== lastPing; if (hit) lastPing = n;
    const reach = mobile ? 22 : 30;
    const cx = r.left - size * .42 + dart * reach, cy = r.bottom + size * .78 - dart * reach;
    if (fliegerLink) { fliegerLink.hidden = false; fliegerLink.style.left = cx + 'px'; fliegerLink.style.top = cy + 'px'; fliegerLink.style.width = size + 'px'; fliegerLink.style.height = size + 'px'; fliegerLink.style.marginLeft = (-size / 2) + 'px'; fliegerLink.style.marginTop = (-size / 2) + 'px'; }
    return { x: (cx / innerWidth * 2 - 1) * hw, y: -(cy / innerHeight * 2 - 1) * hh, s: size / (ICON_SIZE * pxU), hit };
  }
  window.__finderIcon = (key) => { const prev = finder.dataset.key; if (prev === key) return; finder.dataset.key = key; finderMorph = { from: prev, to: key, t0: performance.now() }; };

  function frame(now) {
    if (lenis) lenis.raf(now);
    if (window.__pfHold) { requestAnimationFrame(frame); return; } // Portfolio-Video läuft (Handy/Touch): Schwarm pausiert, damit das Video ruckelfrei bleibt
    timer.update(now); const dt = Math.min(timer.getDelta(), .05), time = timer.getElapsed();
    const y = lenis ? lenis.scroll : scrollY;
    const c = timeline(y);
    stageFit(); // iOS meldet die Adressleiste teils erst verspätet per resize – jede Größenänderung sofort übernehmen
    let A = c.A, B = c.B, mixV = c.mix;

    // Intro: beim Laden formt sich das EX aus einer losen Wolke
    if (pairReady === 'cloud>ep' || st.intro > 0) st.intro = Math.min(1, st.intro + dt / 3.4);
    let ready;
    if (c.k === 0 && c.u < .02 && st.intro < 1) { ready = ensurePair('cloud', 'ep'); A = B = intro; mixV = st.intro; }
    else if (finderMorph && (c.u < .5 ? c.A : c.B) === finder) {
      // Potenzialfinder: Klick auf einen Engpass verwandelt das Fragezeichen live in das passende Symbol
      const t = Math.min(1, (now - finderMorph.t0) / 1500);
      ready = ensurePair(finderMorph.from, finderMorph.to); A = B = finder; mixV = t;
      if (t >= 1) finderMorph = null;
    }
    else { finderMorph = null; ready = ensurePair(A.dataset.key, B.dataset.key); }
    if (!ready) { composer.render(); requestAnimationFrame(frame); return; } // Uniforms erst ändern, wenn die passenden Daten da sind

    // Kamerafahrt (leichtes Heranfahren zwischen zwei Ankern) für Bildkapitel ausgleichen: Partikel, WebGL-Foto und
    // scharfes Bild liegen dadurch während des ganzen Aufbaus exakt in Endgröße und -lage – kein Nachziehen am Ende.
    for (const s of chapters) if (s._over) { // Überhang: angeheftete Fläche gleitet 1:1 mit dem Scrollen nach oben (vor der Platzierung, damit Schwarm und Foto im selben Frame folgen)
      const v = Math.round(Math.min(s._over, Math.max(0, y - s._anchor))); if (s._shift !== v) { s._shift = v; s.querySelector('.sticky').style.transform = v ? `translateY(${-v}px)` : ''; }
    } else if (s._shift) { s._shift = 0; s.querySelector('.sticky').style.transform = ''; }
    const camZ = 11 - (reduced ? 0 : Math.sin(c.u * Math.PI) * .45), keep = (s, p) => s.dataset.key.startsWith('img:') ? { x: p.x * camZ / 11, y: p.y * camZ / 11, s: p.s * camZ / 11 } : p;
    camera.position.z = camZ; // sofort setzen: scharfe Ebene (sharpPlace) rechnet im selben Frame mit derselben Kamera wie WebGL
    const pa = keep(A, placeOf(A)), pb = keep(B, placeOf(B));
    U.uA.value.set(pa.x, pa.y, pa.s); U.uB.value.set(pb.x, pb.y, pb.s);
    U.uMix.value = mixV;
    // Hintergrund-Schwarm: etwas gedämpft auf hellem Grund (im dunklen Film-Kapitel voller), Verhalten je Abschnitt
    const tr = team.getBoundingClientRect(), epH = kontakt.querySelector('.ep-slot').offsetHeight, kDim = 1 - .92 * sm((innerHeight / 2 + epH * .5 - tr.top) / (epH * .7)); // EX hinter dem Team zurücknehmen, damit Namen und Text gut lesbar bleiben
    const dimOf = (x) => x === kontakt ? kDim : x.dataset.flock ? (x.dataset.night ? .5 : (mobile ? .75 : .6)) : 1;
    U.uDimA.value = dimOf(A); U.uDimB.value = dimOf(B); U.uFlkA.value = +(A.dataset.flock || 0); U.uFlkB.value = +(B.dataset.flock || 0);
    // Papierflieger-Vorhut: sitzt links unter "Projekt starten" und stupst ihn regelmäßig an
    U.uSatFrom.value = A === kontakt ? 1 : 0; U.uSatTo.value = B === kontakt ? 1 : 0;
    if (fliegerLink && A !== kontakt && B !== kontakt) fliegerLink.hidden = true;
    if (A === kontakt || B === kontakt) {
      const sp = satPlace(time); if (sp) U.uSat.value.set(sp.x, sp.y, sp.s);
      const arrived = A === kontakt || mixV > .85;
      if (arrived && sp && sp.hit) { satBtn.classList.remove('ping'); void satBtn.offsetWidth; satBtn.classList.add('ping'); }
    }

    // Texte bauen sich im Takt des Schwarms auf (während das Ziel-Motiv entsteht), halten
    // und lösen sich bei angehefteten Kapiteln wieder auf, sobald das nächste Motiv beginnt
    for (const sec of textSecs) { // bei "Bewegung reduzieren" nur Ein-/Ausblenden (CSS nimmt Verschieben/Drehen/Zoom heraus)
      const i = chapters.indexOf(sec), pinned = sec.classList.contains('ch') && sec !== kontakt;
      const near = i >= c.k - 1 && i <= c.k + 2; if (sec._near !== near) { sec._near = near; sec.classList.toggle('near', near); }
      let rv = 1, out = 1, iout = 1;
      if (i === c.k + 1 && c.u > 0) rv = sec === kontakt ? clamp01((c.mix - .12) / .5) : clamp01((c.mix - .3) / .62); // Schluss-Slogan steht schon, bevor das große EX die Mitte erreicht
      else if (i === c.k) {
        // Text (--out) und Foto (--iout) bauen getrennt ab. Der Text ist weg, bevor der Text des nächsten Kapitels
        // erscheint (ab mix .3 ≈ u .34) – sonst liegen auf dem Handy zwei Kapiteltexte übereinander.
        // Auf dem Handy bleibt das Foto länger stehen und blendet erst aus, wenn das nächste Foto steht (u .58–.68).
        const mob = mobile && sec !== manifest;
        out = pinned ? 1 - sm((c.u - (mob ? .16 : sec === manifest ? .25 : .1)) / (mob ? .16 : .22)) : 1;
        iout = pinned ? (mob ? 1 - sm((c.u - .58) / .1) : out) : 1;
      }
      else if (i > c.k) rv = 0;
      else out = iout = pinned ? 0 : 1;
      const v = rv.toFixed(3) + '/' + out.toFixed(3) + '/' + iout.toFixed(3);
      if (v !== sec._rv) {
        sec._rv = v; sec.style.setProperty('--rv', rv.toFixed(3)); sec.style.setProperty('--out', out.toFixed(3)); sec.style.setProperty('--iout', iout.toFixed(3));
        sec.classList.toggle('gone', rv <= 0 || Math.max(out, iout) <= 0); sec.classList.toggle('live', rv > .6 && out > .6);
      }
    }

    // Kapitelanzeige: welche der acht Leistungen gerade dran ist
    const cur = c.u < .5 ? c.A : c.B, si = services.indexOf(cur);
    // nur zeigen, solange das Kapitel angeheftet ist – beim Ein- und Ausscrollen läuft der Text sonst durch die Anzeige
    const cr = si >= 0 ? cur.getBoundingClientRect() : null;
    hud.classList.toggle('on', !!cr && cr.top <= innerHeight * .5 && cr.bottom >= innerHeight * .5); // Texte stehen fest im Bild – Anzeige, solange das Kapitel die Bildmitte deckt
    if (si >= 0) {
      if (si !== lastSi) { lastSi = si; hudN.textContent = cur.dataset.nr; hudName.textContent = cur.dataset.name; }
      hudBar.style.transform = `scaleX(${clamp01((c.k - firstService + c.u) / (services.length - 1)).toFixed(4)})`;
    }
    const imgA = A !== B && A.dataset.key.startsWith('img:'), imgB = B.dataset.key.startsWith('img:') && A !== B;
    U.uPhotoA.value = imgA ? 1 : 0; U.uPhotoB.value = imgB ? 1 : 0;
    placeCard(cardA, A, pa); placeCard(cardB, B, pb);
    cardA.visible = imgA; cardB.visible = imgB;
    // genau am Anker eines Bildkapitels: Foto steht komplett
    if (c.u === 0 && A.dataset.key.startsWith('img:') && !(c.k === 0)) { cardA.visible = true; placeCard(cardA, A, pa); U.uPhotoA.value = 1; }
    cardA.material.uniforms.uMix.value = mixV; cardB.material.uniforms.uMix.value = mixV;
    // scharfe Ebene: A steht komplett bei mixV = 0, B ab mixV ≈ .965 (photoIn erreicht 1 bei landEnd + .015)
    const opA = cardA.visible ? 1 - sm(mixV / .03) : 0, opB = imgB ? sm((mixV - .965) / .03) : 0;
    for (const [s, d] of sharpOf) sharpPlace(d, s === A && cardA.visible ? pa : s === B && imgB ? pb : null, s === A ? opA : opB);
    sharp.style.perspective = `${(innerHeight / (2 * TAN16)).toFixed(1)}px`;

    st.dark += (c.night - st.dark) * (1 - Math.exp(-6 * dt));
    U.uDark.value = st.dark; bgU.uDark.value = st.dark;
    cardA.material.uniforms.uDark.value = st.dark; cardB.material.uniforms.uDark.value = st.dark;
    root.style.setProperty('--dark', st.dark.toFixed(3));
    if (st.dark > .5) root.setAttribute('data-dark-on', ''); else root.removeAttribute('data-dark-on');
    bloom.strength = st.dark * .2;

    // nur eine leichte Parallaxe mit der Maus, die Bilder bleiben ruhig
    pointer.x += (pointer.tx - pointer.x) * .05; pointer.y += (pointer.ty - pointer.y) * .05;
    group.rotation.y = reduced ? 0 : pointer.x * .06;
    group.rotation.x = reduced ? 0 : pointer.y * .04;
    sharpG.style.transform = group.rotation.x || group.rotation.y ? `rotateX(${(-group.rotation.x).toFixed(4)}rad) rotateY(${group.rotation.y.toFixed(4)}rad)` : '';
    U.uTime.value = reduced ? time * .35 : time; // "Bewegung reduzieren": Schwarm lebt, aber deutlich ruhiger

    const curSY = scrollY;
    if (curSY !== frame._lastSY) {
      frame._lastSY = curSY;
      for (const [s, el] of stickies) {
      const r = s.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
        el.style.setProperty('--f', clamp01(-r.top / Math.max(1, r.height - innerHeight)).toFixed(4));
      }
    }
    if (track) {
      const r = track.parentElement.parentElement.getBoundingClientRect(); const f = clamp01(-r.top / Math.max(1, r.height - innerHeight));
      const tx = -f * Math.max(0, track.scrollWidth - innerWidth * .7);
      track.style.transform = `translateX(${tx}px)`;
      // Kachel für Kachel: jede fliegt herein, wenn sie von rechts ins Bild kommt – und die ersten nacheinander im Takt des Aufbaus
      if (!reduced) {
        const [lrv, lout] = (lab._rv || '1/1').split('/').map(Number), base = track.parentElement.getBoundingClientRect().left + tx;
        labCards.forEach((fig, i) => {
          const left = base + fig.offsetLeft;
          const pos = clamp01((innerWidth * 1.02 - left) / (innerWidth * .3)), st = clamp01((lrv - .15 - i * .1) / .3);
          const v = (sm(Math.min(pos, st)) * lout).toFixed(3);
          if (fig._c !== v) { fig._c = v; fig.style.setProperty('--c', v); }
        });
      }
    }

    composer.render();
    fpsN++; fpsT += dt; if (fpsT > 1) { window.__fps = Math.round(fpsN / fpsT); fpsN = 0; fpsT = 0; }
    if (!document.hidden) rafId = requestAnimationFrame(frame);
    else rafId = 0;
  }
  let rafId = 0;
  const startRaf = () => { if (!rafId && !document.hidden) { rafId = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    else if (!document.hidden) startRaf();
  });
  startRaf();
  { const g = renderer.getContext(), ext = g.getExtension('WEBGL_debug_renderer_info'); window.__glInfo = (g instanceof WebGL2RenderingContext ? 'WebGL2' : 'WebGL1') + ' · ' + (ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); }

  // Haltepunkte: normales Scrollen bleibt frei. Zusätzlich
  //  1) schneller Wisch (Trackpad/Touch) oder schnelles Drehen am Mausrad → springt zum nächsten fertigen Kapitel,
  //  2) hört man nah an einem Kapitel auf zu scrollen (≤ 22 % Bildschirmhöhe) → rastet es sanft dort ein.
  // Nur am Desktop mit Maus/Trackpad: auf Touch-Geräten arbeitete das Einrasten gegen das Momentum-Scrollen von iOS
  // (Seite sprang beim Hochziehen aus dem Schlussbereich zurück). Bei "Bewegung reduzieren" ebenfalls aus.
  if (!touch && !reduced && !new URLSearchParams(location.search).has('zeige')) {
    const stops = () => {
      const list = [...new Set(anchors.map((a) => Math.round(a)).concat(chapters.filter((s) => s._over).map((s) => Math.round(s._anchor + s._over))))].sort((a, b) => a - b), maxY = document.documentElement.scrollHeight - innerHeight;
      if (maxY - list[list.length - 1] > innerHeight * .3) list.push(maxY);
      if (pfSec) { const t = pfTop(); list.push(t); list.sort((a, b) => a - b); }
      return list;
    };
    window.__stops = stops;
    const curY = () => (lenis ? lenis.scroll : scrollY);
    // Portfolio (frei fließend, höher als ein Bildschirm): drinnen normales Scrollen, kein Einrasten und kein Wisch-Sprung
    const pfSec = document.getElementById('portfolio');
    const pfTop = () => Math.round(pfSec.offsetTop);
    const inPf = () => { if (!pfSec) return false; const y = curY(); return y >= pfTop() - 8 && y < pfTop() + pfSec.offsetHeight - innerHeight * .6; };
    const blocked = () => !!document.querySelector('.kino.open, .mega.open') || inPf();
    // busy = nur während eines Wisch-Sprungs (Eingaben werden dann geschluckt); spätestens nach 1 s wieder frei
    let busy = false, busyT = 0, idleT = 0;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const scrollToY = (target, lockInput) => {
      if (lockInput) { busy = true; clearTimeout(busyT); busyT = setTimeout(() => { busy = false; }, 1000); }
      const done = () => { if (lockInput) { clearTimeout(busyT); busyT = setTimeout(() => { busy = false; }, 80); } };
      if (lenis) lenis.scrollTo(target, { duration: reduced ? .01 : .8, easing: ease, onComplete: done });
      else { scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' }); if (lockInput) busyT = setTimeout(() => { busy = false; }, 800); }
    };
    const jump = (dir) => { const y = curY(), st = stops(); const t = dir > 0 ? st.find((v) => v > y + 8) : [...st].reverse().find((v) => v < y - 8); if (t != null) scrollToY(t, true); };
    const settle = () => {
      if (busy || blocked()) return;
      const y = curY(); let best = null, bd = Infinity; for (const v of stops()) { const d = Math.abs(v - y); if (d < bd) { bd = d; best = v; } }
      if (best != null && bd > 3 && bd < innerHeight * .22) scrollToY(best, false); // sanftes Einrasten, jederzeit durch Weiterscrollen unterbrechbar
    };
    const kickIdle = () => { clearTimeout(idleT); idleT = setTimeout(settle, 260); };

    // Mausrad/Trackpad: Geste = Folge von Ereignissen ohne 160 ms Pause. Schnell (viel Weg in den ersten 140 ms) → Sprung,
    // sonst läuft das Ereignis ganz normal an Lenis weiter.
    let g = null;
    addEventListener('wheel', (e) => {
      if (blocked() || e.ctrlKey) return;
      const now = performance.now();
      const d = Math.abs(e.deltaY);
      // Nach einem Sprung: nur den abklingenden Trackpad-Nachschwung schlucken. Ein neuer Wisch (Ausschlag wird wieder größer
      // oder Richtung wechselt) und spätestens 1,2 s nach dem Sprung beginnt eine neue Geste – sonst blieb die Seite hängen,
      // solange die Ereignisse ohne Pause weiterliefen.
      if (g && g.flick && !busy && (d > g.prev * 1.5 + 6 || Math.sign(e.deltaY) !== Math.sign(g.sum) || now - g.flickT > 1200)) g = null;
      if (!g || now - g.last > 160) g = { t0: now, last: now, sum: 0, flick: false, prev: 0 };
      g.last = now; g.prev = d; if (!g.flick) g.sum += e.deltaY;
      // während eines Sprungs bzw. im Nachschwung einer Wisch-Geste: Ereignis schlucken, bevor Lenis es sieht
      if (busy || g.flick) { e.preventDefault(); e.stopPropagation(); return; }
      g.n = (g.n || 0) + 1;
      if (now - g.t0 < 220 && g.n >= 2 && Math.abs(g.sum) > 180 && Math.abs(e.deltaY) >= 40) { /* schnelle Geste: viel Weg in kurzer Zeit */ g.flick = true; g.flickT = now; e.preventDefault(); e.stopPropagation(); jump(Math.sign(g.sum)); return; }
      kickIdle();
    }, { capture: true, passive: false });

    // Touch: freies Wischen; schneller kurzer Wisch springt zum nächsten Kapitel, sonst Einrasten nach dem Auslaufen
    let t0 = null;
    addEventListener('touchstart', (e) => { if (blocked()) return; t0 = { y: e.touches[0].clientY, x: e.touches[0].clientX, t: performance.now() }; clearTimeout(idleT); }, { passive: true });
    addEventListener('touchend', (e) => {
      if (!t0 || blocked()) return; const c = e.changedTouches[0], dy = t0.y - c.clientY, dx = t0.x - c.clientX, dt = performance.now() - t0.t; t0 = null;
      if (!busy && Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) / dt > .9 && dt < 320) jump(Math.sign(dy));
    }, { passive: true });
    addEventListener('scroll', () => { if (!busy) kickIdle(); }, { passive: true });

    // Tastatur: Pfeile/Bild/Leertaste blättern kapitelweise
    addEventListener('keydown', (e) => {
      if (blocked() || /input|textarea|select/i.test(e.target.tagName)) return;
      const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
      if (dir) { e.preventDefault(); if (!busy) jump(dir); }
    });
  }
}

// ---------- Potenzialfinder ----------
const answers = {
  zeit: ['Routine verschwindet. Kontrolle bleibt.', 'Anfragen, Dokumente oder Daten werden erfasst, geordnet und für die Freigabe vorbereitet. Euer Team entscheidet nur noch dort, wo es wirklich nötig ist.'],
  reichweite: ['Ein Konzept. Jedes Format.', 'Kampagnenfilme und Motion-Systeme für 16:9, 9:16 und 1:1 – aus einer Idee entwickelt.'],
  anfragen: ['Gefunden werden, wenn es zählt.', 'SEO-Audit, klare Seitenstruktur und eine Website, die zur Anfrage führt.'],
  produkt: ['Sehen, bevor es entsteht.', 'Visualisierung und klickbarer Prototyp, um Ideen früh zu testen.'],
};
const ans = document.getElementById('answer');
const show = (k) => { ans.innerHTML = `<p class="kicker">Passende Lösung</p><strong>${answers[k][0]}</strong><p>${answers[k][1]}</p><a class="more" href="#kontakt">Diesen Ansatz besprechen</a>`; };
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); show(b.dataset.k);
  if (window.__finderIcon) window.__finderIcon('icon:' + b.dataset.k);
}));
show('zeit');

// ---------- Vorschau-Modus: ?zeige=finder|haltung|kontakt (&demo = automatische Schleife) ----------
(() => {
  const q = new URLSearchParams(location.search), zeige = q.get('zeige');
  if (!zeige) return;
  const demo = q.has('demo');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const slotY = (id) => { const r = document.querySelector('#' + id + ' .swarm-slot').getBoundingClientRect(); return scrollY + r.top + r.height / 2 - innerHeight / 2; };
  const kontaktY = () => { const r = document.querySelector('#kontakt .ep-slot').getBoundingClientRect(); return r.top + scrollY + r.height / 2 - innerHeight / 2; };
  const go = (y, duration) => new Promise((done) => {
    if (lenis) lenis.scrollTo(y, duration ? { duration, easing: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), onComplete: done } : { immediate: true, force: true, onComplete: done });
    else { scrollTo(0, y); done(); }
    if (!lenis || !duration) setTimeout(done, 50);
  });
  const loop = async (from, to, dur = 3.6) => { for (;;) { await go(from()); await wait(1600); await go(to(), dur); await wait(3200); } };
  // Das Modul lädt asynchron (Lenis) – das load-Ereignis kann schon vorbei sein
  const pageReady = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => addEventListener('load', r, { once: true }));
  pageReady.then(async () => {
    await wait(700);
    if (!demo) return go(zeige === 'kontakt' ? kontaktY() : slotY(zeige));
    if (zeige === 'finder') {
      await go(slotY('finder')); await wait(2600);
      const keys = ['zeit', 'reichweite', 'anfragen', 'produkt'];
      for (let i = 0; ; i++) { document.querySelector('#finder .tabs button[data-k="' + keys[i % 4] + '"]').click(); await wait(3000); }
    }
    if (zeige === 'haltung') return loop(() => slotY('finder'), () => slotY('haltung'));
    if (zeige === 'kontakt') return loop(() => slotY('haltung'), kontaktY, 4.5);
  });
})();
