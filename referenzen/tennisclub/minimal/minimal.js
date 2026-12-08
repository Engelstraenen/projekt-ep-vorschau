/* Minimal-Fassung: Menü, Kopfzeilen-Linie, aktiver Menüpunkt, Feld-Lineal. Sonst nichts. */
(() => {
  const top = document.getElementById('top');
  const burger = document.querySelector('.burger');
  const nav = document.getElementById('nav');

  const setOpen = (open) => {
    document.body.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  };
  burger.addEventListener('click', () => setOpen(!document.body.classList.contains('nav-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

  const onScroll = () => top.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const rulers = document.querySelectorAll('.ruler');
  if (!('IntersectionObserver' in window)) { rulers.forEach((r) => r.classList.add('is-in')); return; }

  const rulerIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); rulerIO.unobserve(e.target); }
  }), { threshold: 0.35 });
  rulers.forEach((r) => rulerIO.observe(r));

  const links = new Map([...nav.querySelectorAll('a[href^="#"]')].map((a) => [a.getAttribute('href').slice(1), a]));
  const navIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((l) => l.removeAttribute('aria-current'));
    const a = links.get(e.target.id);
    if (a) a.setAttribute('aria-current', 'true');
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) navIO.observe(s); });
})();
