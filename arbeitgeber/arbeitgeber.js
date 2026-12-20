(() => {
  'use strict';
  const form = document.getElementById('ag-form');
  if (!form) return;

  const errBox = document.getElementById('ag-err');
  const okBox = document.getElementById('ag-ok');
  const okText = document.getElementById('ag-ok-text');
  const submitBtn = document.getElementById('ag-submit');
  const tsInput = document.getElementById('ag-ts');

  const setTs = () => {
    if (tsInput) tsInput.value = String(Math.floor(Date.now() / 1000));
  };
  setTs();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.hidden = true;

    const pflicht = [
      ['ag-firma', 'Unternehmen'],
      ['ag-ansprechpartner', 'Ansprechpartner'],
      ['ag-kontakt', 'E-Mail oder Telefon'],
      ['ag-titel', 'Stellentitel'],
      ['ag-branche', 'Branche / Bereich'],
      ['ag-ort', 'Einsatzort'],
      ['ag-arbeitszeit', 'Arbeitszeitmodell'],
      ['ag-aufgaben', 'Wichtigste Aufgaben'],
      ['ag-muss', 'Muss-Kriterien'],
    ];
    const miss = [];
    for (const [id, label] of pflicht) {
      const el = document.getElementById(id);
      if (!el || !el.value.trim()) miss.push(label);
    }
    if (miss.length) {
      errBox.textContent = 'Bitte ausfüllen: ' + miss.join(', ') + '.';
      errBox.hidden = false;
      errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const prov = document.getElementById('ag-provision');
    if (!prov || !prov.checked) {
      errBox.textContent = 'Bitte bestätigen Sie den Hinweis zur Erfolgsprovision (10 %) und zum Datenschutz.';
      errBox.hidden = false;
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Wird gespeichert …';
    }
    try {
      const fd = new FormData(form);
      fd.set('provision_zustimmung', 'ja');
      const res = await fetch('/arbeitgeber.php', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: fd,
      });
      const out = await res.json().catch(() => ({ ok: false, fehler: 'Antwort konnte nicht verarbeitet werden.' }));
      if (!res.ok || !out.ok) {
        const msg = out.meldung || out.fehler || (out.felder ? Object.values(out.felder).join(' ') : 'Das Senden hat nicht geklappt. Bitte prüfen Sie Ihre Angaben.');
        errBox.textContent = msg;
        errBox.hidden = false;
        errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (okText && out.id) {
        okText.textContent = 'Ihre Stellen-Referenz: ' + out.id + '. Wir prüfen Ihre Angaben und melden uns kurzfristig mit Rückfragen oder ersten anonymisierten Kandidatenprofilen.';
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
        submitBtn.textContent = 'Stelle unverbindlich melden';
      }
    }
  });

  const neuBtn = document.getElementById('ag-neu');
  if (neuBtn) {
    neuBtn.addEventListener('click', () => {
      form.reset();
      setTs();
      okBox.hidden = true;
      form.hidden = false;
    });
  }
})();
