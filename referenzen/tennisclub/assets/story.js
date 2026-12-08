/* TC Kreidelinie – eine Bühne: Film 1 → Platzplan → Schläger/Ball → Film 2 → Verleih → Ball rollt → Film 3.
   Alle Kapitelgrenzen stehen in S (Anteil der Bühne 0–1). */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const io = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const mob = () => innerWidth < 760;
  const S = { f1: [0, .22], bA: [.22, .28], book: [.28, .46], bB: [.46, .52], f2: [.51, .69], bC: [.69, .73], rent: [.73, .87], bD: [.87, .92], f3: [.91, 1] };
  const H0 = mob() ? 1000 : 1150, BOOK = 55, Ho = H0 - (0.17 * H0 - BOOK);
  /* Terrassen-Film (Restaurant) bekommt eine eigene, längere Strecke am Ende (TAIL svh) */
  const TAIL = mob() ? 220 : 260, Hn = Ho + TAIL;
  const stage = $('#stage'); stage.style.height = Hn + 'svh';
  /* Platzplan bekommt nur eine kurze Scrollstrecke: Rohwert q → interner Fortschritt p */
  const qa = .28 * H0 / Ho, qb = (.28 * H0 + BOOK) / Ho;
  const warp0 = (q) => q < qa ? q * .28 / qa : q < qb ? .28 + (q - qa) / (qb - qa) * .17 : .45 + (q - qb) / (1 - qb) * .55;
  const qF = qb + (.45 / .55) * (1 - qb), dF = qF * (Ho - 100);
  const warp = (q) => { const d = q * (Hn - 100); return d <= dF ? warp0(d / (Ho - 100)) : .9 + (d - dF) / ((Hn - 100) - dF) * .1; };

  /* Menü + Kopfzeilenfarbe */
  const burger = $('.st-burger'), nav = $('#nav');
  burger.onclick = () => { const o = nav.classList.toggle('is-open'); document.body.classList.toggle('nav-open', o); burger.setAttribute('aria-expanded', o); };
  $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); document.body.classList.remove('nav-open'); }));

  /* Filme: Datei genau einmal setzen, wenn das Kapitel naht; per Scroll spulen */
  const films = ['#f1', '#f2', '#f3'].map(id => { const el = $(id), v = $('video', el); return { el, v, set: false }; });
  function arm(f) { if (f.set) return; f.set = true; f.v.src = mob() ? f.v.dataset.m : f.v.dataset.d; f.v.preload = 'auto'; f.v.addEventListener('loadeddata', () => f.el.classList.add('has-video'), { once: true }); f.v.load(); }
  function scrub(f, t, still) { if (f.v.readyState >= 2 && f.v.duration) { const tt = t * (f.v.duration - 0.05); if (Math.abs(f.v.currentTime - tt) > 0.03) f.v.currentTime = tt; } else { $('img', f.el).style.transform = `scale(${still})`; } }
  arm(films[0]);
  /* Folgefilme früh nacheinander laden, damit beim Kapitel kein Standbild steht */
  films.forEach((f, i) => { if (films[i + 1]) f.v.addEventListener('loadeddata', () => setTimeout(() => arm(films[i + 1]), 400), { once: true }); });

  /* Platzplan: 6 Plätze von oben */
  const plan = $('#plan'), NS = 'http://www.w3.org/2000/svg';
  const courts = [];
  for (let i = 0; i < 6; i++) {
    const x = 20 + (i % 3) * 295, y = 20 + Math.floor(i / 3) * 255, w = 270, h = 230;
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'court');
    g.innerHTML = `<rect class="base" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/><path d="M${x + 22} ${y}V${y + h}M${x + w - 22} ${y}V${y + h}M${x + 70} ${y + 22}V${y + h - 22}M${x + w - 70} ${y + 22}V${y + h - 22}M${x + 70} ${y + h / 2}H${x + w - 70}"/><path d="M${x + w / 2} ${y - 6}V${y + h + 6}" stroke-dasharray="5 6"/><text x="${x + 14}" y="${y + 34}">${i + 1}</text><text class="st" x="${x + 14}" y="${y + h - 16}"></text>`;
    plan.appendChild(g); courts.push(g);
  }
  const rnd = (s) => { const x = Math.sin(s) * 10000; return x - Math.floor(x); };
  const busy = (d, h, c) => rnd(d * 97 + h * 13 + c * 7) < .15 + (h >= 17 && h <= 20 ? .45 : 0) + (h >= 9 && h <= 12 ? .2 : 0);
  let lastHour = -1;
  function paint(h) { if (h === lastHour) return; lastHour = h; courts.forEach((g, i) => { const b = busy(0, h, i + 1); g.classList.toggle('free', !b); $('.st', g).textContent = b ? 'belegt' : 'frei'; }); $('#clkT').textContent = String(h).padStart(2, '0') + ':00'; }
  /* Buchungskarte */
  const wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']; let day = 0;
  for (let d = 0; d < 7; d++) { const dt = new Date(); dt.setDate(dt.getDate() + d); const b = document.createElement('button'); b.type = 'button'; b.textContent = d ? `${wd[dt.getDay()]} ${dt.getDate()}.` : 'Heute'; b.setAttribute('aria-pressed', !d); b.onclick = () => { day = d; $$('#cDays button').forEach(x => x.setAttribute('aria-pressed', x === b)); hours(); }; $('#cDays').appendChild(b); }
  function hours() { const box = $('#cHours'); box.innerHTML = ''; for (let h = 7; h <= 21; h++) { const n = [1, 2, 3, 4, 5, 6].filter(c => busy(day, h, c)).length, full = n >= 6; const b = document.createElement('button'); b.type = 'button'; b.textContent = h; b.disabled = full; if (full) b.className = 'busy'; b.setAttribute('aria-label', full ? `${h} Uhr belegt` : `${h} Uhr, ${6 - n} frei`); b.onclick = () => { $$('#cHours button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#cSum').textContent = `${6 - n} von 6 frei um ${h} Uhr`; paint(h); }; box.appendChild(b); } }
  hours();

  /* Steuerung */
  const f1 = films[0], f2 = films[1], f3 = films[2];
  /* Ballspur = gemessene Flugbahn im Aufschlag-Film (Anteil der Bildbreite/-höhe je Filmsekunde, gemessen + Polynom 4. Grades geglättet).
     Handy: 9:16-Film schwenkt mit dem Ball (Mitte 0,413 → 0,53 zwischen 3,0 und 5,5 s), gleiche Formel hier. */
  const TRK_D = [[3.0,0.3813,0.0899],[3.042,0.3949,0.1005],[3.083,0.4073,0.1107],[3.125,0.4193,0.1211],[3.167,0.4304,0.1315],[3.208,0.4407,0.1415],[3.25,0.4505,0.1517],[3.292,0.4596,0.1618],[3.333,0.468,0.1716],[3.375,0.476,0.1815],[3.417,0.4835,0.1914],[3.458,0.4903,0.2009],[3.5,0.4968,0.2106],[3.542,0.5029,0.2202],[3.583,0.5085,0.2295],[3.625,0.5138,0.2389],[3.667,0.5187,0.2483],[3.708,0.5233,0.2573],[3.75,0.5276,0.2665],[3.792,0.5317,0.2756],[3.833,0.5354,0.2844],[3.875,0.5391,0.2934],[3.917,0.5425,0.3022],[3.958,0.5456,0.3108],[4.0,0.5487,0.3195],[4.042,0.5516,0.3281],[4.083,0.5543,0.3365],[4.125,0.5569,0.345],[4.167,0.5595,0.3534],[4.208,0.5619,0.3615],[4.25,0.5642,0.3698],[4.292,0.5665,0.3779],[4.333,0.5687,0.3859],[4.375,0.5709,0.3939],[4.417,0.5731,0.4019],[4.458,0.5751,0.4097],[4.5,0.5772,0.4176],[4.542,0.5792,0.4254],[4.583,0.5812,0.433],[4.625,0.5832,0.4407],[4.667,0.5851,0.4483],[4.708,0.587,0.4558],[4.75,0.5889,0.4634],[4.792,0.5907,0.4709],[4.833,0.5925,0.4782],[4.875,0.5943,0.4857],[4.917,0.596,0.4932],[4.958,0.5976,0.5004],[5.0,0.5992,0.5078],[5.042,0.6007,0.5152],[5.083,0.6021,0.5224],[5.125,0.6035,0.5297],[5.167,0.6047,0.5371],[5.208,0.6057,0.5442],[5.25,0.6066,0.5516],[5.292,0.6074,0.5589],[5.333,0.608,0.5661],[5.375,0.6083,0.5735],[5.417,0.6085,0.5809],[5.458,0.6084,0.5881],[5.5,0.608,0.5956]], M = mob();
  /* Handy: eigener nativer 9:16-Film (Dreamina 720p -> 4K), Ball dort eigens gemessen */
  const TRK_M = [[3.0,0.357,0.199],[3.083,0.4127,0.2073],[3.167,0.4623,0.2196],[3.25,0.503,0.235],[3.333,0.5292,0.2479],[3.417,0.5493,0.2606],[3.5,0.565,0.273],[3.583,0.5781,0.2865],[3.667,0.5887,0.2982],[3.75,0.597,0.308],[3.833,0.6029,0.3169],[3.917,0.6088,0.3261],[4.0,0.615,0.336],[4.083,0.6207,0.348],[4.167,0.6258,0.3585],[4.25,0.63,0.367],[4.333,0.6325,0.3739],[4.417,0.6358,0.3819],[4.5,0.64,0.392],[4.583,0.6422,0.4041],[4.667,0.6438,0.4141],[4.75,0.645,0.422],[4.833,0.6468,0.4294],[4.917,0.6489,0.4382],[5.0,0.651,0.449],[5.083,0.6524,0.4609],[5.167,0.6537,0.472],[5.25,0.6549,0.4823],[5.333,0.6561,0.4923],[5.417,0.6573,0.5019],[5.5,0.6583,0.5112],[5.583,0.6592,0.52],[5.667,0.66,0.5287],[5.75,0.6605,0.5366],[5.833,0.661,0.5443],[5.917,0.6615,0.553],[6.0,0.662,0.561],[6.083,0.6628,0.567],[6.167,0.664,0.5728],[6.25,0.6653,0.5797],[6.333,0.6671,0.5873],[6.417,0.6696,0.5959],[6.5,0.672,0.604],[6.583,0.6737,0.6101],[6.667,0.674,0.616],[6.75,0.674,0.622]];
  const TRK = M ? TRK_M : TRK_D, HIT = 3.0, BOUNCE = M ? 6.75 : 5.5;
  const arc = $('#arc'), land = $('#land'), trk = $('#trk');
  const VW = M ? 1080 : 1600, VH = M ? 1920 : 900; trk.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  if (M) { arc.setAttribute('stroke-width', 9); land.setAttribute('rx', 64); land.setAttribute('ry', 18); land.setAttribute('stroke-width', 6); }
  const toV = (t, x, y) => [x * VW, y * VH];
  function spur(tv) {
    const pts = [];
    for (let i = 0; i < TRK.length; i++) {
      const q = TRK[i];
      if (q[0] <= tv) pts.push(toV(...q));
      else { if (i) { const a = TRK[i - 1], k = (tv - a[0]) / (q[0] - a[0]); pts.push(toV(tv, a[1] + (q[1] - a[1]) * k, a[2] + (q[2] - a[2]) * k)); } break; }
    }
    return pts.length > 1 ? 'M' + pts.map(v => v[0].toFixed(1) + ' ' + v[1].toFixed(1)).join('L') : '';
  }
  { const b = TRK[TRK.length - 1], v = toV(...b); land.setAttribute('cx', v[0].toFixed(1)); land.setAttribute('cy', (v[1] + (M ? 6 : 4)).toFixed(1)); }
  const beats = $$('.beat'), top = $('#top');
  let p = 0, runT = 0;
  const onScroll = () => { const r = stage.getBoundingClientRect(); p = warp(clamp(-r.top / (r.height - innerHeight))); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  function frame() {
    /* Film 1 */
    scrub(f1, seg(p, 0, .21), 1.1 - seg(p, 0, .21) * .1);
    const tv = seg(p, 0, .21) * ((f1.v.duration || (M ? 7.5 : 6.958)) - 0.05);
    arc.setAttribute('d', spur(Math.min(tv, BOUNCE))); arc.style.opacity = tv > HIT && p < .23 ? 1 : 0;
    $('#spd').textContent = Math.round(187 * ease(clamp((tv - HIT) / .5)));
    $('#tSpeed').classList.toggle('is-on', tv > HIT && p < .22);
    const landed = tv >= BOUNCE && p < .26; land.setAttribute('opacity', landed ? 1 : 0); $('#tIn').classList.toggle('is-on', landed);
    /* Brücke A: Zoom in den Aufprall, grüner Kreis wächst aus dem Punkt */
    const a = io(seg(p, ...S.bA));
    f1.el.style.transform = `scale(${1 + a * 2.2})`; f1.el.style.transformOrigin = '60% 61%';
    $('#mBook').style.clipPath = `circle(${(a * 150).toFixed(1)}% at 60% 61%)`;
    $('#mBook').style.visibility = a > 0 && p < .56 ? 'visible' : 'hidden';
    f1.el.style.visibility = p < .29 ? 'visible' : 'hidden';
    /* Buchung: Uhr läuft mit dem Scroll durch den Tag */
    /* Kurzer Lauf durch den Tag (einmal, zeitgesteuert): belegte Plätze werden grau, danach Buchungskarte */
    const inBook = p > .27 && p < .47, now = performance.now();
    if (inBook && !runT) runT = now;
    if (p < .22 || p > .52) runT = 0;
    const rt = runT ? clamp((now - runT) / 1800) : 0;
    paint(7 + Math.round(io(rt) * 11));
    $('#card').classList.toggle('is-on', inBook && rt >= 1);
    /* Brücke B: Schläger schwingt herein und trifft den Ball, der Ball öffnet Film 2 */
    const sw = seg(p, .455, .49), rk = $('#rkt'), gb = $('#gb');
    rk.style.opacity = p > .455 && p < .505 ? 1 : 0;
    rk.style.transform = `translateX(${io(sw) * (mob() ? 95 : 115)}vw) rotate(${-60 + io(sw) * 75}deg)`;
    const fly = seg(p, .485, .51); gb.style.opacity = p > .47 && p < .515 ? 1 : 0;
    const gx = (mob() ? 60 : 40) + fly * (50 - (mob() ? 60 : 40)), gy = 45 + fly * 5, gs = 1 + ease(fly) * 6;
    gb.style.left = gx + '%'; gb.style.top = gy + '%'; gb.style.transform = `scale(${gs})`;
    if (p > .4) arm(f2);
    const open2 = ease(seg(p, .5, .53)); $('#f2').style.clipPath = `circle(${p >= .53 ? 150 : open2 * 150}% at 50% 50%)`; $('#f2').style.visibility = p > .495 ? 'visible' : 'hidden';
    /* Film 2 */
    scrub(f2, seg(p, ...S.f2), 1.12 - seg(p, ...S.f2) * .12);
    /* Brücke C: Zoom ins Zentrum (Saiten), das Raster schiebt sich von rechts herein */
    const c = io(seg(p, ...S.bC));
    $('#f2').style.transform = `scale(${1 + c * 1.6})`;
    $('#mRent').style.clipPath = `inset(0 0 0 ${(100 - c * 100).toFixed(1)}%)`;
    $('#mRent').style.visibility = c > 0 && p < .925 ? 'visible' : 'hidden';
    $('#f2').style.visibility = p > .495 && p < .9 ? 'visible' : 'hidden';
    /* Verleih: Karten fahren seitlich durch */
    const tr = $('#trackR'), max = Math.max(0, tr.scrollWidth - innerWidth + 40);
    tr.style.transform = `translateX(${-seg(p, .74, .86) * max}px)`;
    /* Brücke D: Ball rollt aus der Grafik auf die Dielen und öffnet Film 3 */
    const rl = seg(p, .865, .9), roll = $('#roll');
    roll.style.opacity = p > .86 && p < .915 ? 1 : 0;
    const RX = M ? 37.6 : 38.5, RY = M ? 70.4 : 80; /* Handy: Ball im nativen 9:16-Terrassenfilm */
    roll.style.left = (105 - ease(rl) * (105 - RX)) + '%'; roll.style.top = RY + '%'; roll.style.transform = `rotate(${-rl * 720}deg) scale(${1 + seg(p, .895, .915) * 3})`;
    if (p > .78) arm(f3);
    const open3 = ease(seg(p, .895, .925)); $('#f3').style.clipPath = `circle(${p >= .925 ? 150 : open3 * 150}% at ${RX}% ${RY}%)`; $('#f3').style.visibility = p > .89 ? 'visible' : 'hidden';
    scrub(f3, seg(p, ...S.f3), 1.12 - seg(p, ...S.f3) * .12);
    /* Texte + Kopfzeile */
    beats.forEach(el => el.classList.toggle('is-on', p >= +el.dataset.a && p < +el.dataset.b));
    const light = (p > .73 && p < .9) || stage.getBoundingClientRect().bottom < 60;
    top.classList.toggle('on-light', light && !document.body.classList.contains('nav-open'));
    $('#prog').style.width = (p * 100).toFixed(1) + '%';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* Bewertungen */
  const q = $$('#rv blockquote'); let qi = 0; setInterval(() => { q[qi].classList.remove('is-on'); qi = (qi + 1) % q.length; q[qi].classList.add('is-on'); }, 5200);
})();
