'use strict';

const FIELDS = ['folder', 'embedImages', 'kindleUrl', 'remarkableUrl', 'remarkableFormat', 'tolinoUrl', 'notionToken', 'notionTarget', 'devMode'];
const el = (id) => document.getElementById(id);

function updatePreview() {
  el('folder-preview').textContent = (el('folder').value.trim() || '').replace(/\//g, '\\') || '(direkt)';
}

async function load() {
  const stored = await chrome.storage.local.get('options');
  const opts = { ...OPTION_DEFAULTS, ...(stored.options || {}) };
  for (const f of FIELDS) {
    if (el(f).type === 'checkbox') el(f).checked = !!opts[f];
    else el(f).value = opts[f];
  }
  updatePreview();
}

async function save() {
  const opts = {};
  for (const f of FIELDS) opts[f] = el(f).type === 'checkbox' ? el(f).checked : el(f).value.trim();
  const msg = el('saved');
  msg.className = '';
  if (opts.notionTarget && !NotionExport.parseId(opts.notionTarget)) {
    msg.className = 'err';
    msg.textContent = 'Der Notion-Link enthält keine gültige Seiten-ID.';
    return;
  }
  for (const f of ['kindleUrl', 'remarkableUrl', 'tolinoUrl']) {
    if (opts[f] && !/^https:\/\//i.test(opts[f])) {
      msg.className = 'err';
      msg.textContent = 'Upload-Adressen müssen mit https:// beginnen.';
      return;
    }
  }
  await chrome.storage.local.set({ options: opts });
  msg.textContent = 'Gespeichert.';
  setTimeout(() => { msg.textContent = ''; }, 3000);
}

// ---------- Gemerkte Aufräum-Regeln ----------

async function renderRules() {
  const { userRules = {} } = await chrome.storage.local.get('userRules');
  const box = el('rules');
  box.replaceChildren();
  const sites = Object.keys(userRules).filter((s) => userRules[s].length).sort();
  if (!sites.length) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Noch keine Regeln gespeichert.';
    box.append(p);
    return;
  }
  for (const site of sites) {
    const h = document.createElement('div');
    h.className = 'rule-site';
    h.textContent = site;
    box.append(h);
    userRules[site].forEach((rule, i) => {
      const row = document.createElement('div');
      row.className = 'rule';
      const text = document.createElement('span');
      text.textContent = `„${rule.prefix}…“`;
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = 'Löschen';
      del.addEventListener('click', async () => {
        userRules[site].splice(i, 1);
        if (!userRules[site].length) delete userRules[site];
        await chrome.storage.local.set({ userRules });
        renderRules();
      });
      row.append(text, del);
      box.append(row);
    });
  }
}

el('export-rules').addEventListener('click', async () => {
  const { userRules = {} } = await chrome.storage.local.get('userRules');
  const blob = new Blob([JSON.stringify(userRules, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'artikel-pdf-regeln.json';
  a.click();
});

el('folder').addEventListener('input', updatePreview);
renderRules();
el('save').addEventListener('click', save);
load();
