/* V4: Gewerk-Feld, Kacheln/Chips mit Gewerk, Vorauswahl per ?bereich=handwerk, ?gewerk=... oder Unterseite /bewerben/handwerk/ */
(function () {
  'use strict';
  var form = document.getElementById('bw-form');
  if (!form) return;
  var bereich = form.elements['bereich'];
  var gewerkFeld = document.getElementById('bw-gewerk-feld');
  var gewerk = form.elements['gewerk'];
  var GEWERKE = ['shk', 'elektroniker', 'kfz', 'dachdecker', 'maler', 'maurer', 'anderes'];
  var BEREICHE = ['handwerk', 'steuer', 'pflege', 'logistik', 'lager-buero-verkauf', 'helfer'];

  function gewerkZeigen() {
    if (!gewerkFeld) return;
    var hw = bereich && bereich.value === 'handwerk';
    gewerkFeld.hidden = !hw;
    if (!hw && gewerk) gewerk.value = '';
    markieren();
  }
  function markieren() {
    document.querySelectorAll('[data-bw-bereich]').forEach(function (b) {
      var gb = b.getAttribute('data-bw-gewerk');
      var an = bereich && b.getAttribute('data-bw-bereich') === bereich.value && (gb ? (gewerk && gewerk.value === gb) : !(gewerk && gewerk.value && bereich.value === 'handwerk' && b.classList.contains('v4-chip')));
      b.setAttribute('aria-pressed', an ? 'true' : 'false');
    });
  }
  if (bereich) bereich.addEventListener('change', gewerkZeigen);
  if (gewerk) gewerk.addEventListener('change', markieren);

  function waehlen(b, g, scrollen) {
    if (!bereich || BEREICHE.indexOf(b) < 0) return;
    bereich.value = b;
    gewerkZeigen();
    if (gewerk && b === 'handwerk' && g && GEWERKE.indexOf(g) >= 0) gewerk.value = g;
    markieren();
    if (window.bwSchritt) window.bwSchritt(1);
    if (scrollen) {
      var ziel = document.getElementById('bewerbung');
      if (ziel) ziel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      var n = form.elements['name']; if (n && window.innerWidth >= 980) n.focus({ preventScroll: true });
    }
  }

  // eigene Behandlung der Kacheln (mit Gewerk), ersetzt die allgemeine aus bewerben.js
  document.querySelectorAll('[data-bw-bereich]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      waehlen(b.getAttribute('data-bw-bereich'), b.getAttribute('data-bw-gewerk') || '', true);
    }, true);
  });

  // Vorauswahl aus Adresse
  var p = new URLSearchParams(location.search);
  var b = (p.get('bereich') || '').toLowerCase();
  var g = (p.get('gewerk') || '').toLowerCase();
  if (!b && /\/bewerben\/handwerk\/?$|\/v4\/handwerk\/?$/.test(location.pathname)) b = 'handwerk';
  if (!b && g) b = 'handwerk';
  if (b) waehlen(b, g, false);
  gewerkZeigen();

  var nochmal = document.getElementById('bw-nochmal');
  if (nochmal) nochmal.addEventListener('click', function () { setTimeout(gewerkZeigen, 0); });
})();
