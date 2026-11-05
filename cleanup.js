'use strict';

// Aufräum-Regeln für den ausgelesenen Artikel. Wird von der Druckansicht (view.js)
// und von der Testumgebung (test/runner.html) gemeinsam benutzt.

// Texte, die als eigenständiges Element nur Werbe- oder Navigationsreste sind.
const JUNK = new RegExp(
  '^(' + [
    'advertisement', 'skip advertisement', 'supported by', 'anzeige', 'werbung',
    'share full article', 'share this article', 'share', 'read more', 'weiterlesen', 'mehr zum thema',
    'continue reading( the main story)?', 'listen to this article.*', 'related( content| articles)?',
    'recommended( for you)?', 'gift this article', 'subscribe( now)?', 'sign up.*newsletter.*',
    '.*newsletter.*sign up.*', 'most read', 'more from .{0,40}', '\\d+ comments?',
    // Screenreader-Beschriftungen und Player-Reste (z. B. NYT: "Image", "Listen · 8:37 min")
    'image', 'images', 'photo', 'video', 'audio', 'bild', 'foto', 'listen',
    'listen\\s*·?\\s*\\d+:\\d+\\s*min(utes)?', '·?\\s*\\d+:\\d+\\s*min(utes)?',
    'order reprints.*', 'today[’\']s paper.*',
    // Relative Zeitangaben aus Autorzeilen ("3 hours ago", "vor 2 Stunden")
    '(\\d+|an?|one)\\s+(seconds?|minutes?|mins?|hours?|hrs?|days?|weeks?)\\s+ago',
    'vor\\s+(\\d+|einer?|einem)\\s+(sekunden?|minuten?|stunden?|tagen?|tag|wochen?)',
    // Sprunglinks und Füllwörter zwischen Autorennamen
    'skip past .{0,40}', 'after .{0,30}promotion', 'skip to .{0,30}', 'zum inhalt springen',
    // Lesezeit und Kommentarzähler ("8 Leseminuten", "5 min read", "1 Kommentar")
    '\\d+\\s*leseminuten?', '(ca\\.\\s*)?\\d+\\s*min(\\.|uten)?\\s*lesezeit', 'lesezeit:?\\s*\\d+\\s*min(\\.|uten)?',
    '\\d+\\s*min(ute)?s?\\s*read', '\\d+\\s*kommentare?', 'kommentare?', 'pro artikel',
    // Abo-Kästen (erscheinen nur ohne Abo)
    'nur für neukunden', 'jederzeit kündigen', '\\d+\\s*wochen\\s*\\d+\\s*%\\s*sparen', 'spiegel plus', 'spiegel\\+',
    'jetzt (weiterlesen|abonnieren|testen|lesen)', 'abo abschließen', 'zum angebot',
    // Werkzeugleisten und Fußzeilen-Reste (FAZ, ZEIT, WSJ, FT, Economist …)
    'zur app', 'zur startseite', 'folgen', 'follow', 'artikelrechte erwerben', 'quelle:.{0,30}artikelrechte erwerben',
    '(schlagworte|themen|tags|topics|stichworte):.{0,200}', 'reuse this content', 'exklusiv für abonnenten',
    'gift article', 'save article', 'save', 'artikel verschenken', 'verschenken', 'merken', 'teilen', 'drucken',
    'vorlesen', 'anhören', 'artikel anhören', 'print this article', 'print', 'e-mail', 'email', 'facebook', 'x', 'linkedin',
  ].join('|') + ')[.:!]?$',
  'i'
);

// Bildquelle als eigener Absatz neben dem Bild ("Reuters", "Getty Images", "AFP via Getty").
const CREDIT_ONLY = new RegExp(
  '^(' + [
    'getty images', 'reuters', 'epa(-efe)?', 'afp', 'dpa', 'ap', 'ap photo', 'pa media', 'pa', 'bloomberg',
    'shutterstock', 'imago( images)?', 'picture[ -]alliance', 'keystone', 'anadolu', 'bbc', 'the guardian',
    'getty', '.{1,50}\\s*/\\s*(getty( images)?|reuters|afp|epa|dpa|ap|imago( images)?|picture[ -]alliance|bloomberg|shutterstock|keystone|nzz|laif|anadolu)',
    '.{1,40} via (getty images|reuters|afp|imago)', '(photo|foto|bild|image)\\s*:\\s*.{1,60}', '©\\s*.{1,60}',
    '.{2,40} for (the new york times|the guardian|the washington post|bloomberg)',
  ].join('|') + ')$',
  'i'
);

// Funktionszeile unter dem Autorennamen ("North America correspondent", "Korrespondentin in Paris").
const ROLE_LINE = /^((senior|chief|deputy|north america|europe|us|uk|international|political|economics|business|technology|science|health|security|diplomatic|world affairs|investigations)\s+)*(correspondent|reporter|editor|columnist|journalist|writer|analyst)$|^(korrespondent(in)?|redakteur(in)?|reporter(in)?|autor(in)?)(\s+(in|für)\s+.{2,30})?$|^(bbc news|reporting from .{2,40})$/i;

// Brotkrumen-Navigation beginnt so.
const BREADCRUMB_START = /^(startseite|home|homepage|news)$/i;

// Längere Eigenwerbung der Zeitungen (beginnt mit diesen Worten).
const PROMO = new RegExp(
  '^(' + [
    'how the times decides', 'times reporters cover', 'learn more about our process',
    'we are having trouble retrieving', 'thank you for your patience while we verify',
    'you have a preview view of this article', 'already a subscriber\\?', 'get the best of the times',
    'sign up for .{0,80}newsletter', 'follow (the )?new york times', 'our coverage of .{0,60} is free',
    'sie haben bereits ein (print-)?abo', 'wöchentlich die digitale ausgabe', 'mit .{0,30} haben sie zugriff auf',
    'unbegrenzter zugang zu allen', 'alle artikel auf .{0,30} lesen',
    // Copyright- und Service-Zeilen
    '©', 'copyright (©|\\d{4}|the )', 'alle rechte vorbehalten', 'all rights reserved',
    '.{0,30}artikel häufiger in ihren suchergebnissen', '.{0,30}bei google bevorzugen',
    'have a confidential tip', 'confidential tip\\?', 'before it[’\']s here, it[’\']s on the bloomberg terminal',
    'contact us:', 'site feedback:', 'write to .{0,80}@', 'our standards:', 'the associated press receives support',
    'when you buy a book using a link', 'dieser artikel gehört zum angebot von', 'hinweis: dieser artikel',
  ].join('|') + ')',
  'i'
);

// Reine Datumszeile ("Nov. 1, 2026", "Updated Nov. 2, 2026, 10:12 a.m. ET", "3. November 2026, 14:05 Uhr").
const DATE_LINE = new RegExp(
  '^((published|updated|veröffentlicht|aktualisiert|stand)[:\\s]+)?' +
  '([a-zäöü]{3,9}\\.?\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}\\.\\s*([a-zäöü]+\\.?|\\d{1,2}\\.)\\s*\\d{4})' +
  '(,?\\s*(um\\s*)?\\d{1,2}[:.]\\d{2}\\s*(a\\.m\\.|p\\.m\\.|am|pm|uhr)?\\s*([a-z]{2,4})?)?' +
  '(\\s*·?\\s*lesezeit:?\\s*\\d+\\s*min(\\.|uten)?)?$',
  'i'
);

// Ab diesen Zwischenüberschriften beginnt der Teil unter dem Artikel (Empfehlungen usw.).
const END_MARKER = new RegExp(
  '^(' + [
    'more in .{1,40}', 'more from .{1,60}', 'editors[’\']? picks', 'trending in the times', 'trending',
    'most popular', 'most read', 'related coverage', 'related articles', 'recommended( for you| stories)?',
    'you may also like', 'read next', 'up next', 'mehr zum thema', 'das könnte sie auch interessieren',
    'weitere artikel', 'meistgelesen', 'empfehlungen', 'site index', 'read \\d+ comments?',
    'passend zum artikel', 'lesen sie auch', 'zum thema', 'mehr aus .{2,30}', 'das könnte sie auch interessieren',
    'diesen artikel weiterlesen mit .{2,30}', 'weiterlesen mit .{2,30}', 'jetzt weiterlesen',
  ].join('|') + ')[:.]?$',
  'i'
);

// ---------- Hilfsfunktionen ----------

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d) ? null : d;
}

function formatDate(value) {
  const d = parseDate(value);
  if (!d) return norm(value).length <= 40 ? norm(value) : '';
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
}

function isoDay(value) {
  const d = parseDate(value) || new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function safeFileName(s) {
  return s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
}

// ---------- Aufräumen des Artikel-HTML ----------

function sanitize(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // Interaktive Grafiken (SVG-Karten/Diagramme) lassen sich nicht drucken – den kleinen
  // Kasten drumherum (Titel, Legende, Quelle) gleich mit entfernen.
  doc.querySelectorAll('svg').forEach((svg) => {
    if (!svg.isConnected) return;
    // Icons (ohne Beschriftung) einfach weg; nur Karten/Diagramme mit Text nehmen den Kasten mit.
    if (!svg.querySelector('text')) { svg.remove(); return; }
    const svgText = norm(svg.textContent).length;
    let box = svg;
    for (let p = svg.parentElement; p && p !== doc.body; p = p.parentElement) {
      const own = norm(p.textContent).length - svgText;
      if (own > 250 || [...p.querySelectorAll('p')].some((x) => norm(x.textContent).length > 150) || p.querySelector('img')) break;
      box = p;
    }
    box.remove();
  });
  doc.querySelectorAll(
    'script, style, link, meta, iframe, frame, object, embed, form, input, button, select, textarea, ' +
    'noscript, template, source, track, audio, canvas, dialog, svg'
  ).forEach((el) => el.remove());

  for (const el of doc.body.querySelectorAll('*')) {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const isUrl = name === 'href' || name === 'src' || name === 'xlink:href' || name === 'action';
      if (name.startsWith('on') || name === 'style' || name === 'class' || name === 'id' ||
          name.startsWith('data-') || name === 'srcset' || name === 'sizes' ||
          (isUrl && /^\s*(javascript|vbscript):/i.test(attr.value))) {
        el.removeAttribute(attr.name);
      }
    }
  }
  doc.querySelectorAll('a[href]').forEach((a) => {
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
  });
  doc.querySelectorAll('img').forEach((img) => {
    if (!img.getAttribute('src')) img.remove();
    else img.setAttribute('loading', 'eager');
  });
  return doc.body;
}

// Hinweis zur Druckausgabe ("A version of this article appears in print on …") herauslösen.
// Er ist oft in viele Einzelteile zerstückelt; wir setzen ihn zusammen und geben ihn
// als eine saubere Zeile zurück (erscheint dann unten bei der Quelle).
function extractPrintNote(root) {
  const START = /^a version of this article appears in print/i;
  let el = [...root.querySelectorAll('p, div, span, section')].find((e) => START.test(norm(e.textContent)));
  if (!el) return extractOtherPrintNote(root);
  while (el.parentElement && el.parentElement !== root && START.test(norm(el.parentElement.textContent))) el = el.parentElement;

  // Text mit Leerzeichen zwischen allen Einzelteilen (die Stücke stehen oft ohne Abstand nebeneinander).
  const spacedText = (node) => {
    const out = [];
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n.nodeValue);
    return norm(out.join(' '));
  };
  const parts = [spacedText(el)];
  const remove = [el];
  let sib = el.nextElementSibling;
  for (let i = 0; sib && i < 15 && !/order reprints|today[’']s paper/i.test(parts.join(' ')); i++) {
    parts.push(spacedText(sib));
    remove.push(sib);
    sib = sib.nextElementSibling;
  }
  remove.forEach((n) => n.remove());

  const text = parts.join(' ')
    .replace(/\s+([,.:;])/g, '$1')
    .replace(/\s*(order reprints|today[’']s paper|subscribe)\s*\|?/gi, ' ')
    .replace(/[\s|]+$/, '')
    .trim();
  const m = text.match(/appears in print on (.+?),\s*Section\s+(\S+?),?\s+Page\s+(\S+?)\s+of the (.+?) edition(?:\s+with the headline:?\s*(.*?))?\.?$/i);
  if (m) {
    const headline = norm(m[5]);
    return `Druckausgabe vom ${formatDate(m[1].replace(/\./g, ''))}, Teil ${m[2]}, Seite ${m[3]} (${m[4]})` + (headline ? `, Überschrift: „${headline}“` : '');
  }
  return text;
}

// Druckausgaben-Hinweise anderer Medien (WSJ, Economist, Atlantic, New Yorker, ZEIT).
const PRINT_PATTERNS = [
  [/^appeared in the (.+?) print edition(?:,? as ['‘"“](.+?)['’"”])?\.?$/i,
    (m) => `Druckausgabe vom ${formatDate(m[1])}` + (m[2] ? `, Überschrift: „${m[2]}“` : '')],
  [/^this article appeared in the (.+?) section of the print edition(?: under the headline ["“'‘](.+?)["”'’])?\.?$/i,
    (m) => `Druckausgabe, Ressort ${m[1]}` + (m[2] ? `, Überschrift: „${m[2]}“` : '')],
  [/^this article appears in the (.+?) (?:print edition|issue)(?: with the headline ["“'‘](.+?)["”'’])?\.?$/i,
    (m) => `Druckausgabe ${m[1]}` + (m[2] ? `, Überschrift: „${m[2]}“` : '')],
  [/^published in the print edition of the (.+?) issue(?:,? with the headline ["“'‘](.+?)["”'’])?\.?$/i,
    (m) => `Druckausgabe vom ${formatDate(m[1])}` + (m[2] ? `, Überschrift: „${m[2]}“` : '')],
  [/^dieser artikel stammt aus der (.+?)\.(?:\s.*)?$/i, (m) => `Druckausgabe: ${m[1]}`],
  [/^ein artikel aus der [«"„“]?(.+?)[»"“”]?$/i, (m) => `Erschienen in: ${m[1]}`],
];

function extractOtherPrintNote(root) {
  for (const el of root.querySelectorAll('p, div, span, em, i')) {
    if (!root.contains(el) || el.querySelector('p, div')) continue;
    const t = norm(el.textContent);
    if (t.length > 400) continue;
    for (const [re, fmt] of PRINT_PATTERNS) {
      const m = t.match(re);
      if (m) {
        // Den äußersten Block entfernen, der nur diesen Hinweis enthält.
        let box = el;
        while (box.parentElement && box.parentElement !== root && norm(box.parentElement.textContent) === t) box = box.parentElement;
        box.remove();
        return fmt(m);
      }
    }
  }
  return '';
}

// Am Artikelende: Autorenkasten ("Andreas Ross – Verantwortlicher Redakteur …") entfernen.
const AUTHOR_BIO = /(redakteur|korrespondent|correspondent|\beditor\b|reporter|\bautor(in)?\b|journalist|columnist|kolumnist|schreibt (für|über)|writes (about|for)|is a .{0,60}(reporter|writer|editor|correspondent|columnist)|ist .{0,60}(redakteur|korrespondent|autor))/i;

function cleanAuthorBox(root, data) {
  const paras = [...root.querySelectorAll('p')].filter((p) => norm(p.textContent).length > 150);
  const lastLong = paras[paras.length - 1];
  if (!lastLong) return;
  const names = new Set(norm(data.byline).toLowerCase().replace(/^(by|von)\s+/, '')
    .split(/\s*(?:,|\band\b|\bund\b|&)\s*/).filter((n) => n.length > 2));
  root.querySelectorAll('p, div, span, li, h2, h3, h4, h5, h6, strong').forEach((el) => {
    if (!root.contains(el) || el.querySelector('p, div, li')) return;
    if (!(lastLong.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) || lastLong.contains(el)) return;
    const t = norm(el.textContent);
    if (!t || t.length > 200) return;
    if (names.has(t.toLowerCase()) || AUTHOR_BIO.test(t)) {
      const fig = el.closest('figure');
      (fig && root.contains(fig) ? fig : el).remove();
    }
  });
  // Porträtfotos direkt nach dem letzten Absatz (ohne Bildunterschrift) gehören zum Autorenkasten.
  root.querySelectorAll('img').forEach((img) => {
    if (!(lastLong.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
    const fig = img.closest('figure');
    if (!(fig && norm(fig.textContent))) (fig || img).remove();
  });
}

// Alles ab einer Zwischenüberschrift wie "More in Technology" oder "Editors’ Picks" abschneiden –
// aber nur, wenn danach kaum noch echter Fließtext kommt (sonst nur die Überschrift entfernen).
function cutTail(root) {
  const candidates = root.querySelectorAll('h2, h3, h4, h5, h6, p, div, span, strong');
  for (let el of candidates) {
    if (!root.contains(el)) continue;
    const t = norm(el.textContent);
    if (t.length > 60 || !END_MARKER.test(t)) continue;
    while (el.parentElement && el.parentElement !== root && norm(el.parentElement.textContent) === t) el = el.parentElement;

    let prose = 0;
    root.querySelectorAll('p').forEach((p) => {
      if (el.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING && !el.contains(p)) {
        const len = norm(p.textContent).length;
        if (len > 120) prose += len;
      }
    });
    if (prose < 400) {
      // Element und alles danach entfernen – auf jeder Ebene bis hoch zum Artikel.
      let node = el;
      while (node && node !== root) {
        while (node.nextSibling) node.nextSibling.remove();
        const parent = node.parentNode;
        if (node === el) node.remove();
        node = parent;
      }
      return;
    }
    // Kasten mitten im Text ("Mehr zum Thema" mit ein paar Links): Überschrift und die
    // direkt folgenden kurzen Link-Zeilen entfernen, der Fließtext danach bleibt.
    let box = el;
    while (box.parentElement && box.parentElement !== root && norm(box.parentElement.textContent).length < 700 &&
      ![...box.parentElement.querySelectorAll('p')].some((p) => norm(p.textContent).length > 150)) box = box.parentElement;
    let sib = box.nextElementSibling;
    for (let i = 0; sib && i < 12; i++) {
      const t = norm(sib.textContent);
      const linky = sib.querySelector('a') || sib.localName === 'a';
      if (t.length > 160 || (!linky && t.length > 40)) break;
      const next = sib.nextElementSibling;
      sib.remove();
      sib = next;
    }
    box.remove();
  }
}

// Bildergalerien mit Empfehlungen: Listen, deren Einträge fast nur aus Bild + Fotocredit bestehen.
function removeGalleries(root) {
  root.querySelectorAll('ul, ol').forEach((list) => {
    if (!root.contains(list)) return;
    const items = [...list.children].filter((c) => c.localName === 'li');
    if (items.length < 2) return;
    const withImg = items.filter((li) => li.querySelector('img')).length;
    const avgText = items.reduce((n, li) => n + norm(li.textContent).length, 0) / items.length;
    if (withImg / items.length >= 0.6 && avgText < 120) list.remove();
  });
}

// Bildunterschrift und Fotocredit trennen ("…svelte.Credit...via Hilsum Family").
function fixCaptions(root) {
  root.querySelectorAll('figcaption').forEach((fc) => {
    const text = norm(fc.textContent);
    const m = text.match(/^(.*?)\s*(?:Credit\s*(?:\.\.\.|…|:)|Photo(?:graph)?:|Foto:|Bild:)\s*(.+)$/i);
    if (!m) return;
    fc.replaceChildren();
    if (m[1]) fc.append(document.createTextNode(m[1] + ' · '));
    const credit = document.createElement('span');
    credit.className = 'credit';
    credit.textContent = 'Foto: ' + m[2];
    fc.append(credit);
  });
}

function removeJunk(root, data) {
  const hasMedia = (el) => el.querySelector('img, picture, video, table');

  root.querySelectorAll('p, div, span, a, li, h2, h3, h4, h5, h6, section, strong, em, time, aside').forEach((el) => {
    if (!root.contains(el) || hasMedia(el)) return;
    const t = norm(el.textContent);
    if (t.length < 120 && JUNK.test(t)) el.remove();
    else if (t.length < 70 && DATE_LINE.test(t)) el.remove();
    else if (t.length < 700 && PROMO.test(t)) el.remove();
  });

  // Kurze Newsletter-Hinweise ("Follow … with our newsletter. Sign up here.").
  root.querySelectorAll('p, div, aside, section').forEach((el) => {
    if (!root.contains(el) || hasMedia(el)) return;
    const t = norm(el.textContent);
    if (t.length < 400 && /newsletter/i.test(t) && /(sign up|subscribe|anmelden|abonnieren|registrieren|eintragen|bestellen)/i.test(t)) el.remove();
  });

  // Autorennamen, die vor dem ersten richtigen Absatz noch einzeln im Text stehen.
  const BYLINE_PREFIX = /^(ein(e)? (kommentar|gastbeitrag|essay|interview|bericht|porträt|leitartikel|analyse|reportage) von|kommentar von|analyse von|von|by)\s+/;
  const names = new Set(norm(data.byline).toLowerCase().replace(BYLINE_PREFIX, '')
    .split(/\s*(?:,|\band\b|\bund\b|&)\s*/).filter((n) => n.length > 2));
  if (names.size) {
    const firstLong = [...root.querySelectorAll('p')].find((p) => norm(p.textContent).length > 100);
    root.querySelectorAll('p, div, span, li').forEach((el) => {
      if (!root.contains(el) || hasMedia(el) || el.querySelector('p, div')) return;
      if (firstLong && !(el.compareDocumentPosition(firstLong) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
      const t = norm(el.textContent).toLowerCase().replace(BYLINE_PREFIX, '');
      if (t.length < 60 && (names.has(t) || ROLE_LINE.test(t))) el.remove();
    });
  }

  // Blöcke, die nur noch aus einem Bindewort bestehen (Trenner zwischen Autorennamen).
  root.querySelectorAll('p, div, li').forEach((el) => {
    if (root.contains(el) && /^(and|und|&|,)$/i.test(norm(el.textContent))) el.remove();
  });

  // Titel, Teaser und Autorzeile stehen schon im Kopf – Dubletten im Text entfernen.
  const lower = (s) => norm(s).toLowerCase();
  const byline = lower(data.byline).replace(/^(by|von)\s+/, '');
  const dupes = new Set([lower(data.title), lower(data.excerpt), byline, 'by ' + byline, 'von ' + byline]);
  dupes.delete('');
  dupes.delete('by ');
  dupes.delete('von ');
  root.querySelectorAll('h1, h2, h3, p, div, span').forEach((el) => {
    if (!root.contains(el) || hasMedia(el)) return;
    const t = lower(el.textContent);
    if (t.length < 400 && dupes.has(t)) el.remove();
  });

  // Leere Hüllen entfernen (von innen nach außen).
  [...root.querySelectorAll('p, div, span, section, figure, li, ul, ol')].reverse().forEach((el) => {
    if (!norm(el.textContent) && !hasMedia(el) && !el.querySelector('hr')) el.remove();
  });

  // Doppelte Bilder (gleiche URL direkt hintereinander) entfernen.
  const seen = new Set();
  root.querySelectorAll('img').forEach((img) => {
    const key = img.getAttribute('src').split('?')[0];
    if (seen.has(key)) {
      const fig = img.closest('figure');
      (fig && !norm(fig.textContent) ? fig : img).remove();
    }
    seen.add(key);
  });
}

// Brotkrumen-Navigation ("Startseite › Politik › International") entfernen.
function removeBreadcrumbs(root) {
  root.querySelectorAll('ul, ol, nav, div').forEach((list) => {
    if (!root.contains(list) || list.querySelector('img, p')) return;
    const items = [...list.children];
    if (items.length < 2 || items.length > 8) return;
    const texts = items.map((i) => norm(i.textContent));
    if (BREADCRUMB_START.test(texts[0]) && texts.every((t) => t.length > 0 && t.length < 45)) list.remove();
  });
}

// Bildquellen, die als eigener kurzer Absatz neben dem Bild stehen, in die Bildunterschrift holen.
function fixCredits(root) {
  root.querySelectorAll('p, span, div').forEach((el) => {
    if (!root.contains(el) || el.querySelector('img, p, div')) return;
    const t = norm(el.textContent);
    if (!t || t.length > 70 || !CREDIT_ONLY.test(t)) return;
    // Nur, wenn ein Bild in der Nähe ist (gleicher Container oder direkter Nachbar).
    const near = (n) => n && (n.localName === 'img' || (n.querySelector && n.querySelector('img')));
    const container = el.closest('figure') || el.parentElement;
    const hasImg = near(el.previousElementSibling) || near(el.nextElementSibling) ||
      (container && container !== root && container.querySelector('img'));
    if (!hasImg) return;
    // Passende Bildunterschrift suchen: im selben <figure> oder direkt danach.
    const fig = el.closest('figure');
    let caption = fig && fig.querySelector('figcaption');
    if (!caption) {
      let n = (container && container !== root ? container : el).nextElementSibling;
      for (let i = 0; n && i < 2 && !caption; i++, n = n.nextElementSibling) {
        caption = n.localName === 'figcaption' ? n : n.querySelector && n.querySelector('figcaption');
      }
    }
    const credit = t.replace(/^(photo|foto|bild|image)\s*:\s*/i, '').replace(/^©\s*/, '');
    if (caption && !/(foto|photo|credit)\s*[:.…]/i.test(caption.textContent)) {
      caption.append(document.createTextNode(' Foto: ' + credit));
    }
    el.remove();
  });
}

// Empfehlungskästen ohne Überschrift: mehrere aufeinanderfolgende Zeilen, die nur aus einem
// Link bestehen (plus kurze Dachzeilen in Großbuchstaben wie "US-MIDTERMS 2026").
function removeLinkClusters(root) {
  const linkOnly = (el) => {
    const t = norm(el.textContent);
    if (!t || t.length > 140 || el.querySelector('img')) return false;
    const linkText = [...el.querySelectorAll('a')].reduce((n, a) => n + norm(a.textContent).length, 0);
    return linkText / t.length > 0.8;
  };
  const kicker = (el) => {
    const t = norm(el.textContent);
    if (!t || t.length > 40) return false;
    const letters = t.replace(/[^A-Za-zÄÖÜäöüß]/g, '');
    return letters.length > 0 && letters.replace(/[^A-ZÄÖÜ]/g, '').length / letters.length > 0.7;
  };
  const parents = new Set([...root.querySelectorAll('p, li')].map((p) => p.parentElement));
  for (const parent of parents) {
    if (!parent || !root.contains(parent)) continue;
    const kids = [...parent.children];
    let run = [];
    const flush = () => {
      if (run.filter(linkOnly).length >= 2) run.forEach((k) => k.remove());
      run = [];
    };
    for (const k of kids) {
      if (/^(p|li|div|h3|h4|span)$/.test(k.localName) && (linkOnly(k) || kicker(k))) run.push(k);
      else flush();
    }
    flush();
    // Liste, die danach leer ist, mit entfernen.
    if ((parent.localName === 'ul' || parent.localName === 'ol') && !parent.children.length) parent.remove();
  }
}

// Alle Schritte in der richtigen Reihenfolge. Gibt den bereinigten <body> zurück.
function cleanArticle(data) {
  const body = sanitize(data.content);
  data.printNote = extractPrintNote(body);
  cutTail(body);
  removeGalleries(body);
  removeBreadcrumbs(body);
  removeLinkClusters(body);
  fixCredits(body);
  removeJunk(body, data);
  cleanAuthorBox(body, data);
  fixCaptions(body);
  // Was durch die Schritte leer geworden ist, zum Schluss entfernen.
  [...body.querySelectorAll('p, div, span, section, figure, li, ul, ol, strong, em, a')].reverse().forEach((el) => {
    if (!norm(el.textContent) && !el.querySelector('img, picture, video, table, hr, br')) el.remove();
  });
  return body;
}
