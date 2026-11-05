'use strict';

// Aufräumen per Klick: Im Aufräum-Modus wird der Block unter der Maus markiert,
// ein Klick entfernt ihn. Wiederkehrende Störer (z. B. ein Newsletter-Kasten)
// kann man sich pro Website merken lassen – sie verschwinden dann automatisch.

let userRules = {}; // { "nytimes.com": [{ prefix, len, added }] }

const BLOCKS = 'p, figure, picture, ul, ol, li, blockquote, h2, h3, h4, h5, h6, table, section, aside, pre, div';
const RULE_PREFIX_LEN = 60;

function siteKey(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch (_) { return ''; }
}

async function loadUserRules() {
  if (!(globalThis.chrome && chrome.storage && chrome.storage.local)) return;
  const stored = await chrome.storage.local.get('userRules');
  userRules = stored.userRules || {};
}

// Gemerkte Regeln anwenden: kleinstes Element, dessen Text mit dem gemerkten Anfang
// beginnt und ungefähr so lang ist wie der damals entfernte Block.
function applyUserRules(body, data) {
  const rules = userRules[siteKey(data.url)] || [];
  if (!rules.length) return 0;
  let removed = 0;
  for (const rule of rules) {
    const prefix = rule.prefix.toLowerCase();
    const matches = [...body.querySelectorAll(BLOCKS)].filter((el) => {
      const t = norm(el.textContent).toLowerCase();
      return t.startsWith(prefix) && t.length <= rule.len * 1.3 + 40;
    });
    // Nur die äußersten Treffer entfernen.
    matches.filter((el) => !matches.some((o) => o !== el && o.contains(el))).forEach((el) => { el.remove(); removed++; });
  }
  return removed;
}

const CleanMode = (() => {
  let active = false;
  let hovered = null;
  const undoStack = [];

  const article = () => document.querySelector('#article');

  function pickTarget(node) {
    let el = node instanceof Element ? node : node && node.parentElement;
    const root = article();
    if (!el || !root.contains(el) || el === root) return null;
    if (el.closest('#running, #title, #meta, #source')) return null;
    el = el.closest(BLOCKS + ', #dek, #hero') || el;
    // Nicht den ganzen Textkörper als Block nehmen.
    if (el.id === 'body' || !root.contains(el)) return null;
    return el;
  }

  function setHover(el) {
    if (hovered === el) return;
    if (hovered) hovered.classList.remove('pick-hover');
    hovered = el;
    if (hovered) hovered.classList.add('pick-hover');
  }

  function onMove(e) { if (active) setHover(pickTarget(e.target)); }

  function onClick(e) {
    if (!active) return;
    const el = pickTarget(e.target);
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    setHover(null);
    const text = norm(el.textContent);
    undoStack.push({ el, parent: el.parentNode, next: el.nextSibling });
    if (el.id === 'hero' || el.id === 'dek') el.hidden = true; else el.remove();

    const host = siteKey(current && current.url);
    const links = [{ text: 'Rückgängig', onClick: undo }];
    if (text.length >= 15 && host) {
      links.push({ text: `Auf ${host} immer entfernen`, onClick: () => remember(host, text) });
    }
    Exporters.status('Block entfernt.', 'ok', links);
  }

  function undo() {
    const last = undoStack.pop();
    if (!last) return;
    if (last.el.id === 'hero' || last.el.id === 'dek') last.el.hidden = false;
    else last.parent.insertBefore(last.el, last.next && last.next.parentNode === last.parent ? last.next : null);
    Exporters.status(undoStack.length ? 'Wiederhergestellt.' : 'Wiederhergestellt.', 'ok',
      undoStack.length ? [{ text: 'Noch einen rückgängig', onClick: undo }] : null);
  }

  async function remember(host, text) {
    const list = userRules[host] || [];
    const prefix = text.slice(0, RULE_PREFIX_LEN);
    if (!list.some((r) => r.prefix.toLowerCase() === prefix.toLowerCase())) {
      list.push({ prefix, len: text.length, added: new Date().toISOString().slice(0, 10) });
    }
    userRules[host] = list;
    if (globalThis.chrome && chrome.storage) await chrome.storage.local.set({ userRules });
    Exporters.status(`Gemerkt: Dieser Block wird auf ${host} künftig automatisch entfernt. Verwalten in den Einstellungen.`, 'ok');
  }

  function toggle(on = !active) {
    active = on;
    document.body.classList.toggle('picking', active);
    const btn = document.querySelector('#clean');
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = active ? 'Fertig' : 'Aufräumen';
    if (!active) setHover(null);
    if (active) Exporters.status('Aufräum-Modus: Klicke auf einen Block, um ihn zu entfernen. Esc beendet den Modus.');
  }

  function bind() {
    document.querySelector('#clean').addEventListener('click', () => toggle());
    const root = article();
    root.addEventListener('mousemove', onMove);
    root.addEventListener('mouseleave', () => setHover(null));
    root.addEventListener('click', onClick, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && active) toggle(false);
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && undoStack.length) { e.preventDefault(); undo(); }
    });
  }

  return { bind, toggle };
})();
