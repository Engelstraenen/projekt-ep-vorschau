
(function () {
  var story = document.getElementById('story');
  var layers = [].slice.call(story.querySelectorAll('.layer'));
  var caps = [].slice.call(story.querySelectorAll('.cap'));
  var dots = [].slice.call(story.querySelectorAll('.dots button'));
  var hint = story.querySelector('.hint');
  var N = layers.length, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches, tick = false;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function draw() {
    tick = false;
    var r = story.getBoundingClientRect(), total = r.height - window.innerHeight;
    var force = /[#&]p=([\d.]+)/.exec(location.hash);  // nur zum Prüfen: …/story/#p=1.3
    var p = force ? +force[1] : clamp(-r.top / total) * N;   // 0 … N, jedes Kapitel ist 1 breit
    var cur = Math.min(N - 1, Math.floor(p));
    layers.forEach(function (l, i) {
      // Bild i blendet in den letzten 35 % des Vorgängers ein
      var o = i === 0 ? 1 : clamp((p - (i - 0.35)) / 0.35);
      l.style.opacity = still ? (i === cur ? 1 : 0) : o;
      if (!still) l.firstElementChild.lastElementChild.style.transform = 'scale(' + (1.06 - 0.06 * clamp(p - i + 0.35)) + ')';
    });
    caps.forEach(function (c, i) {
      var local = p - i;                             // 0 … 1 innerhalb des Kapitels
      var o = i === N - 1 ? clamp(local / 0.2) : clamp(local / 0.2 + (i === 0 ? 1 : 0)) * clamp((0.72 - local) / 0.14);
      if (still) o = i === cur ? 1 : 0;
      c.style.opacity = o;
      c.style.transform = still ? '' : 'translateY(' + (1 - o) * 26 + 'px)';
      c.classList.toggle('on', o > 0.5);
    });
    var end = r.bottom < window.innerHeight * 0.6;
    dots.forEach(function (d, i) { d.setAttribute('aria-current', (end ? i === N : !end && i === cur) ? 'true' : 'false'); });
    hint.style.opacity = p > 0.15 ? 0 : 1;
  }
  function req() { if (!tick) { tick = true; requestAnimationFrame(draw); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  dots.forEach(function (d, i) {
    d.addEventListener('click', function () {
      var top = story.getBoundingClientRect().top + window.pageYOffset;
      var total = story.offsetHeight - window.innerHeight;
      var y = i >= N ? document.getElementById('wahl').getBoundingClientRect().top + window.pageYOffset : top + total * ((i + 0.3) / N);
      window.scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
    });
  });
  draw();
})();
