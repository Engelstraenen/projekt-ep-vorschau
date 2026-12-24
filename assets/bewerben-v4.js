/* V4: Alle Berufe & Branchen + Gewerk-Feld für Handwerk, Vorauswahl per ?bereich=..., ?gewerk=... oder Unterseite /bewerben/handwerk/ */
(function () {
  'use strict';
  var form = document.getElementById('bw-form');
  if (!form) return;
  var bereich = form.elements['bereich'];
  var gewerkFeld = document.getElementById('bw-gewerk-feld');
  var gewerk = form.elements['gewerk'];
  var GEWERKE = ['shk', 'elektroniker', 'kfz', 'dachdecker', 'maler', 'maurer', 'anderes'];
  var BEREICHE = [
    'aerzte-medizin', 'pflege', 'steuer-finanzen', 'fuehrung',
    'handwerk-technik', 'buero-logistik-recht',
    'recht', 'buero', 'logistik', 'verkauf', 'weitere'
  ];
  var ALIAS = {
    'handwerk': 'handwerk-technik',
    'steuer': 'steuer-finanzen',
    'medizin': 'aerzte-medizin',
    'aerzte': 'aerzte-medizin',
    'lager-buero-verkauf': 'buero-logistik-recht',
    'helfer': 'weitere'
  };

  function normBereich(b) {
    var k = String(b || '').toLowerCase().trim();
    return ALIAS[k] || k;
  }

  function gewerkZeigen() {
    if (!gewerkFeld) return;
    var hw = bereich && bereich.value === 'handwerk-technik';
    gewerkFeld.hidden = !hw;
    if (!hw && gewerk) gewerk.value = '';
    markieren();
  }

  function markieren() {
    document.querySelectorAll('[data-bw-bereich]').forEach(function (b) {
      var nb = normBereich(b.getAttribute('data-bw-bereich'));
      var gb = b.getAttribute('data-bw-gewerk');
      var an = bereich && nb === bereich.value && (
        gb ? (gewerk && gewerk.value === gb)
           : !(gewerk && gewerk.value && bereich.value === 'handwerk-technik' && b.classList.contains('v4-chip'))
      );
      b.setAttribute('aria-pressed', an ? 'true' : 'false');
    });
  }

  if (bereich) bereich.addEventListener('change', gewerkZeigen);
  if (gewerk) gewerk.addEventListener('change', markieren);

  function waehlen(b, g, scrollen) {
    var nb = normBereich(b);
    if (!bereich || BEREICHE.indexOf(nb) < 0) return;
    bereich.value = nb;
    gewerkZeigen();
    if (gewerk && nb === 'handwerk-technik' && g && GEWERKE.indexOf(g) >= 0) {
      gewerk.value = g;
    } else if (gewerk && nb === 'handwerk-technik' && !g) {
      gewerk.value = '';
    }
    markieren();
    if (window.bwSchritt) window.bwSchritt(1);
    if (scrollen) {
      var ziel = document.getElementById('bewerbung');
      if (ziel) ziel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      var n = form.elements['name'];
      if (n && window.innerWidth >= 980) n.focus({ preventScroll: true });
    }
  }

  document.querySelectorAll('[data-bw-bereich]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      waehlen(b.getAttribute('data-bw-bereich'), b.getAttribute('data-bw-gewerk') || '', true);
    }, true);
  });

  // Vorauswahl aus Adresse (?bereich=..., ?gewerk=...) oder Unterseite /handwerk/
  var p = new URLSearchParams(location.search);
  var b = normBereich(p.get('bereich') || '');
  var g = (p.get('gewerk') || '').toLowerCase().trim();
  if (!b && /\/handwerk(\/|\/index\.html)?$/.test(location.pathname)) b = 'handwerk-technik';
  if (!b && g) b = 'handwerk-technik';
  if (b) waehlen(b, g, false);
  gewerkZeigen();

  var nochmal = document.getElementById('bw-nochmal');
  if (nochmal) nochmal.addEventListener('click', function () { setTimeout(gewerkZeigen, 0); });
})();
