'use strict';

// Exporte aus dem Menü "Mehr": PDF direkt ablegen, EPUB, Senden an
// Kindle / reMarkable / tolino, Notion.

const OPTION_DEFAULTS = {
  folder: 'Artikel',
  embedImages: true,
  kindleUrl: 'https://www.amazon.de/sendtokindle',
  remarkableUrl: 'https://my.remarkable.com/myfiles',
  remarkableFormat: 'pdf',
  tolinoUrl: 'https://webreader.mytolino.com/',
  notionToken: '',
  notionTarget: '',
  devMode: false,
};

const Exporters = (() => {
  const hasApi = !!(globalThis.chrome && chrome.storage && chrome.downloads);
  let options = { ...OPTION_DEFAULTS };
  let busy = false;

  const qs = (s) => document.querySelector(s);

  // Ist "PDF direkt speichern" in diesem Paket überhaupt möglich? (Store-Variante ohne debugger)
  const canPrintToPdf = !hasApi || (chrome.runtime.getManifest().optional_permissions || []).includes('debugger');

  // Entwicklerfunktionen (Testkopie) nur zeigen, wenn in den Einstellungen eingeschaltet.
  function applyDevMode() {
    const item = document.querySelector('#more [data-action="capture"]');
    if (item) item.hidden = !options.devMode;
    const direct = document.querySelector('#more [data-action="pdf-folder"]');
    if (direct) direct.hidden = !canPrintToPdf;
  }

  async function loadOptions() {
    if (!hasApi) { options.devMode = new URLSearchParams(location.search).has('dev'); applyDevMode(); return; }
    const stored = await chrome.storage.local.get('options');
    options = { ...OPTION_DEFAULTS, ...(stored.options || {}) };
    applyDevMode();
  }
  if (hasApi) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.options) {
        options = { ...OPTION_DEFAULTS, ...(changes.options.newValue || {}) };
        applyDevMode();
      }
    });
  }

  // ---------- Statuszeile ----------

  function status(text, kind = '', link) {
    const box = qs('#status');
    box.className = kind;
    box.replaceChildren(document.createTextNode(text));
    for (const l of [].concat(link || [])) {
      const link = l;
      box.append(' ');
      const a = document.createElement('a');
      a.textContent = link.text;
      a.href = link.href || '#';
      if (link.href) { a.target = '_blank'; a.rel = 'noopener'; }
      if (link.onClick) a.addEventListener('click', (e) => { e.preventDefault(); link.onClick(); });
      box.append(a);
    }
    box.hidden = false;
    clearTimeout(status.timer);
    if (kind === 'ok') status.timer = setTimeout(() => { box.hidden = true; }, 20000);
  }

  // ---------- Hilfen ----------

  function safeFolder() {
    return String(options.folder || '')
      .split(/[\\/]+/)
      .map((p) => p.replace(/[:*?"<>|\u0000-\u001f]+/g, ' ').trim())
      .filter((p) => p && p !== '.' && p !== '..')
      .join('/');
  }

  function fileBase() {
    return (document.title || 'Artikel').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Artikel';
  }

  function downloadBlob(blob, filename) {
    if (!hasApi) {
      // Testmodus ohne Erweiterung: normaler Browser-Download.
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename.split('/').pop();
      a.click();
      return Promise.resolve(null);
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      chrome.downloads.download({ url, filename, conflictAction: 'uniquify', saveAs: false }, (id) => {
        if (chrome.runtime.lastError || id === undefined) {
          URL.revokeObjectURL(url);
          reject(new Error((chrome.runtime.lastError && chrome.runtime.lastError.message) || 'Download fehlgeschlagen'));
          return;
        }
        const onChanged = (delta) => {
          if (delta.id !== id || !delta.state) return;
          if (delta.state.current === 'complete' || delta.state.current === 'interrupted') {
            chrome.downloads.onChanged.removeListener(onChanged);
            URL.revokeObjectURL(url);
            if (delta.state.current === 'complete') resolve(id);
            else reject(new Error('Download abgebrochen'));
          }
        };
        chrome.downloads.onChanged.addListener(onChanged);
      });
    });
  }

  function requestPermissions(perms) {
    if (!hasApi || (!perms.permissions.length && !perms.origins.length)) return Promise.resolve(true);
    return chrome.permissions.request(perms).catch(() => false);
  }

  // ---------- Dateien erzeugen ----------

  async function makePdf() {
    await waitForImages(5000);
    const tab = await chrome.tabs.getCurrent();
    const target = { tabId: tab.id };
    await chrome.debugger.attach(target, '1.3');
    try {
      const res = await chrome.debugger.sendCommand(target, 'Page.printToPDF', {
        preferCSSPageSize: true,
        printBackground: false,
        displayHeaderFooter: false,
      });
      const bin = atob(res.data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { blob: new Blob([bytes], { type: 'application/pdf' }), name: fileBase() + '.pdf' };
    } finally {
      try { await chrome.debugger.detach(target); } catch (_) { /* schon getrennt */ }
    }
  }

  async function makeEpub(embedImages) {
    const result = await EpubBuilder.build(current, {
      images: settings.images,
      embedImages,
      dateText: formatDate(current.published),
      metaText: qs('#meta').textContent,
      dekText: qs('#dek').textContent,
    });
    return { blob: result.blob, name: fileBase() + '.epub', imageErrors: result.imageErrors };
  }

  async function save(file) {
    const folder = safeFolder();
    const path = folder ? `${folder}/${file.name}` : file.name;
    const id = await downloadBlob(file.blob, path);
    return { id, folderText: folder ? `Downloads\\${folder.replace(/\//g, '\\')}` : 'Downloads' };
  }

  // ---------- Aktionen ----------

  const DEVICES = {
    kindle: { label: 'Kindle', page: 'Amazon „Send to Kindle“', url: () => options.kindleUrl, format: () => 'epub' },
    remarkable: { label: 'reMarkable', page: 'reMarkable', url: () => options.remarkableUrl, format: () => (canPrintToPdf ? options.remarkableFormat : 'epub') },
    tolino: { label: 'tolino', page: 'tolino-Webreader', url: () => options.tolinoUrl, format: () => 'epub' },
  };

  function neededPermissions(action) {
    const perms = { permissions: [], origins: [] };
    const format = DEVICES[action] ? DEVICES[action].format() : action === 'epub' ? 'epub' : action === 'pdf-folder' ? 'pdf' : '';
    if (format === 'pdf') perms.permissions.push('debugger');
    if (format === 'epub' && options.embedImages && settings.images && !(current && current.isPdf)) perms.origins.push('<all_urls>');
    if (action === 'notion') perms.origins.push('https://api.notion.com/*');
    return perms;
  }

  async function run(action) {
    if (action === 'options') {
      if (hasApi) chrome.runtime.openOptionsPage();
      return;
    }
    if (action === 'capture') {
      captureTestCopy();
      return;
    }
    if (busy || !current) return;

    // Berechtigungen zuerst (muss direkt im Klick passieren).
    const perms = neededPermissions(action);
    const granted = await requestPermissions(perms);
    if (!granted && perms.permissions.includes('debugger')) {
      status('Ohne die Berechtigung kann die Erweiterung das PDF nicht selbst erzeugen. „Als PDF speichern“ funktioniert weiterhin über den Druckdialog.', 'err');
      return;
    }
    if (!granted && action === 'notion') {
      status('Ohne Zugriff auf api.notion.com kann nicht in Notion gespeichert werden.', 'err');
      return;
    }
    // PDF-Ausschnitte liegen schon lokal vor (blob:) – dafür braucht es keine Berechtigung.
    const embedImages = current.isPdf ? true : perms.origins.includes('<all_urls>') ? granted : false;

    busy = true;
    document.body.classList.add('busy');
    try {
      if (action === 'pdf-folder') {
        status('PDF wird erzeugt …');
        const saved = await save(await makePdf());
        status(`PDF gespeichert in ${saved.folderText}.`, 'ok', saved.id != null ? { text: 'Im Ordner zeigen', onClick: () => chrome.downloads.show(saved.id) } : null);
      } else if (action === 'epub') {
        status('EPUB wird erstellt …');
        const file = await makeEpub(embedImages);
        const saved = await save(file);
        const note = file.imageErrors ? ` (${file.imageErrors} Bild(er) ließen sich nicht laden)` : '';
        status(`EPUB gespeichert in ${saved.folderText}${note}.`, 'ok', saved.id != null ? { text: 'Im Ordner zeigen', onClick: () => chrome.downloads.show(saved.id) } : null);
      } else if (DEVICES[action]) {
        const dev = DEVICES[action];
        const format = dev.format();
        status(`${format.toUpperCase()} für ${dev.label} wird erstellt …`);
        const file = format === 'pdf' ? await makePdf() : await makeEpub(embedImages);
        const saved = await save(file);
        await chrome.tabs.create({ url: dev.url(), active: true });
        if (saved.id != null) chrome.downloads.show(saved.id);
        status(`„${file.name}“ liegt in ${saved.folderText} – das Explorer-Fenster zeigt die Datei. Zieh sie auf die ${dev.page}-Seite, die sich gerade geöffnet hat.`, 'ok');
      } else if (action === 'notion') {
        status('Wird in Notion gespeichert …');
        const url = await NotionExport.save(current, {
          token: options.notionToken,
          target: options.notionTarget,
          metaText: qs('#meta').textContent,
        });
        status('In Notion gespeichert.', 'ok', { text: 'Seite öffnen', href: url });
      }
    } catch (err) {
      const msg = (err && err.message) || String(err);
      const hint = /notion|token/i.test(msg) && hasApi ? { text: 'Einstellungen öffnen', onClick: () => chrome.runtime.openOptionsPage() } : null;
      status('Das hat nicht geklappt: ' + msg, 'err', hint);
    } finally {
      busy = false;
      document.body.classList.remove('busy');
    }
  }

  // Speichert die Original-Artikelseite (so wie sie im Browser angezeigt wird) als
  // HTML-Datei – Grundlage, um feste Regeln für eine Website zu entwickeln.
  async function captureTestCopy() {
    if (!hasApi || !current || current.sourceTabId == null) {
      status('Testkopie geht nur direkt nach dem Öffnen der Druckansicht über das Symbol.', 'err');
      return;
    }
    try {
      status('Testkopie wird gespeichert …');
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: current.sourceTabId },
        func: () => {
          const clone = document.documentElement.cloneNode(true);
          clone.querySelectorAll('script:not([type="application/ld+json"]), style, link[rel="stylesheet"], link[rel="preload"], iframe, svg')
            .forEach((e) => e.remove());
          const meta = document.createElement('meta');
          meta.name = 'cleanprint-url';
          meta.content = location.href;
          clone.querySelector('head').prepend(meta);
          return { url: location.href, html: '<!doctype html>' + clone.outerHTML };
        },
      });
      const page = res && res.result;
      if (!page || page.url.split('#')[0] !== current.url.split('#')[0]) {
        throw new Error('Der Artikel-Tab zeigt inzwischen eine andere Seite. Bitte den Artikel erneut öffnen.');
      }
      const slug = norm(current.title).toLowerCase().replace(/[^a-z0-9äöüß]+/gi, '-').slice(0, 50).replace(/-+$/, '');
      const name = `${(current.siteShort || 'seite').replace(/[^a-z0-9]+/gi, '-')}-${isoDay(new Date())}-${slug}.html`;
      const folder = safeFolder();
      const path = `${folder ? folder + '/' : ''}_testkopien/${name}`;
      const id = await downloadBlob(new Blob([page.html], { type: 'text/html' }), path);
      status(`Testkopie gespeichert (${folder ? 'Downloads\\' + folder.replace(/\//g, '\\') : 'Downloads'}\\_testkopien). Die Datei enthält den vollen Artikel – nur für die Regel-Entwicklung verwenden, nicht weitergeben.`, 'ok',
        id != null ? { text: 'Im Ordner zeigen', onClick: () => chrome.downloads.show(id) } : null);
    } catch (err) {
      const msg = (err && err.message) || String(err);
      status('Testkopie fehlgeschlagen: ' + (/cannot access|permission/i.test(msg)
        ? 'kein Zugriff mehr auf den Artikel-Tab. Bitte den Artikel neu laden und erneut über das Symbol öffnen.'
        : msg), 'err');
    }
  }

  function bind() {
    loadOptions();
    document.querySelectorAll('#more [data-action]').forEach((b) =>
      b.addEventListener('click', () => {
        qs('#more').open = false;
        run(b.dataset.action);
      }));
    // Menü zur Seite aufklappen, auf der Platz ist.
    qs('#more').addEventListener('toggle', () => {
      const menu = qs('#more');
      if (!menu.open) return;
      const list = menu.querySelector('.menu-list');
      const r = menu.getBoundingClientRect();
      const roomLeft = r.right >= 300;
      list.style.left = roomLeft ? 'auto' : '0';
      list.style.right = roomLeft ? '0' : 'auto';
    });
    // Menü schließen bei Klick daneben.
    document.addEventListener('click', (e) => {
      const menu = qs('#more');
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    });
  }

  // Für den Testmodus: EPUB bauen und als Base64 in die Seite schreiben.
  async function testEpub() {
    const file = await makeEpub(true);
    const buf = new Uint8Array(await file.blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    const pre = document.createElement('pre');
    pre.id = 'epubtest';
    pre.hidden = true;
    pre.textContent = btoa(bin);
    document.body.append(pre);
  }

  return { bind, run, testEpub, status };
})();
