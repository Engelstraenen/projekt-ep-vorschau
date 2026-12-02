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
  const stage = $('#stage'); stage.style.height = (mob() ? 1000 : 1150) + 'svh';

  /* Menü + Kopfzeilenfarbe */
  const burger = $('.st-burger'), nav = $('#nav');
  burger.onclick = () => { const o = nav.classList.toggle('is-open'); document.body.classList.toggle('nav-open', o); burger.setAttribute('aria-expanded', o); };
  $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); document.body.classList.remove('nav-open'); }));

  /* Filme: Datei genau einmal setzen, wenn das Kapitel naht; per Scroll spulen */
  const films = ['#f1', '#f2', '#f3'].map(id => { const el = $(id), v = $('video', el); return { el, v, set: false }; });
  function arm(f) { if (f.set) return; f.set = true; f.v.src = mob() ? f.v.dataset.m : f.v.dataset.d; f.v.preload = 'auto'; f.v.addEventListener('loadeddata', () => f.el.classList.add('has-video'), { once: true }); f.v.load(); }
  function scrub(f, t, still) { if (f.v.readyState >= 2 && f.v.duration) { const tt = t * (f.v.duration - 0.05); if (Math.abs(f.v.currentTime - tt) > 0.03) f.v.currentTime = tt; } else { $('img', f.el).style.transform = `scale(${still})`; } }
  arm(films[0]);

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
  const arc = $('#arc'), L = arc.getTotalLength(); arc.style.strokeDasharray = L;
  const beats = $$('.beat'), top = $('#top');
  let p = 0;
  const onScroll = () => { const r = stage.getBoundingClientRect(); p = clamp(-r.top / (r.height - innerHeight)); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  function frame() {
    /* Film 1 */
    scrub(f1, seg(p, 0, .21), 1.1 - seg(p, 0, .21) * .1);
    const b = seg(p, .09, .175); arc.style.strokeDashoffset = L * (1 - b); arc.style.opacity = p > .085 && p < .23 ? 1 : 0;
    $('#spd').textContent = Math.round(187 * ease(seg(p, .09, .14)));
    $('#tSpeed').classList.toggle('is-on', p > .09 && p < .22);
    const landed = p > .175 && p < .26; $('#land').setAttribute('opacity', landed ? 1 : 0); $('#tIn').classList.toggle('is-on', landed);
    /* Brücke A: Zoom in den Aufprall, grüner Kreis wächst aus dem Punkt */
    const a = io(seg(p, ...S.bA));
    f1.el.style.transform = `scale(${1 + a * 2.2})`; f1.el.style.transformOrigin = '60% 61%';
    $('#mBook').style.clipPath = `circle(${(a * 150).toFixed(1)}% at 60% 61%)`;
    $('#mBook').style.visibility = a > 0 && p < .56 ? 'visible' : 'hidden';
    f1.el.style.visibility = p < .29 ? 'visible' : 'hidden';
    /* Buchung: Uhr läuft mit dem Scroll durch den Tag */
    if (p > .26 && p < .47) paint(7 + Math.round(seg(p, .29, .43) * 14));
    $('#card').classList.toggle('is-on', p > .36 && p < .47);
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
    roll.style.left = (105 - ease(rl) * 66.5) + '%'; roll.style.top = '80%'; roll.style.transform = `rotate(${-rl * 720}deg) scale(${1 + seg(p, .895, .915) * 3})`;
    if (p > .78) arm(f3);
    const open3 = ease(seg(p, .895, .925)); $('#f3').style.clipPath = `circle(${p >= .925 ? 150 : open3 * 150}% at 38.5% 80%)`; $('#f3').style.visibility = p > .89 ? 'visible' : 'hidden';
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
