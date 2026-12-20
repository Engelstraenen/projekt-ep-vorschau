(() => {
  'use strict';
  const form = document.getElementById('bw-form');
  if (!form) return;

  const panels = Array.from(form.querySelectorAll('.step-panel'));
  const inds = Array.from(document.querySelectorAll('.step-ind'));
  const errBox = document.getElementById('bw-err');
  const okBox = document.getElementById('bw-ok');
  const okText = document.getElementById('bw-ok-text');
  const submitBtn = document.getElementById('bw-submit');
  const bereichSel = document.getElementById('bw-bereich');
  const gewerkWrap = document.getElementById('bw-gewerk-wrap');
  const refInput = document.getElementById('bw-ref');
  const tsInput = document.getElementById('bw-ts');

  const setTs = () => {
    if (tsInput) tsInput.value = String(Math.floor(Date.now() / 1000));
  };
  setTs();

  // Optional URL parameter prefill: ?ref=PEX-S-0001&bereich=pflege
  const params = new URLSearchParams(window.location.search);
  const preRef = params.get('ref');
  if (preRef && refInput) refInput.value = preRef.trim().slice(0, 40);
  const preBereich = params.get('bereich');
  if (preBereich && bereichSel && Array.from(bereichSel.options).some(o => o.value === preBereich)) {
    bereichSel.value = preBereich;
  }

  const updateGewerk = () => {
    if (gewerkWrap && bereichSel) {
      gewerkWrap.hidden = bereichSel.value !== 'handwerk-technik';
    }
  };
  updateGewerk();
  if (bereichSel) bereichSel.addEventListener('change', updateGewerk);

  const showStep = (n) => {
    panels.forEach(p => { p.hidden = Number(p.dataset.step) !== n; });
    inds.forEach(i => {
      const k = Number(i.dataset.ind);
      i.classList.toggle('active', k === n);
      i.classList.toggle('done', k < n);
    });
    if (errBox) errBox.hidden = true;
  };

  form.querySelectorAll('[data-next]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = Number(btn.dataset.next);
      if (target === 2) {
        const miss = [];
        if ((document.getElementById('bw-name')?.value || '').trim().length < 2) miss.push('Ihr Name');
        if ((document.getElementById('bw-kontakt')?.value || '').trim().length < 5) miss.push('E-Mail oder Telefonnummer');
        if (!(bereichSel?.value || '')) miss.push('Wunschbereich');
        if ((document.getElementById('bw-ort')?.value || '').trim().length < 2) miss.push('Wunschort / Region');
        if (miss.length) {
          errBox.textContent = 'Bitte ausfüllen: ' + miss.join(', ') + '.';
          errBox.hidden = false;
          return;
        }
      }
      showStep(target);
    });
  });

  form.querySelectorAll('[data-prev]').forEach(btn => {
    btn.addEventListener('click', () => showStep(Number(btn.dataset.prev)));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const einw = document.getElementById('bw-einwilligung');
    if (!einw || !einw.checked) {
      errBox.textContent = 'Bitte bestätigen Sie die Einwilligung zur Aufnahme in den Kandidatenpool.';
      errBox.hidden = false;
      return;
    }
    const cvInput = document.getElementById('bw-lebenslauf');
    if (cvInput && cvInput.files && cvInput.files[0] && cvInput.files[0].size > 5 * 1024 * 1024) {
      errBox.textContent = 'Der Lebenslauf darf höchstens 5 MB groß sein.';
      errBox.hidden = false;
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Wird gespeichert …';
    }
    try {
      const fd = new FormData(form);
      fd.set('einwilligung', 'ja');
      const res = await fetch('/bewerbung.php', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: fd,
      });
      const out = await res.json().catch(() => ({ ok: false, fehler: 'Antwort konnte nicht verarbeitet werden.' }));
      if (!res.ok || !out.ok) {
        const msg = out.meldung || out.fehler || (out.felder ? Object.values(out.felder).join(' ') : 'Das Senden hat nicht geklappt. Bitte prüfen Sie Ihre Angaben.');
        errBox.textContent = msg;
        errBox.hidden = false;
        return;
      }
      if (okText && out.id) {
        okText.textContent = 'Ihre Referenznummer: ' + out.id + '. Wir gleichen Ihr Profil mit passenden direkten Arbeitgeber-Stellen ab und melden uns bei Ihnen. Vor einer Weitergabe an einen Arbeitgeber holen wir immer zuerst Ihre Freigabe ein.';
      }
      form.hidden = true;
      okBox.hidden = false;
      okBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch {
      errBox.textContent = 'Verbindung fehlgeschlagen. Bitte versuchen Sie es gleich noch einmal oder schreiben Sie an kontakt@projektex.de.';
      errBox.hidden = false;
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kostenlos eintragen';
      }
    }
  });

  const neuBtn = document.getElementById('bw-neu');
  if (neuBtn) {
    neuBtn.addEventListener('click', () => {
      form.reset();
      setTs();
      updateGewerk();
      okBox.hidden = true;
      form.hidden = false;
      showStep(1);
    });
  }
})();
