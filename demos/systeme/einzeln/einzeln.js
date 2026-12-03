/* Version 2: wählt ein Haus per Klick oder #Anker, ohne Seitenwechsel. Ohne JS stehen alle Häuser untereinander. */
(function () {
  var root = document.querySelector('[data-md]');
  if (!root) return;
  document.documentElement.classList.add('js');
  var links = [].slice.call(root.querySelectorAll('.md-list a'));
  var panels = [].slice.call(root.querySelectorAll('.panel'));
  function show(k, push) {
    var ok = panels.some(function (p) { return p.id === k; });
    if (!ok) k = panels[0].id;
    panels.forEach(function (p) { p.hidden = p.id !== k; });
    links.forEach(function (a) { a.setAttribute('aria-current', String(a.dataset.k === k)); });
    if (push) history.replaceState(null, '', '#' + k);
  }
  links.forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); show(a.dataset.k, true); if (window.matchMedia('(max-width:760px)').matches) root.querySelector('.md-panels').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  });
  window.addEventListener('hashchange', function () { show(location.hash.slice(1), false); });
  show(location.hash.slice(1), false);
})();
