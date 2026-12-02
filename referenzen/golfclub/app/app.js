import { createMap, COURSE } from './map.js?v=5';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'hw-bookings', SKEY = 'hw-score';
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const OCC = { 6: 20, 7: 55, 8: 85, 9: 90, 10: 75, 11: 60, 12: 45, 13: 50, 14: 60, 15: 70, 16: 80, 17: 90, 18: 70, 19: 40, 20: 15 };

let map = null;
try { map = createMap($('#map'), $('#labels')); } catch (e) { document.body.classList.add('nomap'); console.warn(e); }

/* ---------- Daten ---------- */
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
const save = L => localStorage.setItem(KEY, JSON.stringify(L));
const today = () => new Date().toISOString().slice(0, 10);
const upcoming = () => load().filter(b => b.date >= today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
const fmtDay = iso => { const d = new Date(iso + 'T12:00'); const t = today(); const tm = new Date(); tm.setDate(tm.getDate() + 1);
  return iso === t ? 'Heute' : iso === tm.toISOString().slice(0, 10) ? 'Morgen' : d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); };
let seen = +localStorage.getItem('hw-seen') || 0;

/* ---------- Navigation ---------- */
const VIEWS = ['platz', 'buchen', 'runde', 'buchungen', 'ich'];
function show(v, opts = {}) {
  if (!VIEWS.includes(v)) v = 'platz';
  VIEWS.forEach(x => { const el = $('#v-' + x); el.hidden = x !== v; });
  $$('.tabs a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (!map) return;
  if (v === 'runde') { map.pinAt(1, false); map.hole(hole); }
  else if (v === 'platz') { map.home(); refreshPin(); }
  else if (v === 'buchen') { map.home(); map.pinAt(1, true); }
  else if (v === 'buchungen') { map.home(); refreshPin(); markSeen(); }
  else map.home();
  if (v === 'ich') drawChart();
}
addEventListener('hashchange', () => show(location.hash.slice(1)));
if (map) map.occl = () => [...document.querySelectorAll('.sheet:not([hidden]), .tabs, .top > *')].map(e => e.getBoundingClientRect());
map && map.onLabel(n => { hole = n; location.hash = 'runde'; if (location.hash === '#runde') show('runde'); });

/* ---------- Übersicht ---------- */
function greet() { const h = new Date().getHours(); $('#greet').textContent = h < 11 ? 'Guten Morgen' : h < 17 ? 'Guten Tag' : 'Guten Abend'; }
function renderNext() {
  const n = upcoming()[0], el = $('#next');
  el.innerHTML = n ? `<a class="next" href="#buchungen"><span class="t">${n.time}</span><p>${fmtDay(n.date)} · Loch 1<br>${n.players} Spieler · ${n.round}<br><small>${n.src === 'Webseite' ? 'Auf der Webseite gebucht' : 'In der App gebucht'}</small></p><span class="go" aria-hidden="true">→</span></a>`
    : `<a class="next empty" href="#buchen"><p><b style="font:500 1.5rem var(--serif)">Noch keine Startzeit.</b><br>Heute sind noch Zeiten frei.</p><span class="go" aria-hidden="true">→</span></a>`;
  let f = 0; const h0 = new Date().getHours(); for (let h = Math.max(6, h0 + 1); h <= 20; h++) for (let m = 0; m < 60; m += 10) if (rnd(h * 100 + m) >= OCC[h] / 110) f++; $('#freeToday').textContent = f;
}
function refreshPin() { map && map.pinAt(1, upcoming().length > 0); }

/* ---------- Buchen ---------- */
const st = { day: 0, slot: null, players: 2, price: 69, round: '18 Löcher' };
function rnd(seed) { const x = Math.sin(seed) * 10000; return x - Math.floor(x); }
function buildDays() {
  const d = $('#days'); d.innerHTML = '';
  for (let k = 0; k < 10; k++) { const dt = new Date(); dt.setDate(dt.getDate() + k); const b = document.createElement('button'); b.innerHTML = (k === 0 ? 'Heute' : WD[dt.getDay()]) + '<b>' + dt.getDate() + '</b>'; b.setAttribute('aria-pressed', k === st.day); b.setAttribute('aria-label', dt.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }));
    b.onclick = () => { st.day = k; $$('#days button').forEach((x, j) => x.setAttribute('aria-pressed', j === k)); buildSlots(); }; d.append(b); }
}
function buildSlots() {
  const s = $('#slots'); s.innerHTML = ''; st.slot = null; const now = new Date();
  for (let h = 7; h <= 18; h++) for (const m of [0, 30]) {
    const t = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, b = document.createElement('button'); b.textContent = t;
    const past = st.day === 0 && (h < now.getHours() + 1); const busy = past || rnd(h * 100 + m + st.day * 7) < OCC[h] / 110;
    if (busy) { b.disabled = true; b.setAttribute('aria-label', t + ' belegt'); } b.setAttribute('aria-pressed', false);
    b.onclick = () => { st.slot = t; $$('#slots button').forEach(x => x.setAttribute('aria-pressed', x === b)); sum(); }; s.append(b);
  }
  const f = $$('#slots button:not([disabled])'); if (f[0]) f[0].click(); else sum();
}
$$('#players button').forEach(b => b.onclick = () => { st.players = +b.textContent; $$('#players button').forEach(x => x.setAttribute('aria-pressed', x === b)); sum(); });
$$('#round button').forEach(b => b.onclick = () => { st.price = +b.dataset.p; st.round = b.dataset.l; $$('#round button').forEach(x => x.setAttribute('aria-pressed', x === b)); sum(); });
function sum() { $('#sum').textContent = st.players * st.price + ' €'; $('#sumtxt').textContent = st.slot ? `${st.players} × ${st.round} · ${st.slot} Uhr` : 'An diesem Tag ist nichts mehr frei.'; $('#book').disabled = !st.slot; }
$('#book').onclick = () => {
  const dt = new Date(); dt.setDate(dt.getDate() + st.day);
  const bk = { id: 'A' + Date.now().toString(36).toUpperCase(), date: dt.toISOString().slice(0, 10), time: st.slot, players: st.players, round: st.round, total: st.players * st.price + ' €', extras: [], src: 'App', ts: Date.now() };
  const L = load(); L.push(bk); save(L); seen = Date.now(); localStorage.setItem('hw-seen', seen);
  $('#v-buchen').hidden = true; map && map.pinAt(1, true);
  const done = () => { $('#ctext').textContent = `${fmtDay(bk.date)}, ${bk.time} Uhr · ${bk.players} Spieler · ${bk.round} · ${bk.total}. Die Buchung steht auch auf der Webseite unter „Meine Startzeiten“.`; $('#conf').hidden = false; $('#cclose').focus(); };
  map ? map.fly(1, done) : done(); renderAll();
};
$('#cclose').onclick = () => { $('#conf').hidden = true; location.hash = 'buchungen'; show('buchungen'); };

/* ---------- Startzeiten ---------- */
function renderList(flashId) {
  const L = upcoming(), ul = $('#list');
  ul.innerHTML = L.length ? L.map(b => `<li class="tk${b.id === flashId ? ' new' : ''}"><span class="t">${b.time}</span><div><p><b>${fmtDay(b.date)}</b> · Loch 1</p><small>${b.players} Spieler · ${b.round} · ${(b.total || '').replace(" ", "\u00a0")}</small><br><span class="src${b.src === 'Webseite' ? ' web' : ''}">${b.src === 'Webseite' ? 'via Webseite' : 'via App'}</span></div><button class="x" data-id="${b.id}" aria-label="Startzeit ${b.time} stornieren">×</button></li>`).join('')
    : '<li class="empty-l">Noch keine Startzeit. Buchen Sie hier oder auf der Webseite, beides landet an dieser Stelle.</li>';
  $$('.x', ul).forEach(x => x.onclick = () => { if (!confirm('Diese Startzeit stornieren?')) return; save(load().filter(b => b.id !== x.dataset.id)); renderAll(); toast('Startzeit storniert'); });
}
function badge() { const n = load().filter(b => b.ts > seen && b.src === 'Webseite').length, e = $('#badge'); e.hidden = !n; e.textContent = n; }
function markSeen() { seen = Date.now(); localStorage.setItem('hw-seen', seen); badge(); }
function renderAll(flash) { renderNext(); renderList(flash); badge(); refreshPin(); }

/* Live-Abgleich mit der Webseite (gleiche Domain, gleicher Speicher) */
let known = new Set(load().map(b => b.id));
function checkNew() { const L = load(); const fresh = L.filter(b => !known.has(b.id)); known = new Set(L.map(b => b.id)); if (fresh.length) { const b = fresh[fresh.length - 1]; renderAll(b.id); if (b.src === 'Webseite') toast(`Neu von der Webseite: ${fmtDay(b.date)}, ${b.time} Uhr`); } else renderAll(); }
addEventListener('storage', e => { if (e.key === KEY) checkNew(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNew(); });

/* ---------- Runde ---------- */
let hole = 1; const sc = (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } })();
function buildHolebar() { const hb = $('#holebar'); hb.innerHTML = ''; COURSE.forEach(h => { const b = document.createElement('button'); b.textContent = h.n; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', 'Loch ' + h.n); b.onclick = () => { hole = h.n; renderHole(); map && map.hole(hole); }; hb.append(b); }); }
function renderHole() {
  const h = COURSE[hole - 1]; $('#h-runde').textContent = 'Loch ' + h.n; $('#hpar').textContent = `Par ${h.par} · HCP ${h.hcp}`; $('#htip').textContent = h.tip; $('#hdist').textContent = h.len;
  const w = ['von links', 'von vorn', 'von rechts', 'im Rücken'][h.n % 4]; $('#hwind').textContent = `Wind 3 m/s ${w}`;
  $('#strokes').textContent = sc[h.n] || h.par;
  $$('#holebar button').forEach((b, i) => { b.setAttribute('aria-selected', i === hole - 1); b.classList.toggle('done', !!sc[i + 1]); });
  const sel = $$('#holebar button')[hole - 1]; sel && sel.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  let tot = 0, par = 0; Object.keys(sc).forEach(k => { tot += sc[k]; par += COURSE[k - 1].par; }); const d = tot - par; $('#tot').textContent = `Gesamt ${tot} · ${d > 0 ? '+' + d : d === 0 ? '±0' : d}`;
}
function setStrokes(n) { const h = COURSE[hole - 1]; sc[h.n] = Math.max(1, Math.min(12, n)); localStorage.setItem(SKEY, JSON.stringify(sc)); renderHole(); }
$('#minus').onclick = () => setStrokes((sc[hole] || COURSE[hole - 1].par) - 1);
$('#plus').onclick = () => setStrokes((sc[hole] || COURSE[hole - 1].par) + 1);

/* ---------- Ich ---------- */
const HC = [31.2, 30.4, 30.9, 29.1, 28.3, 27.9, 26.8, 26.1, 25.4, 24.8];
function drawChart() {
  const c = $('#chart'), W = 340, H = 150, x = i => 14 + i * (W - 28) / (HC.length - 1), y = v => 14 + (v - 24) / (32 - 24) * (H - 30);
  $('.cl', c).innerHTML = Array.from({ length: 7 }, (_, k) => { let d = ''; for (let i = 0; i <= 34; i++) { const xx = i * 10, yy = 20 + k * 20 + Math.sin(i * .35 + k) * 6 + Math.sin(i * .12 + k * 2) * 8; d += (i ? 'L' : 'M') + xx + ' ' + yy.toFixed(1); } return `<path d="${d}"/>`; }).join('');
  const pts = HC.map((v, i) => [x(i), y(v)]); const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  $('.line', c).setAttribute('d', line); $('.area', c).setAttribute('d', line + `L${x(HC.length - 1)} ${H} L${x(0)} ${H}Z`);
  $('.pts', c).innerHTML = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 5 : 3}"/>`).join('') + `<text x="${x(0)}" y="${H + 14}">Mai</text><text x="${x(HC.length - 1) - 20}" y="${H + 14}">Heute</text>`;
  c.classList.remove('on'); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('on')));
}
(function qr() { const r = (() => { let a = 42; return () => (a = (a * 9301 + 49297) % 233280) / 233280; })(); let s = ''; const fin = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue; if (r() > .52) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
  $('#qr').innerHTML = `<g fill="#1d2422">${s}${fin(0, 0)}${fin(14, 0)}${fin(0, 14)}</g>`; })();

/* ---------- Toast ---------- */
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3800); }

/* ---------- Start ---------- */
greet(); buildDays(); buildSlots(); buildHolebar(); renderHole(); renderAll();
show(location.hash.slice(1) || 'platz');
{ const fresh = load().filter(b => b.ts > seen && b.src === 'Webseite'); if (fresh.length) setTimeout(() => toast(`${fresh.length === 1 ? 'Neue Startzeit' : fresh.length + ' neue Startzeiten'} von der Webseite`), 1200); }
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
