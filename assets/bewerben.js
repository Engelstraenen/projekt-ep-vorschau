/* Bewerberseite /bewerben
 * Demo-Modus (data-demo="1", Vorschau): Es wird nichts gesendet. Nach gültiger Eingabe erscheint die Danke-Ansicht.
 * Echtbetrieb: multipart-POST an /bewerbung.php, Antwort als JSON {ok:true} oder {ok:false, fehler:{feld:"Text"}}.
 */
(function () {
  'use strict';
  var form = document.getElementById('bw-form');
  if (!form) return;
  var demo = form.getAttribute('data-demo') === '1';
  var danke = document.getElementById('bw-danke');
  var sammler = document.getElementById('bw-fehler');
  var ts = document.getElementById('bw-ts');
  if (ts) ts.value = String(Math.floor(Date.now() / 1000));
  var MAX = 5 * 1024 * 1024;
  var ERLAUBT = ['pdf', 'doc', 'docx'];

  var verf = document.getElementById('bw-verfuegbar');
  var datumFeld = document.getElementById('bw-datum-feld');
  function datumZeigen() { if (datumFeld) datumFeld.hidden = !(verf && verf.value === 'datum'); }
  if (verf) verf.addEventListener('change', datumZeigen);
  datumZeigen();

  function feld(name) { return form.elements[name]; }
  function zeige(name, text) {
    var el = feld(name), msg = document.getElementById('bw-' + (name === 'lebenslauf' ? 'cv' : name) + '-msg');
    if (el && el.setAttribute) el.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (msg) { msg.textContent = text || ''; msg.hidden = !text; }
  }
  function istEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function istTelefon(v) { return /^[+\d][\d\s\/().-]{5,}$/.test(v) && (v.replace(/\D/g, '').length >= 6); }

  function pruefen() {
    var f = {};
    var name = feld('name').value.trim();
    if (name.length < 2) f.name = 'Bitte geben Sie Ihren Namen ein.';
    var k = feld('kontakt').value.trim();
    if (!k) f.kontakt = 'Bitte geben Sie eine E-Mail-Adresse oder Telefonnummer ein.';
    else if (!istEmail(k) && !istTelefon(k)) f.kontakt = 'Das sieht nicht nach einer E-Mail-Adresse oder Telefonnummer aus. Bitte prüfen.';
    if (!feld('bereich').value) f.bereich = 'Bitte wählen Sie einen Wunschbereich.';
    if (feld('ort').value.trim().length < 2) f.ort = 'Bitte geben Sie einen Ort ein.';
    var g = feld('gehalt').value.trim().replace(/[\s.€]/g, '');
    if (g && !/^\d{3,7}$/.test(g)) f.gehalt = 'Bitte nur eine Zahl in Euro pro Jahr eingeben, zum Beispiel 42000.';
    var cv = feld('lebenslauf');
    if (cv && cv.files && cv.files[0]) {
      var file = cv.files[0], ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ERLAUBT.indexOf(ext) < 0) f.lebenslauf = 'Bitte laden Sie eine PDF- oder Word-Datei hoch (PDF, DOC, DOCX).';
      else if (file.size > MAX) f.lebenslauf = 'Die Datei ist größer als 5 MB. Bitte eine kleinere Datei wählen.';
    }
    if (!feld('einwilligung').checked) f.einwilligung = 'Ohne Ihre Einwilligung können wir Sie nicht in den Kandidatenpool aufnehmen.';
    return f;
  }

  ['name', 'kontakt', 'bereich', 'ort', 'gehalt', 'lebenslauf', 'einwilligung'].forEach(function (n) {
    var el = feld(n); if (!el) return;
    el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'file' ? 'change' : 'input', function () {
      if (el.getAttribute('aria-invalid') === 'true') { var f = pruefen(); zeige(n, f[n] || ''); }
    });
  });

  function fehlerZeigen(f) {
    var namen = Object.keys(f);
    namen.forEach(function (n) { zeige(n, f[n]); });
    if (!namen.length) { sammler.hidden = true; return; }
    sammler.textContent = namen.length === 1 ? 'Bitte prüfen Sie ein Feld.' : 'Bitte prüfen Sie ' + namen.length + ' Felder.';
    sammler.hidden = false;
    var erstes = feld(namen[0]);
    var schritt = erstes && erstes.closest ? erstes.closest('[data-schritt]') : null;
    if (schritt && window.bwSchritt) window.bwSchritt(Number(schritt.getAttribute('data-schritt')));
    if (erstes && erstes.focus) erstes.focus({ preventScroll: true });
    var ziel = sammler.hidden ? erstes : sammler;
    if (ziel && ziel.scrollIntoView) ziel.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function erfolg() {
    var name = feld('name').value.trim().split(/\s+/)[0] || '';
    var ziel = danke.querySelector('[data-bw-name]');
    if (ziel) ziel.textContent = name ? name : 'Ihre Angaben';
    form.hidden = true;
    var kopf = document.querySelector('[data-bw-formkopf]'); if (kopf) kopf.hidden = true;
    danke.hidden = false;
    danke.focus({ preventScroll: true });
    danke.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    ['name', 'kontakt', 'bereich', 'ort', 'gehalt', 'lebenslauf', 'einwilligung'].forEach(function (n) { zeige(n, ''); });
    var f = pruefen();
    if (Object.keys(f).length) { fehlerZeigen(f); return; }
    sammler.hidden = true;
    if (demo) { erfolg(); return; }
    var btn = form.querySelector('button[type=submit]');
    if (btn) { btn.disabled = true; btn.textContent = 'Wird gesendet …'; }
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (j) {
        if (j && j.ok) { erfolg(); return; }
        if (j && j.fehler && typeof j.fehler === 'object') { fehlerZeigen(j.fehler); return; }
        sammler.textContent = (j && j.meldung) || 'Das Senden hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie an kontakt@projektex.de.';
        sammler.hidden = false;
      })
      .catch(function () {
        sammler.textContent = 'Keine Verbindung. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal.';
        sammler.hidden = false;
      })
      .then(function () { if (btn) { btn.disabled = false; btn.textContent = 'Bewerbung senden'; } });
  });

  var nochmal = document.getElementById('bw-nochmal');
  if (nochmal) nochmal.addEventListener('click', function () {
    danke.hidden = true; form.hidden = false;
    var kopf = document.querySelector('[data-bw-formkopf]'); if (kopf) kopf.hidden = false;
    form.reset(); datumZeigen(); if (ts) ts.value = String(Math.floor(Date.now() / 1000));
    if (window.bwSchritt) window.bwSchritt(1);
    feld('name').focus();
  });

  // Bereichskarten / Bereichsliste: Auswahl ins Formular übernehmen
  document.querySelectorAll('[data-bw-bereich]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      var sel = feld('bereich'); if (sel) sel.value = b.getAttribute('data-bw-bereich');
      var ziel = document.getElementById('bewerbung');
      if (ziel) { e.preventDefault(); ziel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
      if (window.bwSchritt) window.bwSchritt(1);
    });
  });
})();
