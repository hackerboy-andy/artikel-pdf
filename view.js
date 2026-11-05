'use strict';

// Druckansicht: holt den ausgelesenen Artikel aus dem Sitzungsspeicher,
// räumt ihn auf und stellt ihn als A4-Seite dar.

const $ = (sel) => document.querySelector(sel);
const DEFAULTS = { size: 11, cols: 1, images: true, font: 'standard', template: 'classic' };
const TEMPLATES = ['classic', 'magazine', 'compact', 'reader'];
let current = null; // der aktuell angezeigte Artikel (für die Exporte)

// Auswählbare Schriften. Angezeigt werden nur die, die auf dem Rechner installiert
// sind ("probe"); "standard" ist immer verfügbar (Sitka unter Windows, Charter am Mac).
const FONTS = [
  { id: 'standard', group: 'Serif', label: 'Standard (Sitka / Charter)', stack: 'var(--serif)' },
  { id: 'georgia', group: 'Serif', label: 'Georgia', stack: 'Georgia, serif', probe: ['Georgia'] },
  { id: 'cambria', group: 'Serif', label: 'Cambria', stack: 'Cambria, Georgia, serif', probe: ['Cambria'] },
  { id: 'palatino', group: 'Serif', label: 'Palatino', stack: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif', probe: ['Palatino Linotype', 'Palatino', 'Book Antiqua'] },
  { id: 'garamond', group: 'Serif', label: 'Garamond', stack: 'Garamond, "EB Garamond", "Adobe Garamond Pro", Georgia, serif', probe: ['Garamond', 'EB Garamond', 'Adobe Garamond Pro'] },
  { id: 'charter', group: 'Serif', label: 'Charter', stack: 'Charter, "Bitstream Charter", Georgia, serif', probe: ['Charter', 'Bitstream Charter'] },
  { id: 'iowan', group: 'Serif', label: 'Iowan Old Style', stack: '"Iowan Old Style", Georgia, serif', probe: ['Iowan Old Style'] },
  { id: 'times', group: 'Serif', label: 'Times New Roman', stack: '"Times New Roman", Times, serif', probe: ['Times New Roman', 'Times'] },
  { id: 'segoe', group: 'Ohne Serifen', label: 'Segoe UI', stack: '"Segoe UI", system-ui, sans-serif', probe: ['Segoe UI'] },
  { id: 'aptos', group: 'Ohne Serifen', label: 'Aptos', stack: 'Aptos, "Segoe UI", sans-serif', probe: ['Aptos'] },
  { id: 'calibri', group: 'Ohne Serifen', label: 'Calibri', stack: 'Calibri, "Segoe UI", sans-serif', probe: ['Calibri'] },
  { id: 'helvetica', group: 'Ohne Serifen', label: 'Helvetica / Arial', stack: '"Helvetica Neue", Helvetica, Arial, sans-serif', probe: ['Helvetica Neue', 'Helvetica', 'Arial'] },
  { id: 'verdana', group: 'Ohne Serifen', label: 'Verdana', stack: 'Verdana, sans-serif', probe: ['Verdana'] },
];
let availableFonts = FONTS;
const SIZE_MIN = 9;
const SIZE_MAX = 14;
let settings = { ...DEFAULTS };

const hasExtensionApi = !!(globalThis.chrome && chrome.storage && chrome.storage.session);


// ---------- Darstellung ----------

function renderArticle(data) {
  if (!data) return showError('Artikel nicht mehr verfügbar', 'Dieser Tab gehört zu einer früheren Browsersitzung. Öffne den Artikel erneut und klicke wieder auf das Symbol.');
  if (!data.ok) return showError('Kein Artikel gefunden', data.error || 'Unbekannter Fehler.', data.url);

  const article = $('#article');
  article.hidden = false;
  $('#error').hidden = true;
  if (data.lang) article.setAttribute('lang', data.lang);

  // PDF-Inhalt ist schon sauber neu gesetzt (von pdfconvert.js) – keine Artikel-Aufräumregeln.
  let body;
  if (data.isPdf) {
    body = new DOMParser().parseFromString(data.content, 'text/html').body;
  } else {
    body = cleanArticle(data);
    applyUserRules(body, data);
  }

  $('#source-label').textContent = [data.siteName, data.section].filter(Boolean).join(' · ');
  $('#saved-label').textContent = 'Gespeichert am ' + formatDate(data.savedAt);
  $('#title').textContent = norm(data.title);

  // Teaser nur zeigen, wenn er nicht ohnehin der erste Absatz ist.
  const firstP = norm((body.querySelector('p') || {}).textContent);
  const dek = norm(data.excerpt);
  const dekIsDuplicate = !dek || firstP.startsWith(dek.slice(0, 60)) || dek.startsWith(firstP.slice(0, 60));
  $('#dek').textContent = dekIsDuplicate ? '' : dek;

  const words = norm(body.textContent).split(' ').filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 230));
  const byline = norm(data.byline).replace(/^(by|von)\s+/i, '');
  $('#meta').textContent = [
    byline,
    formatDate(data.published),
    `ca. ${minutes} Min. Lesezeit`,
  ].filter(Boolean).join('  ·  ');

  // Aufmacherbild ergänzen, falls im Text keines vorkommt.
  const hero = $('#hero');
  hero.replaceChildren();
  hero.hidden = true;
  if (data.leadImage && !body.querySelector('img')) {
    const img = document.createElement('img');
    img.src = data.leadImage;
    img.alt = '';
    img.addEventListener('error', () => { hero.hidden = true; });
    hero.append(img);
    hero.hidden = false;
  }

  $('#body').replaceChildren(...body.childNodes);
  const lead = [...$('#body').querySelectorAll('p:not(.front)')].find((p) => norm(p.textContent).length > 80);
  if (lead) lead.classList.add('lead');
  document.body.classList.toggle('is-pdf', !!data.isPdf);
  current = data;

  const link = document.createElement('a');
  link.href = data.url;
  link.textContent = data.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  $('#source').replaceChildren(
    document.createTextNode(`Quelle: ${data.siteName}, ${formatDate(data.published) || 'ohne Datum'} – `),
    link
  );
  if (data.printNote) {
    const note = document.createElement('span');
    note.className = 'print-note';
    note.textContent = data.printNote;
    $('#source').append(note);
  }

  // Der Tab-Titel wird im Speichern-Dialog als Dateiname vorgeschlagen.
  document.title = safeFileName(`${isoDay(data.published || data.savedAt)} – ${data.siteShort} – ${norm(data.title)}`);
}

function showError(title, text, url) {
  $('#article').hidden = true;
  const box = $('#error');
  const h = document.createElement('h2');
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = text;
  box.replaceChildren(h, p);
  if (url) {
    const small = document.createElement('p');
    small.textContent = url;
    small.style.color = '#888';
    small.style.fontSize = '12px';
    small.style.overflowWrap = 'anywhere';
    box.append(small);
  }
  box.hidden = false;
}

// ---------- Einstellungen ----------

// Ist eine Schrift installiert? Gemessen wird, ob sich die Textbreite gegenüber
// den Standard-Ersatzschriften ändert.
function fontInstalled(name) {
  const ctx = document.createElement('canvas').getContext('2d');
  const sample = 'mmmmmmmmmmlli1WQ@#äöß';
  return ['monospace', 'serif', 'sans-serif'].some((base) => {
    ctx.font = `72px ${base}`;
    const fallbackWidth = ctx.measureText(sample).width;
    ctx.font = `72px "${name}", ${base}`;
    return ctx.measureText(sample).width !== fallbackWidth;
  });
}

function buildFontSelect() {
  availableFonts = FONTS.filter((f) => !f.probe || f.probe.some(fontInstalled));
  const select = $('#font');
  const groups = {};
  for (const f of availableFonts) {
    if (!groups[f.group]) {
      groups[f.group] = document.createElement('optgroup');
      groups[f.group].label = f.group;
      select.append(groups[f.group]);
    }
    const opt = new Option(f.label, f.id);
    opt.style.fontFamily = f.stack.replace('var(--serif)', getComputedStyle(document.documentElement).getPropertyValue('--serif'));
    groups[f.group].append(opt);
  }
}

function applySettings() {
  const font = availableFonts.find((f) => f.id === settings.font) || availableFonts[0];
  settings.font = font.id;
  document.documentElement.style.setProperty('--article-font', font.stack);
  $('#font').value = font.id;
  if (!TEMPLATES.includes(settings.template)) settings.template = 'classic';
  TEMPLATES.forEach((t) => document.body.classList.toggle('tpl-' + t, t === settings.template));
  $('#template').value = settings.template;
  document.documentElement.style.setProperty('--fs', settings.size + 'pt');
  $('#size-label').textContent = String(settings.size).replace('.', ',') + ' pt';
  document.body.classList.toggle('cols-2', settings.cols === 2);
  document.body.classList.toggle('no-images', !settings.images);
  document.querySelectorAll('[data-cols]').forEach((b) =>
    b.setAttribute('aria-pressed', String(Number(b.dataset.cols) === settings.cols)));
  $('#images').checked = settings.images;
}

function saveSettings() {
  applySettings();
  if (hasExtensionApi) chrome.storage.local.set({ settings });
}

async function waitForImages(timeoutMs) {
  const pending = [...document.querySelectorAll('#article img')]
    .filter((img) => !img.complete)
    .map((img) => new Promise((r) => { img.addEventListener('load', r); img.addEventListener('error', r); }));
  await Promise.race([Promise.all(pending), new Promise((r) => setTimeout(r, timeoutMs))]);
}

function bindToolbar() {
  buildFontSelect();
  Exporters.bind();
  CleanMode.bind();
  $('#font').addEventListener('change', (e) => { settings.font = e.target.value; saveSettings(); });
  $('#template').addEventListener('change', (e) => { settings.template = e.target.value; saveSettings(); });
  $('#smaller').addEventListener('click', () => {
    settings.size = Math.max(SIZE_MIN, settings.size - 0.5);
    saveSettings();
  });
  $('#bigger').addEventListener('click', () => {
    settings.size = Math.min(SIZE_MAX, settings.size + 0.5);
    saveSettings();
  });
  document.querySelectorAll('[data-cols]').forEach((b) =>
    b.addEventListener('click', () => { settings.cols = Number(b.dataset.cols); saveSettings(); }));
  $('#images').addEventListener('change', (e) => { settings.images = e.target.checked; saveSettings(); });
  $('#print').addEventListener('click', async () => {
    await waitForImages(5000);
    window.print();
  });
}

// ---------- Start ----------

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Konnte ' + src + ' nicht laden'));
    document.head.append(s);
  });
}

// Testmodus: view.html direkt (ohne Erweiterung) im Browser öffnen
// rendert den Beispielartikel aus test/sample.js.
async function runTestMode() {
  globalThis.__CLEANPRINT_AUTORUN = false;
  await loadScript('lib/Readability.js');
  await loadScript('extract.js');
  const q = new URLSearchParams(location.search);
  let sample;
  if (q.get('fixture')) {
    // Gespeicherte Testkopie aus test/fixtures/<name>.html
    const html = await (await fetch(`test/fixtures/${q.get('fixture').replace(/[^a-z0-9._-]/gi, '')}.html`)).text();
    const url = (html.match(/<meta name="cleanprint-url" content="([^"]+)"/) || [])[1] || 'https://example.com/';
    sample = { html, url: url.replace(/&amp;/g, '&') };
  } else {
    const sampleName = q.get('sample');
    await loadScript(sampleName ? `test/sample-${sampleName.replace(/[^a-z0-9-]/gi, '')}.js` : 'test/sample.js');
    sample = globalThis.__SAMPLE;
  }
  const doc = new DOMParser().parseFromString(sample.html, 'text/html');
  doc.querySelectorAll('base').forEach((b) => b.remove());
  const base = doc.createElement('base');
  base.href = sample.url;
  doc.head.prepend(base);
  renderArticle(globalThis.__cleanPrintExtract(doc, sample.url));
  if (new URLSearchParams(location.search).has('menu')) { $('#more').open = true; $('#more summary').dispatchEvent(new Event('toggle')); }
  if (new URLSearchParams(location.search).has('epubtest')) await Exporters.testEpub();
  if (new URLSearchParams(location.search).has('notiontest')) {
    const pre = document.createElement('pre');
    pre.id = 'notiontest';
    pre.hidden = true;
    pre.textContent = JSON.stringify(NotionExport.toBlocks($('#body')));
    document.body.append(pre);
  }
}

// ---------- PDF → E-Book ----------

async function renderPdf(bytes, sourceUrl, fileName) {
  Exporters.status('PDF wird gelesen …');
  const mod = await import(hasExtensionApi ? chrome.runtime.getURL('pdfconvert.js') : './pdfconvert.js');
  const r = await mod.convertPdf(bytes, { onProgress: (t) => Exporters.status(t) });
  let host = '';
  try { if (/^https?:/.test(sourceUrl)) host = new URL(sourceUrl).hostname.replace(/^www\./, ''); } catch (_) { /* lokal */ }
  const name = fileName || decodeURIComponent((sourceUrl || '').split(/[/?#]/).filter(Boolean).pop() || 'Dokument.pdf');
  renderArticle({
    ok: true,
    isPdf: true,
    url: sourceUrl || name,
    title: r.title || name.replace(/\.pdf$/i, ''),
    byline: r.author,
    siteName: host || 'PDF-Dokument',
    siteShort: host ? host.split('.').slice(-2, -1)[0] : 'PDF',
    section: r.pages === 1 ? '1 Seite' : `${r.pages} Seiten`,
    published: r.published,
    excerpt: '',
    lang: r.lang,
    content: r.content,
    savedAt: new Date().toISOString(),
  });
  Exporters.status(`Fertig: ${r.pages === 1 ? '1 Seite' : r.pages + ' Seiten'} neu gesetzt. Für den E-Reader: Mehr ▾ → „An tolino senden“ oder „EPUB herunterladen“.`, 'ok');
}

// Wenn das PDF nicht direkt geladen werden kann: Datei auswählen / hineinziehen.
function showPdfPicker(message, retryUrl) {
  $('#article').hidden = true;
  const box = $('#error');
  box.replaceChildren();
  const h = document.createElement('h2');
  h.textContent = 'PDF in ein E-Book umwandeln';
  const p = document.createElement('p');
  p.textContent = message;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/pdf,.pdf';
  const drop = document.createElement('div');
  drop.className = 'dropzone';
  drop.textContent = 'PDF hierher ziehen oder Datei auswählen';
  drop.append(document.createElement('br'), input);
  const load = async (file) => {
    if (!file) return;
    try { await renderPdf(new Uint8Array(await file.arrayBuffer()), '', file.name); } catch (err) { showPdfPicker('Das PDF ließ sich nicht lesen: ' + err.message); }
  };
  input.addEventListener('change', () => load(input.files[0]));
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); load(e.dataTransfer.files[0]); });
  box.append(h, p);
  if (retryUrl && hasExtensionApi && /^https?:/.test(retryUrl)) {
    const btn = document.createElement('button');
    btn.textContent = 'Zugriff erlauben und erneut versuchen';
    btn.addEventListener('click', async () => {
      const ok = await chrome.permissions.request({ origins: ['<all_urls>'] });
      if (ok) loadPdfFromUrl(retryUrl);
    });
    box.append(btn);
  }
  box.append(drop);
  box.hidden = false;
}

async function loadPdfFromUrl(url) {
  let bytes;
  try {
    Exporters.status('PDF wird geladen …');
    if (/^file:/i.test(url)) {
      // fetch() kann keine file://-Adressen – XMLHttpRequest schon (mit "Zugriff auf Datei-URLs").
      bytes = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url);
        xhr.responseType = 'arraybuffer';
        xhr.onload = () => (xhr.response && xhr.response.byteLength ? resolve(new Uint8Array(xhr.response)) : reject(new Error('Datei leer oder nicht lesbar')));
        xhr.onerror = () => reject(new Error('kein Zugriff auf die Datei'));
        try { xhr.send(); } catch (e) { reject(e); }
      });
    } else {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      bytes = new Uint8Array(await res.arrayBuffer());
    }
  } catch (err) {
    const local = /^file:/.test(url);
    let fileAccess = null;
    if (local && hasExtensionApi && chrome.extension && chrome.extension.isAllowedFileSchemeAccess) {
      try { fileAccess = await chrome.extension.isAllowedFileSchemeAccess(); } catch (_) { /* unbekannt */ }
    }
    const reason = ` (Technischer Grund: ${(err && err.message) || err}${fileAccess === null ? '' : `; Datei-Zugriff laut Edge: ${fileAccess ? 'erlaubt' : 'nicht erlaubt'}`})`;
    showPdfPicker(local
      ? (fileAccess === false
        ? 'Lokale Dateien darf die Erweiterung nur lesen, wenn unter edge://extensions bei „Artikel als PDF“ → Details „Zugriff auf Datei-URLs zulassen“ eingeschaltet ist. Danach die Erweiterung einmal neu laden. Oder die Datei einfach hier hineinziehen.'
        : 'Die lokale Datei ließ sich nicht lesen. Bitte die Erweiterung unter edge://extensions einmal neu laden und erneut versuchen – oder die Datei hier hineinziehen.') + reason
      : 'Das PDF konnte nicht geladen werden. Erlaube den Zugriff oder lade die Datei herunter und zieh sie hier hinein.' + reason, url);
    $('#status').hidden = true;
    return;
  }
  try {
    await renderPdf(bytes, url);
  } catch (err) {
    showPdfPicker('Das PDF ließ sich nicht lesen: ' + ((err && err.message) || err));
  }
}

async function main() {
  bindToolbar();
  const pdfParam = location.hash.startsWith('#pdf=') ? decodeURIComponent(location.hash.slice(5))
    : new URLSearchParams(location.search).get('pdf');
  if (pdfParam != null) {
    if (hasExtensionApi) {
      const stored = await chrome.storage.local.get('settings');
      settings = { ...DEFAULTS, ...(stored.settings || {}) };
    }
    applySettings();
    if (pdfParam) await loadPdfFromUrl(pdfParam);
    else {
      showPdfPicker('Diese Seite (vermutlich eine lokale Datei) darf die Erweiterung nicht direkt lesen. Zieh das PDF einfach hier hinein. ' +
        'Damit es künftig mit einem Klick geht: unter edge://extensions bei „Artikel als PDF“ → Details → „Zugriff auf Datei-URLs zulassen“ einschalten.');
    }
    return;
  }
  if (hasExtensionApi) {
    const stored = await chrome.storage.local.get('settings');
    settings = { ...DEFAULTS, ...(stored.settings || {}) };
    applySettings();
    await loadUserRules();
    const id = decodeURIComponent(location.hash.slice(1));
    const result = id ? await chrome.storage.session.get(id) : {};
    renderArticle(result[id]);
  } else {
    // Im Testmodus lassen sich Einstellungen per URL setzen, z. B. view.html?font=garamond&cols=2
    const q = new URLSearchParams(location.search);
    if (q.get('font')) settings.font = q.get('font');
    if (q.get('cols')) settings.cols = Number(q.get('cols'));
    if (q.get('template')) settings.template = q.get('template');
    applySettings();
    await runTestMode();
  }
}

main().catch((err) => showError('Fehler', String((err && err.message) || err)));
