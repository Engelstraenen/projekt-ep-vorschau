/* Check-Seite (/check/): Herkunft aus dem Link, Formularprüfung, Zustände (Danke, Fehler, Vorschau), Preisablauf.
 * Kein Speicher im Browser (kein Cookie, kein localStorage): Herkunft liegt nur in der URL und im Formular.
 * Die echte Prüfung macht check-anfrage.php auf dem Server. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  var KEYS = ['ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var OK = /^[A-Za-z0-9._~+\-]{1,80}$/;
  var herkunft = {};
  KEYS.forEach(function (k) {
    var v = (q.get(k) || '').trim();
    if (!OK.test(v)) v = '';
    herkunft[k] = v;
    document.querySelectorAll('input[type=hidden][name="' + k + '"]').forEach(function (el) { el.value = v; });
  });

  var f = document.getElementById('check-form');
  var status = document.getElementById('check-status');
  var danke = document.getElementById('check-danke');
  var vorschau = document.getElementById('check-vorschau');
  var PREVIEW = !/(^|\.)projektex\.de$/i.test(location.hostname);

  document.querySelectorAll('input[name=ts]').forEach(function (el) { el.value = String(Math.floor(Date.now() / 1000)); });

  /* Eröffnungspreise nach Ablauf ausblenden (gilt bis 31.12.2026, Datum nach Berliner Zeit) */
  (function () {
    var heute;
    try { heute = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()); } catch (e) { return; }
    document.querySelectorAll('[data-gueltig-bis]').forEach(function (el) {
      if (heute > el.getAttribute('data-gueltig-bis')) el.hidden = true;
    });
    document.querySelectorAll('[data-nach-ablauf]').forEach(function (el) {
      var bis = el.getAttribute('data-nach-ablauf');
      el.hidden = !(heute > bis);
    });
  })();

  /* Danke-Zustand (Weiterleitung von check-anfrage.php) und Fehlerhinweise */
  if (q.get('danke') === '1' && f && danke) {
    f.hidden = true;
    var kopf = document.getElementById('check-form-kopf'); if (kopf) kopf.hidden = true;
    danke.hidden = false;
    danke.setAttribute('tabindex', '-1');
    danke.focus({ preventScroll: true });
    var anker = document.getElementById('anfrage');
    if (anker && anker.scrollIntoView) anker.scrollIntoView({ block: 'start' });
    /* Messpunkt: nur wirksam, wenn GA4 nach Einwilligung geladen ist (derzeit keine ID eingetragen = keine Wirkung) */
    window.addEventListener('load', function () {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'generate_lead', { lead_source: 'check-seite', ref: herkunft.ref, campaign: herkunft.utm_campaign });
      }
      if (window.history && history.replaceState) {
        var u = new URL(location.href); u.searchParams.delete('danke'); history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    });
  }
  var FEHLER = {
    eingabe: 'Bitte prüfen Sie Name und Betrieb.',
    telefon: 'Bitte prüfen Sie die Telefonnummer.',
    einwilligung: 'Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.',
    herkunft: 'Das Formular konnte nicht von dieser Seite aus gesendet werden. Bitte laden Sie die Seite neu.',
    rate: 'Zu viele Anfragen in kurzer Zeit. Bitte versuchen Sie es später noch einmal oder rufen Sie uns an.',
    senden: 'Das Senden hat leider nicht geklappt. Bitte rufen Sie uns an oder schreiben Sie an kontakt@projektex.de.'
  };
  if (q.get('fehler') && status) status.textContent = FEHLER[q.get('fehler')] || FEHLER.senden;

  /* Prüfung im Browser */
  var MSG = {
    name: 'Bitte nennen Sie uns Ihren Namen.',
    betrieb: 'Bitte nennen Sie den Namen Ihres Betriebs.',
    telefon: 'Bitte geben Sie eine Telefonnummer an, unter der wir Sie erreichen.',
    webseite: 'Das sieht nicht nach einer Internetadresse aus. Sie können das Feld auch leer lassen.',
    einwilligung: 'Bitte stimmen Sie zu, damit wir Sie zurückrufen dürfen.'
  };
  function gueltig(el) {
    var v = (el.value || '').trim();
    switch (el.name) {
      case 'name': return v.length > 1;
      case 'betrieb': return v.length > 1;
      case 'telefon': return /^[0-9 +().\/\-]{6,30}$/.test(v) && (v.match(/\d/g) || []).length >= 6;
      case 'webseite': return v === '' || /^(https?:\/\/)?[^\s\/]+\.[^\s\/.]{2,}([\/?#]\S*)?$/i.test(v);
      case 'einwilligung': return el.checked;
    }
    return true;
  }
  function pruefe(el) {
    var ok = gueltig(el);
    var e = document.getElementById('e-' + el.name);
    if (e) e.textContent = ok ? '' : MSG[el.name];
    el.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }
  var FELDER = f ? ['name', 'betrieb', 'telefon', 'webseite', 'einwilligung'].map(function (n) { return f.elements[n]; }) : [];
  FELDER.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.type === 'checkbox' || (el.value || '').length || el.getAttribute('aria-invalid') === 'true') pruefe(el); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') pruefe(el); });
    el.addEventListener('change', function () { if (el.getAttribute('aria-invalid') === 'true') pruefe(el); });
  });
  if (f) f.addEventListener('submit', function (ev) {
    var erstes = null;
    FELDER.forEach(function (el) { if (!pruefe(el) && !erstes) erstes = el; });
    if (erstes) { ev.preventDefault(); erstes.focus(); if (status) status.textContent = 'Bitte prüfen Sie die markierten Felder.'; return; }
    if (status) status.textContent = '';
    if (PREVIEW) {
      /* Vorschau (GitHub Pages, kein PHP): nichts wird gesendet, die Felder werden nur angezeigt */
      ev.preventDefault();
      if (!vorschau) return;
      var zeilen = [];
      new FormData(f).forEach(function (v, k) { if (k !== 'ts' && k !== 'c_hp') zeilen.push(k + ' = ' + (v === '' ? '(leer)' : v)); });
      var pre = vorschau.querySelector('pre'); if (pre) pre.textContent = zeilen.join('\n');
      vorschau.hidden = false; vorschau.setAttribute('tabindex', '-1'); vorschau.focus();
      return;
    }
    var b = f.querySelector('button[type=submit]');
    if (b) { b.disabled = true; b.setAttribute('aria-busy', 'true'); }
  });

  /* Mobile: feste Leiste mit dem Rückruf-Knopf, solange weder Anfang noch Formular im Bild sind */
  var bar = document.querySelector('[data-sticky-cta]');
  if (bar && 'IntersectionObserver' in window) {
    var sichtbar = { hero: true, form: false };
    var upd = function () { bar.classList.toggle('is-weg', sichtbar.hero || sichtbar.form); };
    var beobachte = function (el, key, schwelle) {
      if (!el) return;
      new IntersectionObserver(function (es) { sichtbar[key] = es[0].isIntersecting; upd(); }, { threshold: schwelle }).observe(el);
    };
    beobachte(document.querySelector('.v3-hero .v3-cta'), 'hero', 0.5);
    beobachte(document.getElementById('anfrage'), 'form', 0.12);
  }
})();
