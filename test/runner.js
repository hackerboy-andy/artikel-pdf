'use strict';

// Schickt jede Testkopie durch genau die Pipeline der Erweiterung
// (extract.js → cleanup.js) und markiert verdächtige Reste.

const SUSPECT = new RegExp([
  'subscri', 'sign up', 'newsletter', 'advert', 'anzeige', 'werbung', 'cookie', 'consent', 'einwilligung',
  'related', 'read more', 'weiterlesen', 'lesen sie (auch|mehr)', 'mehr zum thema', 'auch interessant',
  'share', 'teilen', 'comment', 'kommentar', 'copyright', '©', 'all rights reserved', 'follow us', 'folgen sie',
  'download (the|our) app', 'most (viewed|read|popular)', 'meistgelesen', 'explore more', 'topics', 'themen',
  'abonn', 'podcast', 'jetzt lesen', 'zum artikel', 'externe inhalte', 'click here', 'hier klicken',
  'listen', 'anhören', 'newsletter', 'gift', 'geschenk', 'paywall', 'log in', 'anmelden', 'registrier',
  'sponsored', 'partner', 'affiliate', 'support (the|our)', 'unterstützen sie', 'spende', 'donat',
].join('|'), 'i');

const norm2 = (s) => (s || '').replace(/\s+/g, ' ').trim();

function analyse(name, html) {
  const url = ((html.match(/<meta name="cleanprint-url" content="([^"]+)"/) || [])[1] || 'https://example.com/').replace(/&amp;/g, '&');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('base').forEach((b) => b.remove());
  const base = doc.createElement('base');
  base.href = url;
  doc.head.prepend(base);

  const data = globalThis.__cleanPrintExtract(doc, url);
  if (!data.ok) return { name, url, ok: false, error: data.error, flags: [], level: 'fail' };

  const body = cleanArticle(data);
  const paras = [...body.querySelectorAll('p')].map((p) => norm2(p.textContent)).filter(Boolean);
  const words = norm2(body.textContent).split(' ').filter(Boolean).length;
  const imgs = body.querySelectorAll('img').length;

  // Verdächtig: kurze Blöcke mit typischen Störer-Wörtern, oder sehr kurze "lose" Zeilen.
  const flags = [];
  body.querySelectorAll('p, li, h2, h3, h4, h5, h6, figcaption, blockquote, div, span, a').forEach((el) => {
    if (el.querySelector('p, li, div, h2, h3, figure')) return; // nur Blätter / innerste Blöcke
    const t = norm2(el.textContent);
    if (!t) return;
    if (t.length < 220 && SUSPECT.test(t)) flags.push(`[${el.localName}] ${t.slice(0, 160)}`);
    else if (t.length < 25 && !/^h[2-6]$/.test(el.localName) && el.localName !== 'a' && el.localName !== 'span') flags.push(`[${el.localName}, kurz] ${t}`);
  });
  const uniqueFlags = [...new Set(flags)].slice(0, 25);

  let level = 'ok';
  if (words < 250 || paras.length < 4) level = 'fail';
  else if (uniqueFlags.length) level = 'warn';
  if (!data.byline || !data.published) level = level === 'ok' ? 'warn' : level;

  return {
    name, url, ok: true, level,
    site: data.siteShort, title: data.title, byline: data.byline, published: data.published,
    words, paras: paras.length, imgs, printNote: data.printNote || '',
    first: (paras[0] || '').slice(0, 140),
    last: (paras[paras.length - 1] || '').slice(-160),
    flags: uniqueFlags,
  };
}

function render(r) {
  const card = document.createElement('div');
  card.className = 'card ' + r.level;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  card.innerHTML = `
    <div class="head"><span class="badge">${r.level}</span><span class="name">${esc(r.name)}</span>
      <span class="title">${esc(r.title || r.error || '')}</span>
      <a href="../view.html?fixture=${encodeURIComponent(r.name)}" target="_blank">ansehen</a></div>
    ${r.ok ? `<div class="stats">${esc(r.site)} · ${esc(r.byline || 'kein Autor')} · ${esc(r.published || 'kein Datum')} · ${r.words} Wörter · ${r.paras} Absätze · ${r.imgs} Bilder</div>
    <div class="snip"><b>Anfang:</b> ${esc(r.first)}</div>
    <div class="snip"><b>Ende:</b> …${esc(r.last)}</div>
    ${r.printNote ? `<div class="snip"><b>Druckausgabe:</b> ${esc(r.printNote)}</div>` : ''}
    ${r.flags.length ? `<ul class="flags">${r.flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}` : ''}`;
  return card;
}

(async () => {
  const filter = new URLSearchParams(location.search).get('only');
  let names = await (await fetch('/__fixtures')).json();
  if (filter) names = names.filter((n) => n.includes(filter));
  const results = [];
  const list = document.getElementById('list');
  for (const name of names) {
    let r;
    try {
      const html = await (await fetch(`fixtures/${encodeURIComponent(name)}.html`)).text();
      r = analyse(name, html);
    } catch (err) {
      r = { name, ok: false, level: 'fail', error: String(err && err.message || err), flags: [] };
    }
    results.push(r);
    list.append(render(r));
  }
  const count = (l) => results.filter((r) => r.level === l).length;
  document.getElementById('summary').textContent =
    `${results.length} Testkopien · ${count('ok')} ok · ${count('warn')} prüfen · ${count('fail')} Fehler`;
  globalThis.__results = results;
})();
