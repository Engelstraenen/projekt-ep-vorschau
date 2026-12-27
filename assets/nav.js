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

// WS-37 V2.1: kompakte Anruf-Kachel unten rechts (nur Mobil bis 860 px, erscheint nach kurzem Scrollen).
// Ausgeblendet, solange der Cookie-Banner sichtbar oder das mobile Menü offen ist. Ersetzt die Anrufleiste aus PR #109.
// Telefonnummer wird aus dem Fußbereich der Seite übernommen.
(() => {
  const header = document.querySelector('header.top');
  if (!header) return;
  const mq = matchMedia('(max-width: 860px)');
  const LABEL = { de: 'Anrufen', en: 'Call', fr: 'Appeler', nl: 'Bellen', tr: 'Ara', ru: 'Позвонить', uk: 'Подзвонити', ar: 'اتصال', ja: '電話する', ko: '전화하기', zh: '致电' };
  const KI_SHORT = { de: 'KI-Assistent', en: 'AI assistant', fr: 'Assistant IA', nl: 'AI-assistent', tr: 'YZ asistanı', ru: 'ИИ-ассистент', uk: 'ШІ-асистент', ar: 'مساعد الذكاء الاصطناعي', ja: 'AIアシスタント', ko: 'AI 어시스턴트', zh: 'AI 助手' };
  const lang = (document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
  const label = LABEL[lang] || LABEL.de;
  const ICON = (s) => '<svg class="px2-ico" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true" focusable="false"><path d="M6.6 3.5h2.2l1.6 4-1.9 1.2a11 11 0 0 0 6.8 6.8l1.2-1.9 4 1.6v2.2c0 1.1-.9 2-2 2A15.5 15.5 0 0 1 4.6 5.5c0-1.1.9-2 2-2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  let mounted = false;
  let cleanups = [];
  let tile = null;

  function mountV21() {
    if (document.querySelector('.px2-tile')) return;
    const src = document.querySelector('.epf-phone a[href^="tel:"]') || [...document.querySelectorAll('a[href^="tel:"]')].find((a) => !a.closest('.px2-tile') && /^\+?[\d\s]+$/.test(a.textContent.trim()));
    const tel = src ? src.getAttribute('href') : 'tel:+4915204388945';
    const rawNum = src ? src.textContent.trim() : '';
    const number = /^\+?[\d\s]+$/.test(rawNum) ? rawNum : '+49 1520 4388945';
    const hintEl = document.querySelector('.wa-ki');
    const hint = hintEl && hintEl.textContent.trim() ? hintEl.textContent.trim() : 'Hier antwortet unser KI-Assistent';
    const a = el('a', 'px2-tile');
    a.href = tel;
    a.setAttribute('aria-label', label + ' ' + number + '. ' + hint);
    a.setAttribute('aria-describedby', 'px2-tile-ki');
    a.insertAdjacentHTML('beforeend', ICON(18));
    const txt = el('span', 'px2-tile-txt');
    const ki = el('small', 'px2-tile-ki', KI_SHORT[lang] || KI_SHORT.de); ki.id = 'px2-tile-ki';
    txt.append(el('span', 'px2-tile-main', label), ki);
    a.appendChild(txt);
    document.body.appendChild(a);
    tile = a;
    const mega = document.getElementById('mega');
    const update = () => {
      const cookieOpen = document.documentElement.classList.contains('show--consent') || document.documentElement.classList.contains('show--preferences');
      const menuOpen = !!(mega && mega.classList.contains('open'));
      const scrolled = (window.scrollY || window.pageYOffset || 0) >= 120;
      a.classList.toggle('show', mq.matches && scrolled && !cookieOpen && !menuOpen);
    };
    addEventListener('scroll', update, { passive: true });
    const mo1 = new MutationObserver(update);
    mo1.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    cleanups.push(() => mo1.disconnect());
    if (mega) {
      const mo2 = new MutationObserver(update);
      mo2.observe(mega, { attributes: true, attributeFilter: ['class'] });
      cleanups.push(() => mo2.disconnect());
    }
    update();
    const t = setTimeout(update, 800);
    cleanups.push(() => clearTimeout(t));
    cleanups.push(() => { removeEventListener('scroll', update); a.remove(); tile = null; });
  }

  const mount = () => {
    if (mounted || !mq.matches) return;
    mounted = true;
    mountV21();
  };
  const unmount = () => {
    if (!mounted || mq.matches) return;
    while (cleanups.length) cleanups.pop()();
    mounted = false;
  };
  mount();
  mq.addEventListener('change', () => { mount(); unmount(); });
})();
