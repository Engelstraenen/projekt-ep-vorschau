/* Golfclub Hohe Weide – Seitenlogik (ohne Fremd-Skripte) */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = () => innerWidth < 900;

/* Farbwelt per ?farbe=... testbar */
const fw = new URLSearchParams(location.search).get('farbe');
if (fw) { const [a, b] = fw.split(','); if (a) document.documentElement.style.setProperty('--bg', '#' + a); if (b) document.documentElement.style.setProperty('--or', '#' + b); }

/* Kopfzeile + Burger */
const hdr = $('.hdr');
const onHdr = () => hdr && hdr.classList.toggle('solid', scrollY > innerHeight * .6 || !document.body.classList.contains('dark-top'));
addEventListener('scroll', onHdr, { passive: true }); onHdr();
const bur = $('.burger');
bur && bur.addEventListener('click', () => { const o = hdr.classList.toggle('open'); bur.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; });
$$('.nav a').forEach(a => a.addEventListener('click', () => { hdr.classList.remove('open'); bur && bur.setAttribute('aria-expanded', false); document.body.style.overflow = ''; }));

/* Reveal */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
$$('.reveal,.chart,.kitchen').forEach(el => io.observe(el));

/* Filme: Quelle je Gerät, Blob laden, Scroll spult */
const films = $$('.film video[data-src]');
const portrait = () => matchMedia('(orientation: portrait) and (max-width: 900px)').matches;
const vsrc = v => v.dataset.src + (portrait() ? '-m' : '-d') + '.mp4?v=' + (document.documentElement.dataset.v || 1);
/* Quelle genau einmal setzen (streamt sofort, Safari-sicher), Decoder per play()/pause() wecken */
films.forEach(v => {
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  const load = () => {
    if (v.dataset.loaded) return; v.dataset.loaded = 1;
    v.preload = 'auto'; v.src = vsrc(v);
    if (v.id !== 'f1') v.addEventListener('loadeddata', () => { const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); }, { once: true });
  };
  const sec = v.closest('.film');
  if (v.id === 'f1') load();
  else new IntersectionObserver(es => es.forEach(e => e.isIntersecting && load()), { rootMargin: '120% 0px' }).observe(sec);
});
/* Startfilm läuft beim Laden von selbst an (Aktion ab Sekunde 1), danach spult der Scroll */
const f1 = $('#f1');
let introDone = false;
if (f1 && !RM) {
  const startIntro = () => {
    if (scrollY > 40) { introDone = true; return; }
    const p = f1.play();
    const stop = () => { if (!introDone) { f1.pause(); introDone = true; onScroll(); } };
    if (p) p.then(() => setTimeout(stop, 400)).catch(() => { introDone = true; });
    addEventListener('scroll', stop, { once: true, passive: true });
  };
  if (f1.readyState >= 2) startIntro(); else f1.addEventListener('loadeddata', startIntro, { once: true });
} else introDone = true;

function progress(sec) {
  const r = sec.getBoundingClientRect(), h = sec.offsetHeight - innerHeight;
  return Math.min(1, Math.max(0, -r.top / Math.max(1, h)));
}
const filmSecs = $$('.film');
let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    filmSecs.forEach(sec => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      const p = progress(sec), v = $('video', sec);
      if (v && v.duration && (sec.id !== 'start' || introDone)) {
        const minT = sec.id === 'start' ? 0.4 : 0;
        const t = minT + p * (v.duration - .05 - minT);
        if (Math.abs(v.currentTime - t) > .03) v.currentTime = t;
      }
      $$('.cap[data-from]', sec).forEach(c => c.classList.toggle('on', p >= +c.dataset.from && p < +c.dataset.to));
      sec._p = p;
      if (sec.id === 'einsteigen') swing(p);
      if (sec.id === 'feierabend') $$('#kin > span:not(.kicker)').forEach((s, i) => s.classList.toggle('on', p > .12 + i * .16));
    });
    morph(); weeks(); flight();
  });
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);

/* Hero-Karte Loch 1 */
/* Schwung: Phasen + Ballflug-Linie */
const arc = $('#arcpath'); let arcLen = 0;
if (arc) { arcLen = arc.getTotalLength(); arc.style.strokeDasharray = arcLen; arc.style.strokeDashoffset = arcLen; }
function swing(p) {
  const ph = $$('.phases span'), n = ph.length;
  const i = Math.min(n - 1, Math.floor(p * n * 1.05));
  ph.forEach((s, k) => s.classList.toggle('on', k <= i));
  if (arc) arc.style.strokeDashoffset = arcLen * (1 - Math.min(1, Math.max(0, (p - .55) / .4)));
}

/* Luftbild -> Höhenlinien */
const mo = $('.morph'), mimg = $('#morphimg'), msvg = $('#morphsvg');
if (msvg) $$('path,ellipse', msvg).forEach(p => { const L = p.getTotalLength ? p.getTotalLength() : 600; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p._L = L; });
function morph() {
  if (!mo || mobile()) { if (mimg && mobile()) { mimg.style.opacity = .35; $$('path,ellipse', msvg).forEach(p => p.style.strokeDashoffset = 0); } return; }
  const p = progress(mo), k = Math.min(1, Math.max(0, (p - .1) / .6));
  mimg.style.opacity = 1 - k * .75; mimg.style.filter = `grayscale(${k}) contrast(${1 - k * .3})`;
  $$('path,ellipse', msvg).forEach(el => el.style.strokeDashoffset = el._L * (1 - k));
}

/* Löcher-Wähler */
const H = [[4,345,7,'Leicht abfallend, See links. Wer das Fairway trifft, hat einen kurzen zweiten Schlag.'],[3,152,15,'Über das Wasser auf ein breites Grün. Wind vom See beachten.'],[5,488,3,'Langes Dogleg rechts durch die Birken. Die Heide links schluckt jeden Slice.'],[4,362,9,'Erhöhtes Grün mit zwei Bunkern vorn.'],[4,331,13,'Kurzes Par 4, mutige Spieler gehen über den Bunker.'],[3,168,17,'Kleines Grün, umgeben von Heide.'],[4,398,1,'Das schwerste Loch: lang, bergauf, Wind von vorn.'],[5,472,5,'Breites Fairway, das Grün liegt hinter einem Graben.'],[4,356,11,'Zurück zum Clubhaus, Grün mit Blick auf die Terrasse.'],[4,370,8,'Fairway zwischen alten Eichen.'],[3,141,18,'Das kürzeste Loch, Inselgefühl am Teich.'],[5,505,2,'Längstes Loch, drei gute Schläge nötig.'],[4,340,14,'Schräglage nach links.'],[4,385,6,'Bunker in der Landezone rechts.'],[3,175,16,'Bergab auf ein zweistufiges Grün.'],[4,352,10,'Blick auf den See, Wasser rechts.'],[5,480,4,'Heidefelder auf beiden Seiten.'],[4,360,12,'Schlussloch vor der Terrasse – mit Publikum.']];
const hb = $('#holes');
if (hb) {
  H.forEach((h, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.setAttribute('aria-pressed', i === 0); b.setAttribute('aria-label', 'Loch ' + (i + 1)); b.onclick = () => selHole(i); hb.append(b); });
}
function selHole(i) {
  $$('#holes button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('#hpar').textContent = H[i][0]; $('#hlen').textContent = H[i][1]; $('#hhcp').textContent = H[i][2]; $('#htxt').textContent = H[i][3];
}

/* 4 Wochen: horizontale Fahrt */
const wk = $('.weeks'), tr = $('#track');
function weeks() {
  if (!wk || mobile()) return;
  const p = progress(wk), max = tr.scrollWidth - innerWidth + 40;
  tr.style.transform = `translateX(${-p * Math.max(0, max)}px)`;
  const w = Math.min(4, 1 + Math.floor(p * 4.4));
  $('#wkbar').style.width = Math.min(100, p * 110) + '%';
  $('#wklbl').textContent = p > .9 ? 'Schnupperkurs ab 49 €' : `Woche ${w} von 4`;
}

/* Flugkarte */
const stations = $$('[data-station]');
const labels = ['Rundflug', 'Loch 1', 'Erster Schwung', 'Platzreife & Familie', 'Startzeiten', 'Feierabend', 'Terrasse', 'Mitgliedschaft', 'App'];
const alts = ['06:00', '07:00', '09:00', 'Woche 1–4 · 12:00', 'Ihre Zeit', '18:00', '19:30', 'Morgen wieder', 'Immer dabei'];
function flight() {
  let cur = 0;
  stations.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .5) cur = i; });
  $$('.flight a[data-i]').forEach(a => a.classList.toggle('on', +a.dataset.i === cur));
  const l = $('.flight .lbl'), al = $('.flight .alt');
  if (l) l.textContent = (mobile() ? alts[cur] + ' · ' : '') + labels[cur];
  if (al) al.textContent = alts[cur];
  const done = $('.flight .done');
  if (done) { const L = done.getTotalLength(); done.style.strokeDasharray = L; done.style.strokeDashoffset = L * (1 - cur / (stations.length - 1)); }
  const fl = $('.flight'); if (fl) fl.style.opacity = $('#bewertungen') && $('#bewertungen').getBoundingClientRect().top < innerHeight * .6 ? 0 : 1;
}

/* Tageslauf + Startzeiten */
const OCC = { 6: 10, 7: 35, 8: 80, 9: 95, 10: 85, 11: 60, 12: 40, 13: 35, 14: 45, 15: 55, 16: 70, 17: 90, 18: 95, 19: 70, 20: 35, 21: 10 };
const hour = $('#hour'), occ = $('#occ');
const state = { day: 0, slot: null, players: 2, price: 69, after: 0 };
if (occ) {
  Object.entries(OCC).forEach(([h, v]) => { const i = document.createElement('i'); i.style.height = v + '%'; i.dataset.h = h; i.title = h + ' Uhr: ' + v + ' % belegt'; occ.append(i); const s = document.createElement('span'); s.textContent = h; $('#occlbl').append(s); });
  const tk = $('#ticks');
  [6, 9, 12, 15, 18, 21].forEach(h => { const x = 20 + (h - 6) / 15 * 960; const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('class', 'tick'); t.setAttribute('x', x); t.setAttribute('y', 148); t.textContent = h + ' Uhr'; tk.append(t); });
  hour.addEventListener('input', setHour); setHour();
  buildDays();
}
function sunPos(h) { const t = (h - 6) / 15, x = 20 + t * 960; const y = (1 - t) * (1 - t) * 140 + 2 * (1 - t) * t * -60 + t * t * 140; return [x, y]; }
function setHour() {
  const h = +hour.value, [x, y] = sunPos(h), sun = $('#sun');
  sun.setAttribute('cx', x); sun.setAttribute('cy', y);
  const warm = h < 8 || h > 18; sun.style.fill = warm ? '#e58a4a' : '#e8b64a';
  $$('#occ i').forEach(i => i.classList.toggle('sel', +i.dataset.h === h));
  hour.setAttribute('aria-valuetext', h + ' Uhr');
  buildSlots();
}
function buildDays() {
  const d = $('#days'); if (!d) return; d.innerHTML = '';
  const wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  for (let k = 0; k < 7; k++) { const dt = new Date(); dt.setDate(dt.getDate() + k); const b = document.createElement('button'); b.innerHTML = (k === 0 ? 'Heute' : wd[dt.getDay()]) + '<b>' + dt.getDate() + '.</b>'; b.setAttribute('aria-pressed', k === state.day); b.dataset.label = dt.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); b.onclick = () => { state.day = k; $$('#days button').forEach((x, j) => x.setAttribute('aria-pressed', j === k)); buildSlots(); }; d.append(b); }
}
function rnd(seed) { let x = Math.sin(seed) * 10000; return x - Math.floor(x); }
function buildSlots() {
  const s = $('#slots'); if (!s) return; s.innerHTML = '';
  const h = +hour.value; state.slot = null;
  for (let m = 0; m < 60; m += 10) {
    const b = document.createElement('button'), t = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    b.textContent = t; const busy = rnd(h * 100 + m + state.day * 7) < OCC[h] / 110;
    if (busy) { b.disabled = true; b.setAttribute('aria-label', t + ' belegt'); }
    b.setAttribute('aria-pressed', false);
    b.onclick = () => { state.slot = t; $$('#slots button').forEach(x => x.setAttribute('aria-pressed', x === b)); sum(); };
    s.append(b);
  }
  const free = $$('#slots button:not([disabled])'); if (free[0]) free[0].click(); else sum();
  $('#slotlbl').textContent = `Freie Abschlagzeiten um ${h} Uhr (${free.length} von 6 frei)`;
  checkRound();
}
$$('#players button').forEach(b => b.onclick = () => { state.players = +b.textContent; $$('#players button').forEach(x => x.setAttribute('aria-pressed', x === b)); sum(); });
$$('#round button').forEach(b => b.onclick = () => { if (b.disabled) return; state.price = +b.dataset.p; $$('#round button').forEach(x => x.setAttribute('aria-pressed', x === b)); sum(); });
function checkRound() {
  const fe = $('#round [data-after]'); if (!fe) return; const h = +hour.value;
  fe.disabled = h < 17; fe.title = h < 17 ? 'Feierabend-9 ab 17 Uhr' : '';
  if (fe.disabled && fe.getAttribute('aria-pressed') === 'true') $('#round button').click();
}
function sum() {
  if (!$('#sum')) return;
  const r = $('#round [aria-pressed=true]');
  let ex = 0, exn = []; $$('#extras input:checked').forEach(i => { ex += +i.dataset.x * (i.dataset.once ? Math.ceil(state.players / 2) : state.players); exn.push(i.dataset.n); });
  $('#sum').textContent = (state.players * state.price + ex) + ' €';
  $('#sumtxt').textContent = `${state.players} × ${r ? r.textContent.split('·')[0].trim() : ''}${state.slot ? ' · ' + state.slot + ' Uhr' : ''}${exn.length ? ' + ' + exn.join(', ') : ''}`;
  const bb = $('#bookbtn'); if (bb) bb.disabled = !state.slot;
}
$$('[data-round]').forEach(a => a.addEventListener('click', () => { hour.value = 18; setHour(); const b = $(`#round [data-p="${a.dataset.round}"]`); b && b.click(); }));
const bb = $('#bookbtn');
bb && bb.addEventListener('click', () => {
  const day = $('#days [aria-pressed=true]');
  modal(`<h3>Startzeit reserviert (Demo)</h3><p style="margin:12px 0 20px">${day ? day.dataset.label : ''}, ${state.slot} Uhr · ${state.players} Spieler · ${$('#sum').textContent}</p><p class="note">Dies ist ein Demo-Betrieb. Im echten Betrieb folgen hier Name, E-Mail und Zahlung, die Bestätigung kommt sofort per E-Mail.</p><p style="margin-top:14px"><a class="btn ghost" href="restaurant.html#reservieren">Tisch nach der Runde reservieren</a></p>`);
});

/* Modal */
function modal(html) {
  let m = $('.modal'); if (!m) { m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.innerHTML = '<div class="box"></div>'; document.body.append(m); m.addEventListener('click', e => { if (e.target === m || e.target.dataset.close) m.classList.remove('on'); }); addEventListener('keydown', e => e.key === 'Escape' && m.classList.remove('on')); }
  $('.box', m).innerHTML = html + '<p style="margin-top:20px"><button class="btn" data-close="1">Schließen</button></p>';
  m.classList.add('on'); $('[data-close]', m).focus();
}
window.golfModal = modal;

/* Zahlen hochzählen */
const ch = $('#chart');
if (ch) new IntersectionObserver((es, o) => es.forEach(e => { if (!e.isIntersecting) return; o.disconnect(); $$('.v', ch).forEach(v => { const n = +v.dataset.n, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 1400); v.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))).toLocaleString('de-DE'); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }), { threshold: .4 }).observe(ch);

/* Mitgliedschafts-Rechner */
const calc = $('#calc');
function rec() {
  const age = +$('#cage').value || 30, who = $('#cwho').value, rounds = +$('#crounds').value || 0;
  let k = who === 'f' ? 'family' : age <= 35 ? 'young' : 'classic';
  const price = { young: 49, classic: 89, family: 129 }[k];
  const fee = rounds * 69 * (who === '2' ? 2 : who === 'f' ? 2 : 1);
  const mem = price * (who === '2' && k !== 'family' ? 2 : 1);
  $$('#plans .plan').forEach(p => p.classList.toggle('rec', p.dataset.k === k));
  $('#cres').innerHTML = `Empfehlung: <b>${{ young: 'Young', classic: 'Classic', family: 'Family' }[k]}</b> für ${mem} € im Monat. Mit Greenfee zahlen Sie bei ${rounds} Runden rund <b>${fee} €</b>${fee > mem ? ` – die Mitgliedschaft spart ${fee - mem} €.` : '.'}`;
}
if (calc) { $$('input,select', calc).forEach(i => i.addEventListener('input', rec)); rec(); }

/* Scorekarte */
const sc = $('#sc');
function scs() { const pars = [4, 3, 5, 4, 4, 3]; let t = 0; $$('input', sc).forEach(i => t += +i.value || 0); $('#sctot').textContent = t; const d = t - pars.reduce((a, b) => a + b); $('#scdiff').textContent = (d > 0 ? '+' : '') + d; }
if (sc) { $$('input', sc).forEach(i => { i.inputMode = 'numeric'; i.addEventListener('input', scs); }); scs(); }

/* QR (Demo-Muster, deterministisch) */
const qr = $('#qr');
if (qr) { let s = ''; const fin = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`; s += fin(0, 0) + fin(14, 0) + fin(0, 14); for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue; if (rnd(x * 31 + y * 17) > .52) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`; } qr.innerHTML = `<g fill="#1f2a1f">${s}</g>`; }

/* Beispiel-Bewertungen nacheinander */
const ex = $$('#ex article'); let ei = 0;
if (ex.length && !RM) setInterval(() => { ex[ei].classList.remove('on'); ei = (ei + 1) % ex.length; ex[ei].classList.add('on'); }, 5200);

/* PWA */
if ('serviceWorker' in navigator && location.pathname.includes('/app/')) navigator.serviceWorker.register('sw.js').catch(() => {});
let deferred; addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
const inst = $('#install');
inst && inst.addEventListener('click', () => { if (deferred) { deferred.prompt(); deferred = null; } else modal('<h3>Zum Startbildschirm</h3><p style="margin-top:12px">iPhone: In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Android: Im Chrome-Menü „App installieren“.</p>'); });

/* Einwilligung (nur externe Inhalte, kein Tracking) */
const cs = $('.consent');
if (cs && !localStorage.getItem('hw-consent')) cs.classList.add('on');
$$('.consent [data-c]').forEach(b => b.onclick = () => { localStorage.setItem('hw-consent', b.dataset.c); cs.classList.remove('on'); });
$$('[data-consent-open]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); cs.classList.add('on'); }));

/* Formulare (Demo, Honeypot statt reCAPTCHA) */
$$('form.form').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); if ($('.hp input', f) && $('.hp input', f).value) return; modal(`<h3>Danke!</h3><p style="margin-top:12px">${f.dataset.ok || 'Ihre Anfrage ist eingegangen.'}</p><p class="note">Demo-Betrieb: Es wurden keine Daten gesendet.</p>`); f.reset(); }));

$$('[data-demo-social]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); modal(`<h3>${a.dataset.demoSocial}</h3><p style="margin-top:12px">Demo-Betrieb: Der ${a.dataset.demoSocial}-Kanal des Clubs wird hier verlinkt, sobald er existiert.</p>`); }));
$$('.ktabs [role=tab]').forEach(t => t.addEventListener('click', () => { $$('.ktabs [role=tab]').forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); }));
$$('#extras input').forEach(i => i.addEventListener('change', sum));
$$('[data-rent]').forEach(a => a.addEventListener('click', () => { const c = document.querySelector('#extras input'); if (c && !c.checked) { c.checked = true; sum(); } }));

/* FLOW: Film öffnet sich als Kreis, Luftbild schrumpft in die Karte, Wörter fliegen ein */
function flowFilms() {
  $$('.film:not(.hero)').forEach(sec => {
    const r = sec.getBoundingClientRect();
    const k = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .9)));
    const e = 1 - Math.pow(1 - k, 3);
    sec.style.setProperty('--open', (8 + e * 142) + '%');
  });
}
function flowMorph() {
  const pic = $('.morph .pic'); if (!pic || mobile()) { if (pic) pic.style.transform = ''; return; }
  const sec = $('.morph'), r = sec.getBoundingClientRect();
  const k = Math.min(1, Math.max(0, -r.top / (innerHeight * .55)));
  const e = 1 - Math.pow(1 - k, 3);
  pic.style.transform = 'none';
  const pr = pic.getBoundingClientRect();
  const sc = Math.max(innerWidth / pr.width, innerHeight / pr.height) * 1.02;
  const cx = innerWidth / 2 - (pr.left + pr.width / 2), cy = innerHeight / 2 - (pr.top + pr.height / 2);
  pic.style.transform = `translate(${cx * (1 - e)}px,${cy * (1 - e)}px) scale(${1 + (sc - 1) * (1 - e)})`;
  pic.style.borderRadius = (18 * e) + 'px';
}
addEventListener('scroll', () => requestAnimationFrame(() => { flowFilms(); flowMorph(); }), { passive: true });
addEventListener('resize', () => { flowFilms(); flowMorph(); });
flowFilms(); flowMorph();
const wio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); wio.unobserve(e.target); } }), { threshold: .3 });
$$('main h2').forEach(h => {
  if (h.closest('.film') || h.querySelector('a')) return;
  const html = h.innerHTML.split(/(<br\s*\/?>)/);
  let n = 0;
  h.innerHTML = html.map(part => /^<br/.test(part) ? part : part.split(/(\s+)/).map(w => /^\s+$/.test(w) || !w ? w : `<span class="w" style="transition-delay:${(n++) * 60}ms">${w}</span>`).join('')).join('');
  h.classList.add('wsplit'); wio.observe(h);
});
/* fehlende Bilder ausblenden statt Platzhalter */
$$('img').forEach(im => { const hide = () => { im.classList.add('missing'); const sh = im.closest('.subhero'); if (sh) sh.classList.add('noimg'); }; if (im.complete && !im.naturalWidth && im.getAttribute('src')) hide(); im.addEventListener('error', hide); });

/* MOTION: Flug-Display, Stagger, Balken, Kurven, Zähler */
function hudUpdate() {
  const sec = $('#start'); if (!sec || !$('#hud-alt')) return;
  const p = sec._p || 0;
  const alt = p < .3 ? p / .3 * 4 : p < .7 ? 4 + (p - .3) / .4 * 26 : 30 - (p - .7) / .3 * 12;
  $('#hud-alt').textContent = Math.round(alt);
  $('#hud-dist').textContent = Math.max(0, Math.round(345 * (1 - p)));
  const t = p, x = (1 - t) * (1 - t) * 2 + 2 * (1 - t) * t * 40 + t * t * 118, y = (1 - t) * (1 - t) * 38 + 2 * (1 - t) * t * 2 + t * t * 20;
  const d = $('#hud-dot'); d.setAttribute('cx', x); d.setAttribute('cy', y);
}
addEventListener('scroll', () => requestAnimationFrame(hudUpdate), { passive: true });
const mio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); mio.unobserve(e.target); if (e.target.classList.contains('rent')) countRent(e.target); } }), { threshold: .2 });
$$('.stag,.occ,.spark').forEach(el => mio.observe(el));
function countRent(box) { $$('b', box).forEach(b => { const n = parseInt(b.textContent); if (isNaN(n)) return; const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 900); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))) + ' €'; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
hudUpdate();

/* SCENES: aktive Szene aus dem Scrollfortschritt */
function scenes() {
  $$('.scenes').forEach(sec => {
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = Math.min(.999, Math.max(0, -r.top / Math.max(1, sec.offsetHeight - innerHeight)));
    const figs = $$('.scene', sec), caps = $$('.sc-t', sec), n = caps.length;
    const i = Math.min(n - 1, Math.floor(p * n));
    caps.forEach((c, k) => c.classList.toggle('on', k === i));
    let fi = Math.min(i, figs.length - 1); while (fi > 0 && figs[fi].dataset.hold) fi--; figs.forEach((f, k) => f.classList.toggle('on', k === fi));
    $$('.sdots i', sec).forEach((d, k) => d.classList.toggle('on', k <= i));
  });
}
addEventListener('scroll', () => requestAnimationFrame(scenes), { passive: true }); scenes();

/* DAY: Überblenden beim Übergang + Tageszeit in der Flugkarte */
function dissolves() {
  $$('.dissolve').forEach(sec => {
    const r = sec.getBoundingClientRect();
    const k = Math.min(1, Math.max(0, (innerHeight - r.top) / innerHeight));
    sec.style.setProperty('--fade', (k * k * (3 - 2 * k)).toFixed(3));
  });
}
addEventListener('scroll', () => requestAnimationFrame(dissolves), { passive: true }); dissolves();

/* FILMSEQ + CLUBS */
$$('.qv').forEach(v => {
  v.muted = true; v.setAttribute('playsinline', '');
  const sec = v.closest('.filmseq');
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !v.dataset.loaded) { v.dataset.loaded = 1; v.preload = 'auto'; v.src = vsrc(v); v.addEventListener('loadeddata', () => { const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); }, { once: true }); } }), { rootMargin: '150% 0px' }).observe(sec);
});
function filmseq() {
  $$('.filmseq').forEach(sec => {
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = Math.min(.999, Math.max(0, -r.top / Math.max(1, sec.offsetHeight - innerHeight)));
    const vs = $$('.qv', sec), caps = $$('.q-t', sec), n = vs.length, seg = .74 / n;
    const k = Math.min(n - 1, Math.floor(p / seg)), lp = Math.min(1, (p - k * seg) / seg);
    vs.forEach((v, i) => v.classList.toggle('on', i === k));
    const v = vs[k]; if (v.duration) { const t = lp * (v.duration - .05); if (Math.abs(v.currentTime - t) > .03) v.currentTime = t; }
    const ci = p >= .74 ? n : k; caps.forEach((c, i) => c.classList.toggle('on', i === ci));
    const wn = sec.querySelector('#qwn'); if (wn) wn.textContent = Math.min(4, k + 1);
    const qb = sec.querySelector('#qbar'); if (qb) qb.style.width = Math.min(100, p / .74 * 100) + '%';
  });
  const cl = document.querySelector('.clubs'), tr = document.getElementById('ctrack');
  if (cl && tr) { const r = cl.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -r.top / Math.max(1, cl.offsetHeight - innerHeight))); tr.style.transform = `translateX(${-p * Math.max(0, tr.scrollWidth - innerWidth + 60)}px)`; }
}
addEventListener('scroll', () => requestAnimationFrame(filmseq), { passive: true }); filmseq();
onScroll();
})();
