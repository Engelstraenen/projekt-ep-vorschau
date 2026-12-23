/* PROJEKT EX – Kampagne 01 Warteliste (V1.0–V3.0)
 * Clientseitige Prüfung + vorbereiteter Endpunkt /warteliste.php (Double-Opt-In).
 * Im Vorschau-Modus werden keine Daten versendet.
 */
(function () {
  'use strict';

  function initForm(form) {
    var ts = form.querySelector('input[name="ts"]');
    if (ts) ts.value = String(Math.floor(Date.now() / 1000));

    var status = form.querySelector('[data-wl-status]');
    var fName = form.querySelector('input[name="name"]');
    var fFirma = form.querySelector('input[name="firma"]');
    var fEmail = form.querySelector('input[name="email"]');
    var fWeb = form.querySelector('input[name="website"]');
    var fDoi = form.querySelector('input[name="warteliste_doi"]');
    var fWerb = form.querySelector('input[name="werbung_einwilligung"]');

    // Sicherstellen, dass keine Einwilligungs-Checkbox jemals vorangekreuzt ist
    if (fDoi) fDoi.checked = false;
    if (fWerb) fWerb.checked = false;

    function setErr(el, msg) {
      if (!el) return;
      var errEl = form.querySelector('[data-err-for="' + el.name + '"]');
      if (errEl) errEl.textContent = msg || '';
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }

    function normalizeUrl(raw) {
      var v = String(raw || '').trim();
      if (!v) return '';
      if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
      try {
        var u = new URL(v);
        if (!u.hostname || u.hostname.indexOf('.') === -1) return null;
        return u.href;
      } catch (e) {
        return null;
      }
    }

    function validateField(el) {
      if (!el) return true;
      var v = String(el.value || '').trim();
      if (el.name === 'name') {
        if (v.length < 2) {
          setErr(el, 'Bitte gib deinen Namen an (mindestens 2 Zeichen).');
          return false;
        }
        setErr(el, '');
        return true;
      }
      if (el.name === 'firma') {
        if (v.length < 2) {
          setErr(el, 'Bitte gib den Namen deiner Firma oder deines Betriebs an.');
          return false;
        }
        setErr(el, '');
        return true;
      }
      if (el.name === 'email') {
        var okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
        if (!okEmail) {
          setErr(el, 'Bitte gib eine gültige geschäftliche E-Mail-Adresse an.');
          return false;
        }
        setErr(el, '');
        return true;
      }
      if (el.name === 'website') {
        if (!v) {
          setErr(el, '');
          return true;
        }
        var norm = normalizeUrl(v);
        if (!norm) {
          setErr(el, 'Bitte prüfe die Website-Adresse (z. B. https://mein-betrieb.de) oder lass das Feld leer.');
          return false;
        }
        setErr(el, '');
        return true;
      }
      if (el.name === 'warteliste_doi') {
        if (!el.checked) {
          setErr(el, 'Bitte bestätige die E-Mail-Benachrichtigung per Double-Opt-In, damit wir dich am 12.01.2027 informieren dürfen.');
          return false;
        }
        setErr(el, '');
        return true;
      }
      return true;
    }

    [fName, fFirma, fEmail, fWeb].forEach(function (el) {
      if (!el) return;
      el.addEventListener('blur', function () { validateField(el); });
      el.addEventListener('input', function () {
        if (el.getAttribute('aria-invalid') === 'true') validateField(el);
      });
    });
    if (fDoi) {
      fDoi.addEventListener('change', function () { validateField(fDoi); });
    }

    form.addEventListener('submit', function (ev) {
      var checks = [fName, fFirma, fEmail, fWeb, fDoi];
      var firstBad = null;
      checks.forEach(function (el) {
        if (!validateField(el) && !firstBad) firstBad = el;
      });

      if (firstBad) {
        ev.preventDefault();
        if (status) {
          status.className = 'wl-status is-error';
          status.textContent = 'Bitte prüfe die markierten Felder.';
          status.hidden = false;
        }
        firstBad.focus();
        return;
      }

      if (fWeb && fWeb.value.trim()) {
        var norm = normalizeUrl(fWeb.value.trim());
        if (norm) fWeb.value = norm;
      }

      var isLive = /(^|\.)projektex\.de$/i.test(location.hostname) && form.getAttribute('data-live-endpoint') === 'active';
      if (!isLive) {
        ev.preventDefault();
        var werbText = fWerb && fWerb.checked
          ? 'Optionale Werbe-Einwilligung (§ 7 UWG): angekreuzt (getrennte Double-Opt-In-Bestätigung).'
          : 'Optionale Werbe-Einwilligung (§ 7 UWG): nicht angekreuzt — Warteliste funktioniert ohne Werbung.';
        if (status) {
          status.className = 'wl-status is-ok';
          status.innerHTML =
            '<strong>Vorschau-Modus · Angaben vollständig geprüft.</strong><br>' +
            'Es wurden noch keine Daten versendet. Nach Livegang versendet das Programm hier automatisch die Double-Opt-In-Bestätigungsmail an <code>' +
            escapeHtml(fEmail.value.trim()) + '</code>.<br><small>' + werbText + '</small>';
          status.hidden = false;
        }
      }
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // V2.0 Alt-vs.-Neu-Umschalter (Zeitreise)
  function initCompare() {
    document.querySelectorAll('[data-era-switch]').forEach(function (wrap) {
      var btns = wrap.querySelectorAll('[data-era-btn]');
      var panes = wrap.querySelectorAll('[data-era-pane]');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute('data-era-btn');
          btns.forEach(function (b) {
            var active = b.getAttribute('data-era-btn') === target;
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
            b.classList.toggle('is-active', active);
          });
          panes.forEach(function (p) {
            var show = p.getAttribute('data-era-pane') === target;
            p.hidden = !show;
          });
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-wl-form]').forEach(initForm);
    initCompare();
  });
})();
