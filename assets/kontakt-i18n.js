/* Kontaktformular der Sprachversionen (/nl/, /fr/, …). Kopie von kontakt.js mit zwei Unterschieden:
   1) Chips senden ihren deutschen Wert aus data-value (die Anfrage kommt also immer deutsch an),
   2) Meldungen kommen übersetzt aus data-i18n am <form>. Die deutsche Seite nutzt weiter kontakt.js.
   Server (kontakt.php) und Feldnamen sind unverändert. Erzeugt von Hand, Quelle: assets/kontakt.js */
(function () {
  'use strict';
  var f = document.getElementById('contact-form'); if (!f) return;
  var ts = document.getElementById('f-ts'); if (ts) ts.value = String(Math.floor(Date.now() / 1000));
  var status = document.getElementById('form-status');
  var T = {}; try { T = JSON.parse(f.getAttribute('data-i18n') || '{}'); } catch (e) {}
  function t(k, de) { return T[k] || de; }
  function lab(b) { return b.getAttribute('data-value') || b.textContent.trim(); }
  var MAILTO = !/(^|\.)projektex\.de$/i.test(location.hostname);
  function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
  if (MAILTO) { var btn = f.querySelector('button[type=submit]'); if (btn) btn.textContent = t('mailto_btn', 'Anfrage per E-Mail senden'); }
  var CHIP = {
    branche: ['Handwerk', 'Gastronomie', 'Einzelhandel/Shop', 'Gesundheit/Praxis', 'Beauty/Friseur', 'Immobilien', 'Beratung/Dienstleistung', 'Steuer/Recht', 'Fitness/Sport', 'Industrie/Produktion', 'Bildung', 'Event', 'Tourismus/Hotel', 'Sonstiges'],
    kanaele: ['keine Website', 'Website vorhanden', 'Instagram', 'Facebook', 'TikTok', 'YouTube', 'LinkedIn', 'Google-Unternehmensprofil', 'kein Social Media'],
    region: ['lokal', 'regional', 'deutschlandweit', 'international', 'B2B', 'B2C', 'beides'],
    ziel: ['mehr Anfragen', 'mehr Reichweite', 'Bekanntheit', 'Mitarbeiter finden', 'Online-Verkauf', 'bei Google gefunden werden', 'Social Media aufbauen', 'Abläufe entlasten', 'Marke schärfen', 'unzulässige Bewertungen prüfen lassen'],
    haken: ['zu wenige Anfragen', 'kaum Reichweite', 'Website veraltet oder fehlt', 'keine Zeit für Social Media', 'Werbung bringt nichts', 'Auftritt uneinheitlich', 'zu viel Handarbeit', 'kein Überblick', 'Online-Shop fehlt oder hakt'],
    leistungen: ['Websites', 'SEO & Sichtbarkeit', 'Systeme & Dashboards', 'Automatisierung & KI-Agenten', 'App Design', 'Werbeclips', 'Ads-Management', 'Newsletter-Marketing', 'Logo Design', 'Print Design', 'Merch-Produktion', 'Räume & Visualisierung', 'Individuelle Aufträge', 'Bewertungs-Löschservice'],
    material: ['Logo', 'eigene Fotos', 'eigene Videos', 'Texte', 'Farben und Schriften', 'Domain', 'nichts davon'],
    zeitpunkt: ['sofort', 'in 1–3 Monaten', 'in diesem Jahr', 'später', 'noch offen'],
    entscheidet: ['ich selbst', 'mit Partner/Team', 'Geschäftsführung', 'noch unklar']
  };
  document.querySelectorAll('[data-chips]').forEach(function (group) {
    var key = group.getAttribute('data-chips');
    var hidden = document.getElementById('f-' + key);
    var exclusive = group.getAttribute('data-exclusive');
    var single = group.getAttribute('data-mode') === 'single';
    function sync() {
      var picked = [];
      group.querySelectorAll('button[aria-pressed="true"]').forEach(function (b) { picked.push(lab(b)); });
      if (hidden) hidden.value = picked.join(', ');
    }
    group.querySelectorAll('button').forEach(function (btn) {
      if ((CHIP[key] || []).indexOf(lab(btn)) < 0) return;
      btn.addEventListener('click', function () {
        var on = btn.getAttribute('aria-pressed') !== 'true';
        var label = lab(btn);
        if (single && on) group.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        if (exclusive && on && label === exclusive) group.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        else if (exclusive && on) group.querySelectorAll('button').forEach(function (b) { if (lab(b) === exclusive) b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        sync();
      });
    });
  });
  var q = new URLSearchParams(location.search);
  var pre = q.get('leistung');
  if (pre) {
    document.querySelectorAll('[data-chips="leistungen"] button').forEach(function (b) {
      if (lab(b) === pre) b.click();
    });
  }
  var prof = q.get('profil'), ta = document.getElementById('f-nachricht');
  if (prof && ta && !ta.value) ta.value = 'Google-Profil: ' + prof.slice(0, 300) + '\n\nDiese Bewertungen möchten wir prüfen lassen (mit Grund):\n';
  if (q.get('ok') === '1') status.textContent = t('ok', 'Danke! Deine Anfrage ist angekommen. Wir melden uns in der Regel innerhalb von zwei Werktagen.');
  if (q.get('err')) status.textContent = t('err', 'Das hat leider nicht geklappt. Bitte prüfe die Angaben oder schreib direkt an kontakt@projektex.de.');
  var BLOCKED = {"de": "Ihre Nachricht wurde aus Sicherheitsgründen nicht über das Formular übertragen und ist nicht bei uns angekommen. Bitte schreiben Sie uns direkt an kontakt@projektex.de.", "en": "For security reasons, your message was not sent through the form and has not reached us. Please write to us directly at kontakt@projektex.de.", "ru": "По соображениям безопасности ваше сообщение не было отправлено через форму и не дошло до нас. Пожалуйста, напишите нам напрямую на kontakt@projektex.de.", "tr": "Güvenlik nedeniyle mesajınız form üzerinden gönderilmedi ve bize ulaşmadı. Lütfen bize doğrudan kontakt@projektex.de adresinden yazın.", "ar": "لأسباب أمنية لم تُرسل رسالتك عبر النموذج ولم تصل إلينا. يُرجى مراسلتنا مباشرة على kontakt@projektex.de.", "fr": "Pour des raisons de sécurité, votre message n’a pas été transmis via le formulaire et ne nous est pas parvenu. Merci de nous écrire directement à kontakt@projektex.de.", "ja": "セキュリティ上の理由により、メッセージはフォームから送信されず、当方には届いていません。お手数ですが、kontakt@projektex.de まで直接ご連絡ください。", "ko": "보안상의 이유로 메시지가 양식을 통해 전송되지 않았으며 저희에게 도착하지 않았습니다. kontakt@projektex.de로 직접 보내 주세요.", "nl": "Om veiligheidsredenen is je bericht niet via het formulier verzonden en niet bij ons aangekomen. Mail ons daarom direct op kontakt@projektex.de.", "uk": "З міркувань безпеки ваше повідомлення не було надіслано через форму й не дійшло до нас. Будь ласка, напишіть нам напряму на kontakt@projektex.de.", "zh": "出于安全原因，您的留言未通过表单发送，我们也没有收到。请直接发送邮件至 kontakt@projektex.de。"};
  if (q.get('err') === 'blocked') status.textContent = t('blocked', BLOCKED[(document.documentElement.lang || 'de').split('-')[0]] || BLOCKED.de);
  var msgs = {
    name: t('name', 'Bitte gib deinen Namen an.'),
    email: t('email', 'Bitte gib eine gültige E-Mail-Adresse an.'),
    nachricht: t('nachricht', 'Bitte schreib uns mindestens ein paar Worte (10 Zeichen).')
  };
  function check(el) {
    var e = document.getElementById('e-' + el.name); if (!e) return true;
    var ok = el.checkValidity();
    e.textContent = ok ? '' : msgs[el.name];
    el.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }
  ['f-name', 'f-email', 'f-nachricht'].forEach(function (id) {
    var el = document.getElementById(id); el.addEventListener('blur', function () { check(el); });
  });
  f.addEventListener('submit', function (ev) {
    var first = null;
    ['f-name', 'f-email', 'f-nachricht'].forEach(function (id) { var el = document.getElementById(id); if (!check(el) && !first) first = el; });
    if (first) { ev.preventDefault(); first.focus(); status.textContent = t('felder', 'Bitte prüfe die markierten Felder.'); return; }
    if (MAILTO) { ev.preventDefault(); sendMail(); }
  });

  /* ÜBERGANG bis zum IONOS-Umzug: Auf GitHub Pages läuft kein PHP. Außerhalb von projektex.de
     öffnet das Formular deshalb das E-Mail-Programm (mailto:) statt kontakt.php aufzurufen.
     Auf projektex.de (IONOS) greift automatisch wieder kontakt.php. Zurücknehmen: siehe docs/IONOS-UMZUG.md */
  function sendMail() {
    if (val('f-website')) return; // Honeypot
    var leistung = val('f-leistungen');
    var subject = 'Anfrage über projektex.de (' + (document.documentElement.lang || 'de') + '): ' + (leistung || 'Allgemein');
    var body = 'Name: ' + val('f-name') + '\nE-Mail: ' + val('f-email') + '\nAnfrage als: ' + val('f-kundentyp') + '\nUnternehmen/Verein: ' + val('f-firma') +
      '\nBranche: ' + val('f-branche') + '\nBranche sonstiges: ' + val('f-sonst-branche') +
      '\nKanäle: ' + val('f-kanaele') + '\nKanäle sonstiges: ' + val('f-sonst-kanaele') +
      '\nZielgruppe und Region: ' + val('f-region') + '\nRegion sonstiges: ' + val('f-sonst-region') +
      '\nWichtigstes Ziel: ' + val('f-ziel') + '\nZiel sonstiges: ' + val('f-sonst-ziel') +
      '\nWo hakt es gerade?: ' + val('f-haken') + '\nHaken sonstiges: ' + val('f-sonst-haken') +
      '\nLeistungen: ' + leistung + '\nLeistungen sonstiges: ' + val('f-sonst-leistungen') +
      '\nWas haben Sie schon?: ' + val('f-material') + '\nMaterial sonstiges: ' + val('f-sonst-material') +
      '\nZeitpunkt: ' + val('f-zeitpunkt') + '\nZeitpunkt sonstiges: ' + val('f-sonst-zeitpunkt') +
      '\nWer entscheidet?: ' + val('f-entscheidet') + '\nEntscheidung sonstiges: ' + val('f-sonst-entscheidet') +
      '\n\nNachricht:\n' + val('f-nachricht') + '\n';
    status.textContent = t('mailto_status', 'Dein E-Mail-Programm öffnet sich mit der vorbereiteten Anfrage. Bitte dort noch auf Senden tippen. Falls nichts passiert, schreib direkt an kontakt@projektex.de.');
    location.href = 'mailto:kontakt@projektex.de?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
})();
