/* NUR VORSCHAU (GitHub Pages, kein PHP): Demo-Modus für den Website-Check.
   1) Versucht, die Adresse im Browser abzurufen. Das klappt nur, wenn die fremde Seite es per CORS erlaubt (z. B. Seiten auf github.io).
      Gemessen werden dann nur die Punkte, die der Browser sehen kann; der Rest wird als "nicht messbar" markiert und zählt nicht mit.
   2) Sonst erscheint ein klar gekennzeichnetes Beispielergebnis mit erfundenen Werten.
   Auf projektex.de wird diese Datei nicht geladen, dort prüft check-api.php auf dem Server. */
(function () {
  'use strict';
  var BEISPIEL = /*BEISPIEL*/null;
  var T = /*VARIANTEN*/null;
  function norm(u) {
    u = (u || '').trim();
    if (!/^[a-z][a-z0-9+.\-]*:\/\//i.test(u)) u = 'https://' + u;
    var x; try { x = new URL(u); } catch (e) { return null; }
    if ((x.protocol !== 'http:' && x.protocol !== 'https:') || !/^[a-z0-9.\-]+\.[a-z]{2,}$/i.test(x.hostname)) return null;
    return x.href;
  }
  function bsp(grund) { var r = JSON.parse(JSON.stringify(BEISPIEL)); r.beispiel_grund = grund; return r; }
  function mk(id, st, ist, ps) {
    var g = T.gut[id], ok = st !== 'rot', m = g.max;
    return { id: id, gruppe: g.gruppe, titel: g.titel, soll: g.soll, max: m, punkte: st === 'gruen' ? m : (st === 'gelb' ? m / 2 : 0), status: st, ist: ist, bedeutung: ok ? g.bedeutung : T.schlecht[id].bedeutung };
  }
  function nicht(id, was) { var g = T.gut[id]; return { id: id, gruppe: g.gruppe, titel: g.titel, soll: g.soll, max: 0, punkte: 0, status: 'info', ist: 'In der Vorschau nicht messbar (' + was + '). Auf projektex.de misst das Programm auf dem Server.', bedeutung: 'Dieser Punkt zählt in der Vorschau nicht in die Punktzahl.' }; }
  function auswerten(url, html, ms) {
    var d = new DOMParser().parseFromString(html, 'text/html');
    var q = function (s) { return d.querySelectorAll(s); };
    var meta = function (a, n) { var e = d.querySelector('meta[' + a + '="' + n + '" i]'); return e ? (e.getAttribute('content') || '').trim() : ''; };
    var P = [];
    var https = /^https:/i.test(url);
    P.push(mk('https', https ? 'gruen' : 'rot', https ? 'Die Seite läuft über HTTPS.' : 'Die Seite ist nur ohne Verschlüsselung erreichbar.'));
    P.push(nicht('weiterleitung', 'braucht den Server'));
    P.push(mk('ladezeit', ms < 1000 ? 'gruen' : (ms < 2500 ? 'gelb' : 'rot'), 'Die Seite kam nach ' + (ms / 1000).toFixed(1).replace('.', ',') + ' s im Browser an (Browser-Messung, nicht vom Server).'));
    var kb = Math.round(html.length / 1024);
    P.push(mk('groesse', html.length < 500000 ? 'gruen' : (html.length < 1500000 ? 'gelb' : 'rot'), 'Der Seitentext ist etwa ' + kb + ' KB groß.'));
    P.push(nicht('kompression', 'Browser sehen die Header fremder Seiten nicht'));
    P.push(nicht('caching', 'Browser sehen die Header fremder Seiten nicht'));
    var vp = meta('name', 'viewport');
    P.push(mk('viewport', /width=device-width/i.test(vp) ? 'gruen' : (vp ? 'gelb' : 'rot'), vp ? 'Viewport-Angabe: ' + vp.slice(0, 80) : 'Es fehlt die Angabe für Handys (Viewport).'));
    var ti = (d.title || '').trim();
    P.push(mk('titel', ti.length >= 15 && ti.length <= 65 ? 'gruen' : (ti ? 'gelb' : 'rot'), ti ? 'Titel: „' + ti.slice(0, 90) + '“ (' + ti.length + ' Zeichen).' : 'Die Seite hat keinen Titel.'));
    var de = meta('name', 'description');
    P.push(mk('beschreibung', de.length >= 70 && de.length <= 165 ? 'gruen' : (de ? 'gelb' : 'rot'), de ? 'Beschreibung vorhanden (' + de.length + ' Zeichen).' : 'Es gibt keine Meta-Beschreibung.'));
    var h1 = q('h1').length;
    P.push(mk('h1', h1 === 1 ? 'gruen' : (h1 > 1 ? 'gelb' : 'rot'), h1 === 1 ? 'Genau eine Hauptüberschrift.' : (h1 ? 'Es gibt ' + h1 + ' Hauptüberschriften.' : 'Es fehlt eine Hauptüberschrift (H1).')));
    var im = q('img').length, oa = q('img:not([alt])').length;
    P.push(mk('alt', !im || !oa ? 'gruen' : (oa / im <= 0.25 ? 'gelb' : 'rot'), !im ? 'Im Seitentext wurden keine Bilder gefunden.' : (oa ? oa + ' von ' + im + ' Bildern haben keinen alt-Text.' : 'Alle ' + im + ' Bilder haben einen alt-Text.')));
    var imp = false, dat = false, tel = false, mail = false;
    Array.prototype.forEach.call(q('a[href]'), function (a) {
      var hay = ((a.getAttribute('href') || '') + ' ' + a.textContent + ' ' + (a.title || '')).toLowerCase(), hr = (a.getAttribute('href') || '').toLowerCase().trim();
      if (/impressum|imprint|legal[ -]?notice|anbieterkennzeichnung/.test(hay)) imp = true;
      if (/datenschutz|privacy|data-protection|dsgvo/.test(hay)) dat = true;
      if (hr.indexOf('tel:') === 0) tel = true; if (hr.indexOf('mailto:') === 0) mail = true;
    });
    P.push(mk('impressum', imp ? 'gruen' : 'rot', imp ? 'Ein Impressum-Link ist vorhanden.' : 'Es wurde kein Impressum-Link gefunden.'));
    P.push(mk('datenschutz', dat ? 'gruen' : 'rot', dat ? 'Ein Link zur Datenschutzerklärung ist vorhanden.' : 'Es wurde kein Link zur Datenschutzerklärung gefunden.'));
    var form = q('form input, form textarea').length > 0, n = (tel ? 1 : 0) + (mail ? 1 : 0) + (form ? 1 : 0);
    P.push(mk('kontakt', n >= 2 ? 'gruen' : (n === 1 ? 'gelb' : 'rot'), n ? 'Gefunden: ' + [tel ? 'Telefon-Link' : '', mail ? 'E-Mail-Link' : '', form ? 'Formular' : ''].filter(Boolean).join(', ') + '.' : 'Kein Telefon-Link, keine E-Mail-Adresse und kein Formular gefunden.'));
    var og = ['og:title', 'og:description', 'og:image'].filter(function (k) { return meta('property', k); }).length;
    P.push(mk('opengraph', og === 3 ? 'gruen' : (og ? 'gelb' : 'rot'), og === 3 ? 'Titel, Beschreibung und Bild für die Vorschau sind gesetzt.' : (og ? 'Die Vorschau ist unvollständig (' + og + ' von 3 Angaben).' : 'Es gibt keine Angaben für die Link-Vorschau.')));
    var ld = Array.prototype.map.call(q('script[type="application/ld+json"]'), function (s) { return s.textContent; }).join(' ');
    var lok = /"@type"\s*:\s*\[?\s*"(LocalBusiness|Store|Restaurant|AutoRepair|Dentist|HairSalon|LegalService|Plumber|Electrician|ProfessionalService|HomeAndConstructionBusiness)/.test(ld) || /itemtype="[^"]*LocalBusiness/i.test(html);
    P.push(mk('schema', lok ? 'gruen' : (ld ? 'gelb' : 'rot'), lok ? 'Strukturierte Daten für einen lokalen Betrieb gefunden.' : (ld ? 'Strukturierte Daten gefunden, aber keine für einen lokalen Betrieb.' : 'Es wurden keine strukturierten Daten gefunden.')));
    var s = 0, m = 0; P.forEach(function (p) { s += p.punkte; m += p.max; });
    var score = m ? Math.round(s / m * 100) : 0;
    var hb = P.filter(function (p) { return p.status === 'rot' || p.status === 'gelb'; }).sort(function (a, b) { return (b.max - b.punkte) - (a.max - a.punkte); }).slice(0, 3).map(function (p) { return p.id; });
    return { ok: true, url: url, score: score, urteil: score >= 85 ? 'Sehr gut' : (score >= 70 ? 'Gut' : (score >= 50 ? 'Ausbaufähig' : 'Dringend nachbessern')), hebel: hb, punkte: P, hinweise: ['Vorschau-Messung im Browser: Weiterleitung, Komprimierung und Zwischenspeicher fehlen, weil der Browser diese Angaben fremder Seiten nicht sieht. Die echte Prüfung auf projektex.de misst alle 16 Punkte auf dem Server.'] };
  }
  window.CheckToolDemo = {
    pruefen: function (eingabe) {
      var url = norm(eingabe);
      if (!url) return Promise.resolve({ ok: false, meldung: 'Diese Adresse konnten wir nicht lesen. Bitte geben Sie sie so ein, wie sie im Browser steht, zum Beispiel www.ihr-betrieb.de.' });
      var ac = new AbortController(), t0 = performance.now(), timer = setTimeout(function () { ac.abort(); }, 7000);
      return fetch(url, { mode: 'cors', credentials: 'omit', signal: ac.signal, cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('status'); return r.text().then(function (txt) { return { r: r, txt: txt }; }); })
        .then(function (x) { clearTimeout(timer); if (x.txt.length > 2 * 1024 * 1024) x.txt = x.txt.slice(0, 2 * 1024 * 1024); return auswerten(x.r.url || url, x.txt, performance.now() - t0); })
        .catch(function () { clearTimeout(timer); return bsp('Diese Seite erlaubt keinen Abruf aus dem Browser (CORS). Ohne Server kann die Vorschau sie nicht prüfen und zeigt deshalb ein Beispiel mit erfundenen Werten. Auf projektex.de ruft das Programm auf dem Server jede öffentliche Seite ab.'); });
    }
  };
})();
