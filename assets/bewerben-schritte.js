/* V3: Formular in drei Schritten. Ohne JavaScript bleibt das ganze Formular sichtbar. */
(function () {
  'use strict';
  var form = document.getElementById('bw-form');
  if (!form) return;
  var teile = Array.prototype.slice.call(form.querySelectorAll('[data-schritt]'));
  var liste = document.getElementById('bw-schrittliste');
  var zurueck = document.getElementById('bw-zurueck');
  var weiter = document.getElementById('bw-weiter');
  var senden = document.getElementById('bw-senden-wrap');
  var aktuell = 1, n = teile.length;
  form.classList.add('bw-mit-schritten');
  function zeigen(s, fokus) {
    aktuell = Math.min(Math.max(1, s), n);
    teile.forEach(function (t) { t.hidden = Number(t.getAttribute('data-schritt')) !== aktuell; });
    if (liste) Array.prototype.forEach.call(liste.children, function (li, i) {
      if (i + 1 === aktuell) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.classList.toggle('bw-fertig', i + 1 < aktuell);
    });
    zurueck.hidden = aktuell === 1;
    weiter.hidden = aktuell === n;
    senden.hidden = aktuell !== n;
    if (fokus) {
      var h = teile[aktuell - 1].querySelector('h3');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      var oben = document.getElementById('bewerbung'); if (oben) oben.scrollIntoView({ block: 'start' });
    }
  }
  function markiere(el, text) {
    var id = el.id + '-msg', msg = document.getElementById(id);
    el.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (msg) { msg.textContent = text || ''; msg.hidden = !text; }
  }
  function teilOk(s) {
    var t = teile[s - 1], erster = null;
    t.querySelectorAll('input, select').forEach(function (el) {
      if (!el.required) return;
      var leer = !String(el.value).trim() || (el.name === 'name' && el.value.trim().length < 2);
      var text = '';
      if (leer) text = el.name === 'bereich' ? 'Bitte wählen Sie einen Wunschbereich.' : el.name === 'kontakt' ? 'Bitte geben Sie eine E-Mail-Adresse oder Telefonnummer ein.' : el.name === 'ort' ? 'Bitte geben Sie einen Ort ein.' : 'Bitte geben Sie Ihren Namen ein.';
      if (!leer && el.name === 'kontakt') {
        var v = el.value.trim();
        var mail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), tel = /^[+\d][\d\s\/().-]{5,}$/.test(v) && v.replace(/\D/g, '').length >= 6;
        if (!mail && !tel) text = 'Das sieht nicht nach einer E-Mail-Adresse oder Telefonnummer aus. Bitte prüfen.';
      }
      markiere(el, text);
      if (text && !erster) erster = el;
    });
    if (erster) erster.focus();
    return !erster;
  }
  weiter.addEventListener('click', function () { if (teilOk(aktuell)) zeigen(aktuell + 1, true); });
  zurueck.addEventListener('click', function () { zeigen(aktuell - 1, true); });
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && aktuell < n && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); weiter.click(); }
  });
  window.bwSchritt = function (s) { zeigen(s, false); };
  zeigen(1, false);
})();
