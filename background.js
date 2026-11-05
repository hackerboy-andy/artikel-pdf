// Klick auf das Symbol (oder Alt+Shift+P): Artikel im aktuellen Tab auslesen
// und die Druckansicht in einem neuen Tab daneben öffnen.

const MAX_STORED = 30;

chrome.action.onClicked.addListener(async (tab) => {
  try {
    // PDF im Tab? Dann die Umwandlung in ein E-Book öffnen.
    if (await isPdfTab(tab)) {
      await chrome.tabs.create({
        url: chrome.runtime.getURL('view.html#pdf=' + encodeURIComponent(tab.url)),
        index: tab.index + 1,
        openerTabId: tab.id,
      });
      return;
    }

    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['lib/Readability.js', 'extract.js'],
    });
    const data = res && res.result;
    if (!data) throw new Error('Keine Daten vom Artikel erhalten.');
    data.sourceTabId = tab.id;

    const id = 'a' + Date.now();
    await chrome.storage.session.set({ [id]: data });
    await pruneOld();

    await chrome.tabs.create({
      url: chrome.runtime.getURL('view.html#' + id),
      index: tab.index + 1,
      openerTabId: tab.id,
    });
  } catch (err) {
    // Lokale Datei ohne Datei-Zugriff (Adresse unsichtbar) oder lokales PDF: Umwandlungsseite
    // mit Datei-Auswahl öffnen statt still zu scheitern.
    const url = tab.url || '';
    if (!url || url.startsWith('file:')) {
      await chrome.tabs.create({
        url: chrome.runtime.getURL('view.html#pdf=' + encodeURIComponent(url)),
        index: tab.index + 1,
        openerTabId: tab.id,
      });
      return;
    }
    flashError(tab.id, err);
  }
});

async function isPdfTab(tab) {
  const url = tab.url || '';
  if (/\.pdf([?#].*)?$/i.test(url)) return true;
  try {
    const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => document.contentType });
    return !!(res && res.result === 'application/pdf');
  } catch (_) {
    return /^(https?|file):/.test(url) && /\/pdf\//i.test(url); // z. B. arxiv.org/pdf/…
  }
}

// Nur die letzten Artikel im Sitzungsspeicher behalten.
async function pruneOld() {
  const all = await chrome.storage.session.get(null);
  const keys = Object.keys(all).filter((k) => /^a\d+$/.test(k)).sort();
  const drop = keys.slice(0, Math.max(0, keys.length - MAX_STORED));
  if (drop.length) await chrome.storage.session.remove(drop);
}

// Fehler (z. B. auf edge://-Seiten) kurz am Symbol anzeigen.
async function flashError(tabId, err) {
  const msg = (err && err.message) || String(err);
  console.warn('Artikel als PDF:', msg);
  try {
    await chrome.action.setBadgeBackgroundColor({ color: '#c0392b', tabId });
    await chrome.action.setBadgeText({ text: '!', tabId });
    await chrome.action.setTitle({ title: 'Geht auf dieser Seite nicht: ' + msg, tabId });
    setTimeout(() => {
      chrome.action.setBadgeText({ text: '', tabId });
      chrome.action.setTitle({ title: 'Artikel als PDF (Alt+Shift+P)', tabId });
    }, 5000);
  } catch (_) {
    /* Tab bereits geschlossen */
  }
}
