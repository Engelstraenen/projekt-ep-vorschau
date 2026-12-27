// Leistungsmenü: öffnen/schließen per Klick, Escape und Klick außerhalb. Funktioniert auf allen Seiten.
(() => {
  const panel = document.getElementById('mega');
  if (!panel) return;
  const triggers = [...document.querySelectorAll('[aria-controls="mega"]')];
  let lastTrigger = null;
  const setOpen = (open, trigger) => {
    panel.classList.toggle('open', open);
    panel.toggleAttribute('inert', !open);
    triggers.forEach((t) => t.setAttribute('aria-expanded', String(open)));
    if (open) { lastTrigger = trigger; panel.querySelector('a')?.focus({ preventScroll: true }); }
    else if (lastTrigger && panel.contains(document.activeElement)) lastTrigger.focus({ preventScroll: true });
  };
  setOpen(false);
  triggers.forEach((t) => t.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!panel.classList.contains('open'), t); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) setOpen(false); });
  document.addEventListener('click', (e) => { if (panel.classList.contains('open') && !panel.contains(e.target)) setOpen(false); });
  // Klick auf einen Anker innerhalb der Seite schließt das Menü
  panel.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
})();

// Lesefortschritt oben: Breite = gescrollter Anteil der Seite (funktioniert auch mit Lenis, da es nativ scrollt)
(() => {
  const bar = document.getElementById('scrollbar');
  if (!bar) return;
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  bar.style.transform = 'scaleX(0)';
})();


// Liquid Glass: SVG-Brechungsfilter (#lg-refract) — idempotent, Chromium only
(() => {
  if (document.getElementById('lg-refract')) return;
  const chromium = !!(navigator.userAgentData && navigator.userAgentData.brands.some((b) => /Chrom/.test(b.brand)));
  if (!chromium || matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">'
    + '<filter id="lg-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'
    + '<feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="2" seed="7" result="n"/>'
    + '<feGaussianBlur in="n" stdDeviation="2" result="nb"/>'
    + '<feDisplacementMap in="SourceGraphic" in2="nb" scale="14" xChannelSelector="R" yChannelSelector="G"/>'
    + '</filter></svg>';
  const mount = () => {
    document.body.insertAdjacentHTML('beforeend', svg);
    document.documentElement.classList.add('lg-svg');
  };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();

// WS-37: Handy-Anrufleiste unter der Kopfzeile (nur Mobil bis 860 px).
// Telefonnummer und KI-Hinweis werden aus dem vorhandenen Fußbereich der Seite übernommen.
(() => {
  const header = document.querySelector('header.top');
  if (!header || document.querySelector('.px-callbar')) return;
  const mq = matchMedia('(max-width: 860px)');
  const LABEL = { de: 'Anrufen', en: 'Call', fr: 'Appeler', nl: 'Bellen', tr: 'Ara', ru: 'Позвонить', uk: 'Подзвонити', ar: 'اتصال', ja: '電話する', ko: '전화하기', zh: '致电' };
  let bar = null;
  const build = () => {
    if (bar || !mq.matches) return;
    const src = document.querySelector('a[href^="tel:"]');
    const tel = src ? src.getAttribute('href') : 'tel:+4915204388945';
    const number = src && src.textContent.trim() ? src.textContent.trim() : '+49 1520 4388945';
    const hintEl = document.querySelector('.wa-ki');
    const lang = (document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
    const hint = hintEl && hintEl.textContent.trim() ? hintEl.textContent.trim() : 'Hier antwortet unser KI-Assistent';
    const label = LABEL[lang] || LABEL.de;
    bar = document.createElement('div');
    bar.className = 'px-callbar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', label);
    const a = document.createElement('a');
    a.className = 'px-callbar-link';
    a.href = tel;
    a.setAttribute('aria-describedby', 'px-callbar-ki');
    a.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M6.6 3.5h2.2l1.6 4-1.9 1.2a11 11 0 0 0 6.8 6.8l1.2-1.9 4 1.6v2.2c0 1.1-.9 2-2 2A15.5 15.5 0 0 1 4.6 5.5c0-1.1.9-2 2-2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    const l = document.createElement('span'); l.className = 'px-callbar-label'; l.textContent = label;
    const sep = document.createElement('span'); sep.className = 'px-callbar-sep'; sep.setAttribute('aria-hidden', 'true');
    const n = document.createElement('span'); n.className = 'px-callbar-num'; n.textContent = number; n.dir = 'ltr';
    a.append(l, sep, n);
    const k = document.createElement('small'); k.className = 'px-callbar-ki'; k.id = 'px-callbar-ki'; k.textContent = hint;
    bar.append(a, k);
    header.insertAdjacentElement('afterend', bar);
    if (getComputedStyle(header).position === 'fixed') bar.classList.add('px-callbar--fixed-hdr');
    document.documentElement.classList.add('px-has-callbar');
    measure();
  };
  const measure = () => {
    if (!bar) return;
    const r = header.getBoundingClientRect();
    // Höhe der Kopfzeile inkl. eventueller Rahmen
    document.documentElement.style.setProperty('--px-hdr-h', Math.round(header.offsetHeight) + 'px');
    document.documentElement.style.setProperty('--px-callbar-h', bar.offsetHeight + 'px');
  };
  const remove = () => {
    if (!bar || mq.matches) return;
    bar.remove(); bar = null;
    document.documentElement.classList.remove('px-has-callbar');
  };
  build();
  mq.addEventListener('change', () => { build(); remove(); measure(); });
  addEventListener('resize', measure, { passive: true });
  addEventListener('load', measure);
})();
