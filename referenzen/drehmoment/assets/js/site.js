/* DREHMOMENT „Durchflug“ – Scroll-Filme, Hallenplan, Rechner, Termin, Bewerbung. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const klein = matchMedia('(max-width: 800px)').matches;
const fmt = (n, k = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: k, maximumFractionDigits: k });

// Farbwelt testen: ?farbe=hell|nacht
const q = new URLSearchParams(location.search);

// Menü
const menue = $('.menue');
$$('[data-menue]').forEach(b => b.onclick = () => menue.classList.add('an'));
menue && ($('.zu', menue).onclick = () => menue.classList.remove('an'));
menue && $$('a', menue).forEach(a => a.addEventListener('click', () => menue.classList.remove('an')));

// ---------- Scroll-Filme ----------
const filme = $$('.film').map(sec => {
  const v = $('video', sec), bars = $('.fortschritt-film', sec);
  if (v) { const lade = () => { if (v.getAttribute('src')) return; v.src = klein ? v.dataset.srcM : v.dataset.srcD; v.load(); v.addEventListener('loadeddata', () => v.classList.add('da'), { once: true }); };
    // nur Film 1 sofort, die anderen erst kurz bevor man hinscrollt (schneller erster Aufbau)
    if (sec === document.querySelector('.film') || !('IntersectionObserver' in window)) lade();
    else { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); lade(); } }, { rootMargin: '150% 0px' }); o.observe(sec); } }
  return { sec, v, ziel: 0, ist: 0, t: $$('[data-t]', sec).map(e => { const [a, b] = e.dataset.t.split('-').map(Number); return { e, a, b }; }), bars };
});
const zw = $$('.zwischen');
let intro = 0; const f1 = filme[0];
// Film 1 läuft beim Laden 1,6 s von selbst an (Aktion ab Sekunde 0)
if (f1 && f1.v) { const t0 = performance.now(); const spiel = () => { intro = Math.min(1, (performance.now() - t0) / 1600); if (intro < 1) requestAnimationFrame(spiel); }; f1.v.addEventListener('loadeddata', () => requestAnimationFrame(spiel), { once: true }); }

function fortschritt(sec) { const r = sec.getBoundingClientRect(); const h = sec.offsetHeight - innerHeight; return Math.min(1, Math.max(0, -r.top / h)); }
function sichtbar(sec) { const r = sec.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }

// ---------- HUD: Drohnen-Punkt auf dem Mini-Hallenplan ----------
const hud = $('.hud'), dot = hud && $('.dot', hud), hudT = hud && $('.hud-t b', hud);
const HOT = {}; $$('.platz').forEach(b => HOT[b.dataset.platz] = [parseFloat(b.style.left), parseFloat(b.style.top)]);
const WEG = { 'anflug': [[50, -10], [50, 50]], 'unten': [HOT[2], HOT[3], HOT[4]], 'reifen-hv': [HOT[7], HOT[5]], 'platz-9': [HOT[9], [50, 112]] };
const WEGN = { 'anflug': ['–', '–'], 'unten': ['2', '3', '4'], 'reifen-hv': ['7', '5'], 'platz-9': ['9', 'Tor'] };
function hudSetzen(id, p) {
  const w = WEG[id]; if (!w || !w[0]) return;
  const n = w.length - 1, i = Math.min(n - 1, Math.floor(p * n)), f = p * n - i, a = w[i], b = w[Math.min(n, i + 1)] || a;
  dot.style.left = (a[0] + (b[0] - a[0]) * f) + '%'; dot.style.top = Math.min(100, Math.max(0, a[1] + (b[1] - a[1]) * f)) + '%';
  hudT.textContent = WEGN[id][Math.round(p * n)];
}

function tick() {
  let hudAn = false;
  for (const F of filme) {
    if (!sichtbar(F.sec)) continue;
    let p = fortschritt(F.sec);
    if (F === f1 && p < .02) p = Math.max(p, intro * .1);
    F.sec.style.setProperty('--p', p);
    F.ziel = p; F.ist += (F.ziel - F.ist) * .18;
    if (F.v && F.v.readyState >= 2 && F.v.duration) { const t = F.ist * (F.v.duration - .05); if (F.st === undefined || Math.abs(F.st - t) > .002) { F.st = t; if (Math.abs(F.v.currentTime - t) > .03) F.v.currentTime = t; } }
    for (const x of F.t) x.e.classList.toggle('an', p >= x.a && p <= x.b);
    if (F !== f1 || p > .5) { hudAn = true; hud && hudSetzen(F.sec.id, F === f1 ? (p - .5) * 2 : p); }
    if (F === f1) $('.hero-text', F.sec)?.classList.toggle('aus', p > .3);
  }
  for (const z of zw) if (sichtbar(z)) { z.style.setProperty('--p', fortschritt(z)); hudAn = false; }
  hud && hud.classList.toggle('an', hudAn && !klein);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// ---------- Zahlen, Balken, Zettel beim Reinscrollen ----------
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; const el = e.target; io.unobserve(el); el.classList.add('an');
  if (el.dataset.zahl) { const z = parseFloat(el.dataset.zahl), k = +(el.dataset.komma || 0), t0 = performance.now();
    const go = () => { const f = Math.min(1, (performance.now() - t0) / 1400), v = z * (1 - Math.pow(1 - f, 3)); el.textContent = fmt(v, k); if (f < 1) requestAnimationFrame(go); }; go(); }
}), { threshold: .3 });
$$('[data-zahl],[data-balken],.zettel,.sterne,.kinetik').forEach(e => io.observe(e));

// ---------- Hallenplan ----------
const plan = $('[data-plan]'), karten = $('[data-karten]');
function waehle(n, scroll = true) {
  $$('.platz').forEach(b => b.classList.toggle('an', b.dataset.platz == n));
  $$('.pkarte').forEach(k => k.classList.toggle('an', k.dataset.karte == n));
  const k = $(`.pkarte[data-karte="${n}"]`); if (k && scroll) karten.scrollTo({ left: k.offsetLeft - karten.offsetLeft - 8, behavior: 'smooth' });
}
$$('.platz').forEach(b => { b.onclick = () => waehle(b.dataset.platz); b.onmouseenter = () => !klein && waehle(b.dataset.platz, false); });

// ---------- Chips ----------
$$('.chips').forEach(c => c.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (c.hasAttribute('data-eins')) $$('button', c).forEach(x => x.classList.toggle('an', x === b)); else b.classList.toggle('an'); c.dispatchEvent(new Event('wahl')); }));

// ---------- Fälligkeits-Rechner ----------
const R = $('[data-rechner]'), erg = $('[data-ergebnis]');
let faelligListe = [];
function rechne() {
  if (!R) return;
  const [y, m] = (R.ez.value || '2019-05').split('-').map(Number), km = +R.km.value || 0;
  const antrieb = $('.chips[data-name=antrieb] .an', R)?.dataset.v || 'benzin';
  const heute = new Date(), ez = new Date(y, m - 1, 1);
  const alter = (heute - ez) / (365.25 * 864e5);
  let hu = new Date(ez); hu.setMonth(hu.getMonth() + 36); while (hu < new Date(heute.getFullYear(), heute.getMonth() - 1, 1)) hu.setMonth(hu.getMonth() + 24);
  const monate = (hu.getFullYear() - heute.getFullYear()) * 12 + hu.getMonth() - heute.getMonth();
  const huTxt = hu.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const L = [];
  L.push({ n: 1, f: monate <= 2, h: monate <= 0 ? `HU/AU ist jetzt fällig (${huTxt})` : `Nächste HU/AU: ${huTxt}`, p: monate <= 2 ? 'Prüfer im Haus, Vorab-Durchsicht am selben Tag.' : `noch ${monate} Monate · HU-Prüfer kommt dienstags und donnerstags` });
  L.push({ n: 1, f: true, h: 'Inspektion nach Serviceheft', p: 'jährlich oder je nach Hersteller alle 15.000 bis 30.000 km, wir lesen das Intervall aus' });
  if (alter >= 2) L.push({ n: 2, f: true, h: 'Bremsflüssigkeit wechseln', p: 'bei den meisten Herstellern alle 2 Jahre, sie zieht Wasser' });
  if (antrieb === 'elektro' || antrieb === 'hybrid') { L.push({ n: 5, f: true, h: 'Hochvolt- und Batterie-Check', p: 'Zustand der Batterie auslesen, Kühlung und Leitungen prüfen' }); L.push({ n: 2, f: alter >= 3, h: 'Bremsscheiben auf Rost prüfen', p: 'Rekuperation bremst viel, die Scheiben werden wenig genutzt und rosten' }); }
  const mo = heute.getMonth();
  if (mo >= 8 || mo <= 0) L.push({ n: 7, f: true, h: 'Winterreifen', p: 'Faustregel von O bis O, gesetzlich mind. 1,6 mm, empfohlen 4 mm Profil' });
  else if (mo >= 1 && mo <= 4) L.push({ n: 7, f: true, h: 'Sommerreifen', p: 'Nach Ostern wechseln, Winterreifen kommen ins Reifenhotel' });
  if (alter >= 2) L.push({ n: 6, f: true, h: 'Klimaservice', p: 'bis zu 10 % Kältemittel gehen pro Jahr verloren, Check alle 1 bis 2 Jahre (ADAC)' });
  if (antrieb !== 'elektro' && km >= 90000) L.push({ n: 1, f: true, h: 'Zahnriemen prüfen', p: 'Wechsel je nach Motor zwischen 60.000 und 180.000 km, wir schauen ins Herstellerintervall' });
  if (km >= 60000) L.push({ n: 3, f: false, h: 'Achsvermessung bei schiefem Lenkrad', p: 'ziehendes Auto oder ungleich abgefahrene Reifen sind das Zeichen' });
  let mq = alter <= 3.5 ? 'bis 3 Jahre: ca. 6 %' : alter < 9.5 ? 'zwischen 3 und 10 Jahren: 6 bis 23 %' : alter <= 12 ? 'um 10 Jahre: ca. 23 %' : 'über 12 Jahre: ca. 28 %';
  faelligListe = [...new Set(L.filter(x => x.f).map(x => x.n))];
  erg.innerHTML = L.map((x, i) => `<div class="erg${x.f ? '' : ' ok'}" style="animation-delay:${i * .06}s"><b>${x.n}</b><div><h4>${x.h}</h4><p>${x.p}</p></div></div>`).join('') +
    `<p class="erg-mangel">Ihr Auto ist <b>${fmt(Math.max(0, alter), 1)} Jahre</b> alt. Mängelquote bei der HU ${mq} der Autos (TÜV-Report 2026). Der Schnitt in Deutschland: 10,9 Jahre.</p>`;
  if (plan) { plan.classList.add('rechnet'); $$('.platz', plan).forEach(b => b.classList.toggle('dran', faelligListe.includes(+b.dataset.platz))); }
}
if (R) { R.addEventListener('input', rechne); $('.chips', R).addEventListener('wahl', rechne); rechne(); }
$('[data-uebernehmen]')?.addEventListener('click', () => vorwahl(faelligListe));

// ---------- Schritt-Formulare (Termin, Bewerbung) ----------
function schritte(box) {
  const S = $$('.schritt', box), bar = $('.fortschritt i', box); let i = 0;
  const zeig = n => { i = Math.max(0, Math.min(S.length - 1, n)); S.forEach((s, k) => s.classList.toggle('an', k === i)); bar && (bar.style.width = ((i + 1) / S.length * 100) + '%'); if (box.dataset.buchung !== undefined && i === 2) zusammen(); };
  box.addEventListener('click', e => {
    if (e.target.closest('[data-weiter]')) { const req = $$('input[required]', S[i]).filter(x => !x.value.trim()); if (req.length) { req[0].focus(); req[0].reportValidity?.(); return; } zeig(i + 1); }
    if (e.target.closest('[data-zurueck]')) zeig(i - 1);
  });
  box._zeig = zeig; zeig(0);
}
$$('[data-schritte]').forEach(schritte);

// Termin: Tage + Vorwahl
const tage = $('[data-tage]');
if (tage) { const d = new Date(); let n = 0; const W = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  while (n < 10) { d.setDate(d.getDate() + 1); if (d.getDay() === 0) continue; const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${W[d.getDay()]}<b>${d.getDate()}</b>${d.toLocaleDateString('de-DE', { month: 'short' })}`; b.dataset.d = d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); if (!n) b.classList.add('an'); tage.appendChild(b); n++; }
  tage.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', tage).forEach(x => x.classList.toggle('an', x === b)); };
}
function vorwahl(liste) { $$('.chips[data-name=plaetze] button').forEach(b => b.classList.toggle('an', liste.includes(+b.dataset.v))); }
if (q.get('platz')) vorwahl([+q.get('platz')]);
function zusammen() {
  const z = $('[data-zusammen]'); if (!z) return;
  const pl = $$('.chips[data-name=plaetze] .an').map(b => b.textContent), tag = $('.tage .an')?.dataset.d || '', zeit = $('.chips[data-name=zeit] .an')?.textContent || '';
  const ex = [$('[name=hol]')?.checked && 'Hol- und Bringdienst', $('[name=ersatz]')?.checked && 'Ersatzwagen'].filter(Boolean);
  z.innerHTML = `<b>${pl.length ? pl.join(', ') : 'Platz nach Absprache'}</b><br>${tag} · ${zeit}${ex.length ? '<br>' + ex.join(' · ') : ''}`;
}

// ---------- Modale ----------
let uhr;
$$('[data-modal]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); const m = document.getElementById(b.dataset.modal); if (!m) return; m.classList.add('an'); menue?.classList.remove('an'); $('[data-schritte]', m)?._zeig?.(0) || (m.matches('[data-schritte]') && m._zeig(0));
  const u = $('.uhr b', m); if (u) { let s = 60; u.textContent = s; clearInterval(uhr); uhr = setInterval(() => { s = Math.max(0, s - 1); u.textContent = s; if (!s) clearInterval(uhr); }, 1000); } }));
$$('.modal').forEach(m => { m.addEventListener('click', e => { if (e.target === m || e.target.closest('.zu')) { m.classList.remove('an'); clearInterval(uhr); } }); });
addEventListener('keydown', e => { if (e.key === 'Escape') { $$('.modal.an').forEach(m => m.classList.remove('an')); menue?.classList.remove('an'); } });

// Profiltiefe-Regler
const pr = $('[data-profil]');
if (pr) { const r = $('input', pr), b = $('[data-pr]', pr), t = $('[data-pr-text]', pr);
  const set = () => { const v = +r.value; b.textContent = fmt(v, 1) + ' mm'; t.textContent = v < 1.6 ? 'Unter dem gesetzlichen Minimum. Bitte nicht mehr fahren.' : v < 3 ? 'Legal, aber im Sommer schon knapp. Wechsel empfohlen.' : v < 4 ? 'Sommer gut, im Winter empfiehlt der ADAC 4 mm.' : 'Gut für Sommer und Winter.'; };
  r.oninput = set; set(); }
})();
