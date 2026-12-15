/* PROJEKT EX – Website-Check (/check/): Formular, Anfrage an /check-api.php, Darstellung des Ergebnisses.
   Keine Cookies, kein Browser-Speicher, keine Fremdanbieter. Alle Texte aus der Antwort werden per textContent eingesetzt (nie als HTML). */
(function () {
  'use strict';
  var root = document.getElementById('ct');
  if (!root) return;
  var V = root.getAttribute('data-variante') || 'v1';
  var API = root.getAttribute('data-api') || '/check-api.php';
  var DEMO = root.getAttribute('data-demo') === '1';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var form = document.getElementById('ct-form');
  var input = document.getElementById('ct-url');
  var btn = document.getElementById('ct-los');
  var status = document.getElementById('ct-status');
  var out = document.getElementById('ct-ergebnis');
  var busy = false;

  var LABEL = { gruen: 'Gut', gelb: 'Verbesserbar', rot: 'Schwach', info: 'Hinweis' };
  var GRUPPEN = ['Sicherheit', 'Geschwindigkeit', 'Handy', 'Gefunden werden', 'Vertrauen', 'Auftritt'];
  var STEPS = [['https', 'Verschlüsselte Verbindung'], ['weiterleitung', 'Weiterleitung auf https'], ['ladezeit', 'Antwortzeit'], ['groesse', 'Größe der Seite'], ['kompression', 'Komprimierung'], ['caching', 'Zwischenspeicher'],
    ['viewport', 'Darstellung auf dem Handy'], ['titel', 'Seitentitel'], ['beschreibung', 'Beschreibung für Google'], ['h1', 'Hauptüberschrift'], ['alt', 'Bilder mit Alternativtext'],
    ['impressum', 'Impressum'], ['datenschutz', 'Datenschutzerklärung'], ['kontakt', 'Kontaktmöglichkeit'], ['opengraph', 'Vorschau beim Teilen'], ['schema', 'Strukturierte Daten']];

  /* ---------- Herkunft (ref, utm_*) aus der Adresse übernehmen und an Links weitergeben ---------- */
  var TRACK = ['ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var track = {};
  try {
    var q = new URLSearchParams(location.search);
    TRACK.forEach(function (k) { var v = q.get(k); if (v && /^[A-Za-z0-9._~+\-]{1,80}$/.test(v)) track[k] = v; });
  } catch (e) { /* ältere Browser: keine Herkunft */ }
  function mitHerkunft(href) {
    var teile = Object.keys(track).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(track[k]); });
    if (!teile.length) return href;
    var hash = '', i = href.indexOf('#');
    if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
    return href + (href.indexOf('?') >= 0 ? '&' : '?') + teile.join('&') + hash;
  }
  function linksAktualisieren(scope) {
    Array.prototype.forEach.call((scope || document).querySelectorAll('a[data-herkunft]'), function (a) {
      if (!a.getAttribute('data-orig')) a.setAttribute('data-orig', a.getAttribute('href'));
      a.setAttribute('href', mitHerkunft(a.getAttribute('data-orig')));
    });
  }
  /* Eröffnungspreise nur bis 31.12.2026 anzeigen */
  var abgelaufen = new Date() >= new Date('2027-01-01T00:00:00+01:00');
  Array.prototype.forEach.call(document.querySelectorAll('[data-gueltig-bis]'), function (n) { n.hidden = abgelaufen; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-nach-ablauf]'), function (n) { n.hidden = !abgelaufen; });
  linksAktualisieren();

  /* ---------- kleine Helfer ---------- */
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function leeren(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function meldung(text) { status.textContent = text || ''; }
  function punkt(res, id) { for (var i = 0; i < res.punkte.length; i++) if (res.punkte[i].id === id) return res.punkte[i]; return null; }
  function ampel(st) { var s = h('span', 'ct-ampel ct-' + st); s.appendChild(h('i')); s.appendChild(h('b', null, LABEL[st] || 'Hinweis')); return s; }
  function zaehlen(res) { var n = { gruen: 0, gelb: 0, rot: 0, info: 0 }; res.punkte.forEach(function (p) { n[p.status] = (n[p.status] || 0) + 1; }); return n; }
  function satz(score) {
    if (score >= 85) return 'Ihre Seite ist technisch gut aufgestellt. Es gibt nur wenige Stellschrauben.';
    if (score >= 70) return 'Die Grundlage stimmt, aber ein paar Lücken können Sie Anfragen kosten.';
    if (score >= 50) return 'Ihre Seite hat spürbare Lücken. Einige davon kosten täglich Besucher und Anfragen.';
    return 'Ihre Seite hat grundlegende Probleme. Hier gehen vermutlich regelmäßig Anfragen verloren.';
  }
  function farbe(score) { return score >= 85 ? 'gruen' : (score >= 50 ? 'gelb' : 'rot'); }
  function zaehlerAnimation(el, ziel) {
    if (reduce || ziel === 0) { el.textContent = String(ziel); return; }
    var t0 = null, dauer = 800;
    function schritt(t) { if (t0 === null) t0 = t; var p = Math.min(1, (t - t0) / dauer); el.textContent = String(Math.round(ziel * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(schritt); }
    requestAnimationFrame(schritt);
  }

  /* ---------- Bausteine ---------- */
  function ring(score) {
    var NS = 'http://www.w3.org/2000/svg', R = 52, U = 2 * Math.PI * R;
    var wrap = h('div', 'ct-ring ct-' + farbe(score));
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    var bg = document.createElementNS(NS, 'circle'), fg = document.createElementNS(NS, 'circle');
    [bg, fg].forEach(function (c) { c.setAttribute('cx', '60'); c.setAttribute('cy', '60'); c.setAttribute('r', String(R)); c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', '10'); });
    bg.setAttribute('class', 'ct-ring-bg'); fg.setAttribute('class', 'ct-ring-fg'); fg.setAttribute('stroke-linecap', 'round');
    fg.setAttribute('stroke-dasharray', U.toFixed(1)); fg.setAttribute('stroke-dashoffset', U.toFixed(1));
    fg.setAttribute('transform', 'rotate(-90 60 60)');
    svg.appendChild(bg); svg.appendChild(fg); wrap.appendChild(svg);
    var z = h('div', 'ct-ring-zahl'); var n = h('b', null, reduce ? String(score) : '0'); z.appendChild(n); z.appendChild(h('span', null, 'von 100')); wrap.appendChild(z);
    requestAnimationFrame(function () { requestAnimationFrame(function () { fg.setAttribute('stroke-dashoffset', (U * (1 - score / 100)).toFixed(1)); }); });
    zaehlerAnimation(n, score);
    return wrap;
  }
  function hebel(res) {
    var box = h('aside', 'ct-hebel'); box.setAttribute('aria-labelledby', 'ct-hebel-h');
    var kopf = h('h3', null, res.hebel.length ? 'Die größten Hebel für mehr Anfragen' : 'Nichts Dringendes gefunden'); kopf.id = 'ct-hebel-h'; box.appendChild(kopf);
    if (!res.hebel.length) { box.appendChild(h('p', null, 'Alle geprüften Punkte sind in Ordnung. Wenn Sie mehr Anfragen wollen, liegt der Hebel eher bei Inhalt, Fotos und Auffindbarkeit als bei der Technik.')); return box; }
    var ol = h('ol');
    res.hebel.forEach(function (id) { var p = punkt(res, id); if (!p) return; var li = h('li'); li.appendChild(h('b', null, p.titel)); li.appendChild(h('span', null, p.bedeutung)); ol.appendChild(li); });
    box.appendChild(ol); return box;
  }
  function zeile(p) {
    var li = h('li', 'ct-zeile ct-z-' + p.status);
    var kopf = h('div', 'ct-zeile-kopf'); kopf.appendChild(h('h4', null, p.titel)); kopf.appendChild(ampel(p.status)); li.appendChild(kopf);
    li.appendChild(h('p', 'ct-ist', p.ist));
    var b = h('p', 'ct-bed'); b.appendChild(h('b', null, 'Was das für Ihren Betrieb heißt: ')); b.appendChild(document.createTextNode(p.bedeutung)); li.appendChild(b);
    return li;
  }
  function gruppenListe(res) {
    var wrap = h('div', 'ct-gruppen');
    GRUPPEN.forEach(function (g) {
      var ps = res.punkte.filter(function (p) { return p.gruppe === g; });
      if (!ps.length) return;
      var s = h('section', 'ct-gruppe'); s.appendChild(h('h3', null, g));
      var ul = h('ul', 'ct-liste'); ul.setAttribute('role', 'list'); ps.forEach(function (p) { ul.appendChild(zeile(p)); }); s.appendChild(ul); wrap.appendChild(s);
    });
    return wrap;
  }
  function vergleich(res) {
    var wrap = h('div', 'ct-vergleich');
    var kopf = h('div', 'ct-v-kopf'); kopf.setAttribute('aria-hidden', 'true');
    ['Prüfpunkt', 'Ihre Seite', 'Gute Praxis', 'Bewertung'].forEach(function (t) { kopf.appendChild(h('span', null, t)); }); wrap.appendChild(kopf);
    GRUPPEN.forEach(function (g) {
      var ps = res.punkte.filter(function (p) { return p.gruppe === g; });
      if (!ps.length) return;
      var s = h('section', 'ct-gruppe'); s.appendChild(h('h3', null, g));
      var ul = h('ul', 'ct-liste'); ul.setAttribute('role', 'list');
      ps.forEach(function (p) {
        var li = h('li', 'ct-vz ct-z-' + p.status);
        li.appendChild(h('h4', 'ct-vz-t', p.titel));
        var a = h('div', 'ct-vz-ist'); a.appendChild(h('small', null, 'Ihre Seite')); a.appendChild(h('p', null, p.ist)); li.appendChild(a);
        var b = h('div', 'ct-vz-soll'); b.appendChild(h('small', null, 'Gute Praxis')); b.appendChild(h('p', null, p.soll)); li.appendChild(b);
        var c = h('div', 'ct-vz-amp'); c.appendChild(ampel(p.status)); li.appendChild(c);
        var d = h('p', 'ct-bed ct-vz-bed'); d.appendChild(h('b', null, 'Was das für Ihren Betrieb heißt: ')); d.appendChild(document.createTextNode(p.bedeutung)); li.appendChild(d);
        ul.appendChild(li);
      });
      s.appendChild(ul); wrap.appendChild(s);
    });
    return wrap;
  }
  function cta(res) {
    var box = h('div', 'ct-cta');
    box.appendChild(h('p', 'ct-cta-t', 'Sollen wir die Punkte für Sie beheben?'));
    var zeileEl = h('div', 'ct-cta-zeile');
    var a = h('a', 'ct-cta-btn', 'Angebot anfragen'); a.href = '/kontakt'; a.setAttribute('data-herkunft', ''); zeileEl.appendChild(a);
    var mailBody = 'Guten Tag,\n\nich habe den Website-Check für ' + res.url + ' gemacht (Ergebnis: ' + res.score + ' von 100) und bitte um ein Angebot.\n';
    var hk = Object.keys(track).map(function (k) { return k + '=' + track[k]; }).join(', ');
    if (hk) mailBody += '\n(Herkunft: ' + hk + ')\n';
    var m = h('a', 'ct-cta-mail', 'info@projektex.de'); m.href = 'mailto:info@projektex.de?subject=' + encodeURIComponent('Angebot anfragen') + '&body=' + encodeURIComponent(mailBody);
    var klein = h('p', 'ct-cta-klein'); klein.appendChild(document.createTextNode('Wir antworten schriftlich. Kein Anruf, kein Termin. Oder direkt per Mail: ')); klein.appendChild(m);
    zeileEl.appendChild(klein); box.appendChild(zeileEl);
    var pr = h('p', 'ct-preis'); pr.setAttribute('data-gueltig-bis', '2026-12-31'); pr.hidden = abgelaufen;
    pr.appendChild(document.createTextNode('Eröffnungsangebot bis 31.12.2026: Website pauschal 500 € netto, App 700 € netto. '));
    var pl = h('a', null, 'Zur Preisseite'); pl.href = '/preise'; pr.appendChild(pl); box.appendChild(pr);
    linksAktualisieren(box);
    return box;
  }
  function neuePruefung() {
    var b = h('button', 'ct-neu', 'Andere Adresse prüfen'); b.type = 'button';
    b.addEventListener('click', function () { leeren(out); out.hidden = true; input.value = ''; meldung(''); input.focus(); input.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); });
    return b;
  }
  function psiSlot() { var s = h('div', 'ct-psi'); s.setAttribute('aria-live', 'polite'); return s; }
  function psiFuellen(slot, r) {
    leeren(slot);
    if (!r || !r.ok) { slot.className = 'ct-psi ct-psi-leer'; slot.appendChild(h('p', null, 'Die Zusatzmessung von Google PageSpeed war gerade nicht verfügbar. Das Ergebnis oben gilt trotzdem.')); return; }
    slot.className = 'ct-psi ct-psi-ok ct-' + r.status;
    var z = h('div', 'ct-psi-zahl'); z.appendChild(h('b', null, String(r.score))); z.appendChild(h('span', null, 'von 100')); slot.appendChild(z);
    var t = h('div', 'ct-psi-text'); t.appendChild(h('h3', null, 'Google PageSpeed, Handy'));
    var teile = []; if (r.lcp) teile.push('Hauptinhalt sichtbar nach ' + r.lcp); if (r.tbt) teile.push('Wartezeit bis zur Bedienung ' + r.tbt); if (r.cls) teile.push('Verschiebung beim Laden ' + r.cls);
    t.appendChild(h('p', null, teile.length ? teile.join(' · ') : 'Messung von Google.'));
    t.appendChild(h('p', 'ct-psi-n', 'Zusatzmessung von Google, nicht in der Punktzahl oben enthalten. Sie misst die ganze Seite mit Bildern auf einem simulierten Handy.')); slot.appendChild(t);
  }

  /* ---------- Darstellung je Version ---------- */
  function kopfBlock(res, mitRing) {
    var k = h('div', 'ct-kopf');
    if (mitRing) k.appendChild(ring(res.score));
    var t = h('div', 'ct-kopf-t');
    var h2 = h('h2', 'ct-ergebnis-h', 'Ergebnis: ' + res.urteil); h2.id = 'ct-ergebnis-h'; h2.tabIndex = -1; t.appendChild(h2);
    t.appendChild(h('p', 'ct-adresse', res.url + (res.beispiel ? '' : '')));
    t.appendChild(h('p', 'ct-satz', satz(res.score)));
    var n = zaehlen(res); var z = h('p', 'ct-zahlen');
    z.appendChild(h('span', 'ct-g', n.gruen + ' gut')); z.appendChild(h('span', 'ct-y', n.gelb + ' verbesserbar')); z.appendChild(h('span', 'ct-r', n.rot + ' schwach')); t.appendChild(z);
    k.appendChild(t); return k;
  }
  function beispielHinweis(res) {
    if (!res.beispiel) return null;
    var d = h('p', 'ct-beispiel'); d.setAttribute('role', 'note');
    d.appendChild(h('b', null, 'Beispielergebnis, nicht Ihre Seite. ')); d.appendChild(document.createTextNode(res.beispiel_grund || 'In dieser Vorschau läuft keine Prüfung auf dem Server. Auf projektex.de prüft ein Programm die eingegebene Adresse wirklich.'));
    return d;
  }
  function zeigen(res) {
    leeren(out); out.hidden = false; out.className = 'ct-ergebnis ct-ergebnis-' + V;
    var bh = beispielHinweis(res); if (bh) out.appendChild(bh);
    if (V === 'v3') {
      var k = h('div', 'ct-kopf ct-kopf-v3');
      var t = h('div', 'ct-kopf-t');
      var h2 = h('h2', 'ct-ergebnis-h', 'Ihre Seite im Vergleich mit guter Praxis'); h2.id = 'ct-ergebnis-h'; h2.tabIndex = -1; t.appendChild(h2);
      t.appendChild(h('p', 'ct-adresse', res.url)); t.appendChild(h('p', 'ct-satz', satz(res.score)));
      k.appendChild(t);
      var bal = h('div', 'ct-balken'); bal.setAttribute('role', 'img'); bal.setAttribute('aria-label', 'Ihre Seite ' + res.score + ' von 100 Punkten, gute Praxis ab 85 Punkten');
      [['Ihre Seite', res.score, 'ct-b-ist ct-' + farbe(res.score)], ['Gute Praxis', 85, 'ct-b-soll']].forEach(function (b) {
        var r = h('div', 'ct-b-zeile'); r.appendChild(h('span', 'ct-b-name', b[0]));
        var sp = h('span', 'ct-b-spur'); var f = h('i', b[2]); f.style.setProperty('--w', b[1] + '%'); sp.appendChild(f); r.appendChild(sp);
        r.appendChild(h('b', 'ct-b-wert', b[1] === 85 ? '85+' : String(b[1]))); bal.appendChild(r);
      });
      k.appendChild(bal); out.appendChild(k);
      out.appendChild(hebel(res)); out.appendChild(vergleich(res));
    } else {
      out.appendChild(kopfBlock(res, V === 'v1' || V === 'v2'));
      out.appendChild(hebel(res)); out.appendChild(gruppenListe(res));
    }
    (res.hinweise || []).forEach(function (t) { var p = h('p', 'ct-hinweis', t); out.appendChild(p); });
    var slot = psiSlot(); out.appendChild(slot);
    out.appendChild(cta(res));
    var ende = h('div', 'ct-ende'); ende.appendChild(neuePruefung()); out.appendChild(ende);
    var kopf = document.getElementById('ct-ergebnis-h');
    if (kopf) { kopf.focus({ preventScroll: true }); }
    out.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    return slot;
  }

  /* V2: Prüfschritte laufen sichtbar durch, bis die Antwort da ist */
  var scan = null;
  function scanStart() {
    leeren(out); out.hidden = false; out.className = 'ct-ergebnis ct-ergebnis-v2 ct-scan';
    var k = h('div', 'ct-scan-kopf'); var t = h('h2', 'ct-ergebnis-h', 'Wir prüfen Ihre Seite …'); t.id = 'ct-ergebnis-h'; t.tabIndex = -1; k.appendChild(t);
    var bar = h('div', 'ct-scan-bar'); bar.appendChild(h('i')); k.appendChild(bar); out.appendChild(k);
    var ul = h('ul', 'ct-scan-liste'); ul.setAttribute('role', 'list'); var rows = [];
    STEPS.forEach(function (s) { var li = h('li', 'ct-scan-z'); li.appendChild(h('span', 'ct-scan-t', s[1])); var st = h('span', 'ct-scan-s', 'wartet'); li.appendChild(st); ul.appendChild(li); rows.push(li); });
    out.appendChild(ul);
    var i = 0; var timer = null;
    function tick() { if (i > 0 && rows[i - 1]) rows[i - 1].className = 'ct-scan-z ct-lief'; if (i < rows.length) { rows[i].className = 'ct-scan-z ct-laeuft'; rows[i].lastChild.textContent = 'läuft'; i++; } else { i = 0; rows.forEach(function (r) { r.className = 'ct-scan-z'; r.lastChild.textContent = 'wartet'; }); } }
    if (!reduce) { tick(); timer = setInterval(tick, 380); } else { rows.forEach(function (r) { r.lastChild.textContent = 'läuft'; }); }
    out.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    scan = { rows: rows, timer: timer };
  }
  function scanEnde() { if (scan && scan.timer) clearInterval(scan.timer); scan = null; }
  function scanAbschluss(res, fertig) {
    var rows = scan.rows; if (scan.timer) clearInterval(scan.timer);
    var pro = reduce ? 0 : 60;
    rows.forEach(function (li, i) {
      setTimeout(function () {
        var p = punkt(res, STEPS[i][0]);
        li.className = 'ct-scan-z ct-fertig ct-z-' + (p ? p.status : 'info');
        leeren(li); li.appendChild(h('span', 'ct-scan-t', STEPS[i][1])); if (p) li.appendChild(ampel(p.status));
      }, i * pro);
    });
    setTimeout(function () { scan = null; fertig(); }, rows.length * pro + (reduce ? 0 : 280));
  }

  /* ---------- Anfrage ---------- */
  function post(data) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString(), credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { j.http = r.status; return j; }, function () { return { ok: false, meldung: 'Die Antwort war nicht lesbar. Bitte versuchen Sie es noch einmal.' }; }); });
  }
  function laden(an) {
    busy = an; btn.disabled = an; btn.setAttribute('aria-busy', an ? 'true' : 'false'); btn.textContent = an ? 'Prüfung läuft …' : 'Jetzt prüfen';
  }
  function einfach() {
    leeren(out); out.hidden = false; out.className = 'ct-ergebnis ct-laedt';
    var p = h('p', 'ct-laedt-t', 'Wir rufen Ihre Seite ab und prüfen sie. Das dauert meist 3 bis 8 Sekunden.'); p.id = 'ct-ergebnis-h'; p.tabIndex = -1; out.appendChild(p);
    var s = h('div', 'ct-skel'); s.setAttribute('aria-hidden', 'true'); for (var i = 0; i < 4; i++) s.appendChild(h('i')); out.appendChild(s);
    out.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var url = (input.value || '').trim();
    meldung('');
    input.removeAttribute('aria-invalid');
    if (!url) { meldung('Bitte tragen Sie die Adresse Ihrer Website ein, zum Beispiel www.ihr-betrieb.de.'); input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    laden(true);
    if (V === 'v2') scanStart(); else einfach();
    var anfrage = (DEMO && window.CheckToolDemo) ? window.CheckToolDemo.pruefen(url) : post({ url: url });
    anfrage.then(function (res) {
      var weiter = function () {
        laden(false);
        if (!res || !res.ok) {
          leeren(out); out.hidden = true; scanEnde();
          meldung((res && res.meldung) || 'Die Prüfung ist fehlgeschlagen. Bitte versuchen Sie es noch einmal.');
          input.setAttribute('aria-invalid', 'true'); input.focus(); return;
        }
        var slot = zeigen(res);
        if (DEMO) { psiFuellen(slot, null); slot.firstChild.textContent = 'Die Google-PageSpeed-Messung läuft nur auf projektex.de, nicht in dieser Vorschau.'; return; }
        slot.className = 'ct-psi ct-psi-leer'; slot.appendChild(h('p', null, 'Google PageSpeed (Handy) wird zusätzlich gemessen, das kann bis zu 30 Sekunden dauern …'));
        post({ url: res.url, teil: 'psi' }).then(function (r) { psiFuellen(slot, r); }, function () { psiFuellen(slot, null); });
      };
      if (V === 'v2' && scan && res && res.ok) scanAbschluss(res, weiter); else { scanEnde(); weiter(); }
    }, function () {
      laden(false); scanEnde(); leeren(out); out.hidden = true;
      meldung('Die Prüfung ist gerade nicht erreichbar. Bitte versuchen Sie es in ein paar Minuten noch einmal.');
    });
  });
  input.addEventListener('input', function () { if (input.getAttribute('aria-invalid')) { input.removeAttribute('aria-invalid'); meldung(''); } });
})();
