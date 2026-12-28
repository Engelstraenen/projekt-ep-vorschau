// Zentrale Vollbild-Ansicht für Website-Demos mit Technik-/Minimal-Schalter (WS-36).
// Neues Paar ergänzen: eine Zeile in DEMOS (Schlüssel = ?p=..., name, technik, minimal).
(() => {
  const DEMOS = {
    'lademeter-schwarm': { name: 'Lademeter · Schwarm', technik: 'https://engelstraenen.github.io/lademeter-schwarm-site/', minimal: 'https://engelstraenen.github.io/lademeter-schwarm-site/minimal/' },
    'lademeter-weltrad': { name: 'Lademeter · Weltrad', technik: 'https://engelstraenen.github.io/lademeter-weltrad-site/', minimal: 'https://engelstraenen.github.io/lademeter-weltrad-site/minimal/' },
    'lademeter-kiste':   { name: 'Lademeter · Eine Kiste', technik: 'https://engelstraenen.github.io/lademeter-kiste-site/', minimal: 'https://engelstraenen.github.io/lademeter-kiste-site/minimal/' },
    'angerhaus':         { name: 'ANGERHAUS Immobilien', technik: 'https://engelstraenen.github.io/angerhaus-site/', minimal: 'https://engelstraenen.github.io/angerhaus-site/minimal/' },
    'holmberg':          { name: 'HOLMBERG Saunamanufaktur', technik: 'https://engelstraenen.github.io/holmberg-site/' },
  };
  const LABEL = { technik: 'Technik', minimal: 'Minimal' };

  const $ = (id) => document.getElementById(id);
  const stage = $('dv-stage'), seg = $('dv-seg'), nameEl = $('dv-name'), direct = $('dv-direct');
  const back = $('dv-back'), load = $('dv-load'), status = $('dv-status'), missing = $('dv-missing');
  const buttons = Array.from(seg.querySelectorAll('button[data-v]'));

  // Rücksprung: Übersicht liegt neben demo/ (funktioniert auf projektex.de und in der GitHub-Pages-Vorschau)
  const inPreview = /\/ws36-demo-switch\//.test(location.pathname);
  const fallback = new URL(inPreview ? '../' : '../leistungen/websites', location.href).href;
  back.href = fallback;
  missing.querySelector('.dv-missing-a').href = fallback;
  back.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let sameOrigin = false;
    try { sameOrigin = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (_) {}
    if (sameOrigin && history.length > 1) { e.preventDefault(); history.back(); }
  });

  const params = new URLSearchParams(location.search);
  const id = params.get('p') || '';
  const demo = Object.prototype.hasOwnProperty.call(DEMOS, id) ? DEMOS[id] : null;

  if (!demo) {
    seg.hidden = true; direct.hidden = true;
    missing.hidden = false;
    document.title = 'Demo nicht gefunden | PROJEKT EX';
    return;
  }

  nameEl.textContent = demo.name;
  document.title = demo.name + ' | PROJEKT EX';
  // Einzelansicht: Einträge ohne Minimal-Fassung zeigen keinen Technik-/Minimal-Schalter
  const single = !demo.minimal;
  if (single) { seg.hidden = true; seg.style.display = 'none'; } // .dv-seg setzt display:inline-flex und würde [hidden] überstimmen
  let current = !single && params.get('v') === 'minimal' ? 'minimal' : 'technik';
  const frames = {};

  function syncUrl() {
    const u = new URL(location.href);
    u.searchParams.set('p', id);
    if (current === 'minimal') u.searchParams.set('v', 'minimal'); else u.searchParams.delete('v');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  }

  function frame(v) {
    if (frames[v]) return frames[v];
    const f = document.createElement('iframe');
    f.className = 'dv-frame';
    f.title = single ? demo.name : demo.name + ' – ' + LABEL[v] + '-Fassung';
    f.setAttribute('allowfullscreen', '');
    f.dataset.v = v;
    f.dataset.loaded = '0';
    f.addEventListener('load', () => {
      f.dataset.loaded = '1';
      if (v === current) show(v);
    });
    f.src = demo[v];
    stage.appendChild(f);
    frames[v] = f;
    return f;
  }

  function show(v) {
    Object.keys(frames).forEach((k) => {
      const on = k === v;
      frames[k].classList.toggle('is-on', on);
      frames[k].setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    load.classList.remove('is-on');
    status.textContent = single ? demo.name + ' geladen' : demo.name + ', ' + LABEL[v] + '-Fassung geladen';
  }

  function setVersion(v, focus) {
    current = v;
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'));
    direct.href = demo[v];
    direct.setAttribute('aria-label', 'Direkt öffnen: ' + demo.name + (single ? '' : ', ' + LABEL[v] + '-Fassung') + ' (neuer Tab)');
    syncUrl();
    const f = frame(v);
    // Andere Fassung bleibt geladen im Hintergrund, damit das Umschalten ohne Neuladen und Flackern klappt
    Object.keys(frames).forEach((k) => { if (k !== v) frames[k].classList.remove('is-on'); });
    if (f.dataset.loaded === '1') show(v);
    else { load.classList.add('is-on'); status.textContent = single ? demo.name + ' wird geladen' : LABEL[v] + '-Fassung wird geladen'; }
    if (focus) buttons.find((b) => b.dataset.v === v).focus();
  }

  buttons.forEach((b, i) => {
    b.addEventListener('click', () => { if (b.dataset.v !== current) setVersion(b.dataset.v, false); });
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const next = buttons[(i + 1) % buttons.length];
      setVersion(next.dataset.v, true);
    });
  });

  setVersion(current, false);
  // Die jeweils andere Fassung im Hintergrund vorladen
  if (!single) window.addEventListener('load', () => { setTimeout(() => frame(current === 'technik' ? 'minimal' : 'technik'), 800); });
})();
