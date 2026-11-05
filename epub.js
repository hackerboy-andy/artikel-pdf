'use strict';

// Baut aus dem angezeigten Artikel ein EPUB 3 (mit EPUB-2-Inhaltsverzeichnis
// für ältere Reader). Funktioniert mit Kindle (Send to Kindle), tolino,
// reMarkable, Kobo, Apple Books usw.

const EpubBuilder = (() => {
  const XHTML_NS = 'http://www.w3.org/1999/xhtml';

  const ALLOWED = new Set([
    'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'figure', 'figcaption',
    'img', 'a', 'em', 'i', 'strong', 'b', 'u', 's', 'sub', 'sup', 'br', 'hr', 'table', 'thead', 'tbody',
    'tfoot', 'tr', 'td', 'th', 'caption', 'pre', 'code', 'span', 'div', 'section', 'small', 'cite', 'q',
    'abbr', 'dl', 'dt', 'dd', 'mark', 'time',
  ]);
  const KEEP_ATTRS = {
    a: ['href', 'title'], img: ['src', 'alt', 'style'], td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan'],
    ol: ['start'], h2: ['id'], h3: ['id'], p: ['class'], figure: ['class'],
  };

  const CSS = `
body { margin: 0 4%; font-family: serif; line-height: 1.5; }
p { margin: 0 0 0.7em; text-align: justify; text-indent: 0; }
h1 { font-size: 1.7em; line-height: 1.15; margin: 0.2em 0 0.4em; text-align: left; }
h2 { font-size: 1.25em; margin: 1.3em 0 0.4em; page-break-after: avoid; }
h3 { font-size: 1.1em; margin: 1.1em 0 0.3em; page-break-after: avoid; }
.site { font-family: sans-serif; font-size: 0.75em; color: #666; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 0.6em; }
.dek { font-style: italic; font-size: 1.1em; color: #333; text-align: left; }
.meta { font-family: sans-serif; font-size: 0.75em; color: #666; margin-bottom: 1.4em; text-align: left; }
figure { margin: 1em 0; page-break-inside: avoid; }
img { display: block; max-width: 100%; height: auto; margin: 0 auto; }
figcaption { font-family: sans-serif; font-size: 0.75em; color: #666; margin-top: 0.4em; text-align: left; }
blockquote { margin: 1em 0 1em 1em; font-style: italic; }
p.front { text-align: center; font-family: sans-serif; font-size: 0.8em; color: #555; }
figure.formula { margin: 0.5em 0; text-align: center; }
figure.formula img { display: inline-block; }
p.ref { font-size: 0.85em; text-align: left; margin-left: 1.5em; text-indent: -1.5em; }
p.footnote { font-size: 0.8em; text-align: left; }
.source { font-family: sans-serif; font-size: 0.7em; color: #666; border-top: 1px solid #ccc; margin-top: 2em; padding-top: 0.5em; text-align: left; word-wrap: break-word; }
`.trim();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  const stripCtl = (s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '');
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

  function isoDate(value) {
    const d = value ? new Date(value) : null;
    return d && !isNaN(d) ? d.toISOString().slice(0, 10) : '';
  }

  // ---------- Bilder ----------

  async function loadImage(src) {
    const res = await fetch(src, { credentials: 'omit' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();
    const type = (blob.type || '').toLowerCase();
    if (/^image\/(jpeg|png|gif)$/.test(type) && blob.size <= 900000) {
      const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
      return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: type, ext };
    }
    // Zu groß oder ein Format, das nicht jeder Reader kann (WebP, AVIF, SVG): als JPEG neu kodieren.
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const w = img.naturalWidth || 1200;
      const h = img.naturalHeight || 800;
      const scale = Math.min(1, 1400 / w);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
      return { bytes: new Uint8Array(await out.arrayBuffer()), mime: 'image/jpeg', ext: 'jpg' };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // ---------- Cover ----------

  function wrapLines(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  async function makeCover(data, dateText) {
    const W = 1200, H = 1600, M = 110;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(M, 150, W - 2 * M, 6);
    ctx.fillRect(M, H - 260, W - 2 * M, 3);

    ctx.fillStyle = '#1b1b1b';
    ctx.font = '600 42px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(data.siteName || '').toUpperCase().slice(0, 40), M, 125);

    const title = norm(data.title);
    let size = 104;
    let lines;
    do {
      ctx.font = `700 ${size}px Georgia, Cambria, serif`;
      lines = wrapLines(ctx, title, W - 2 * M);
      size -= 6;
    } while (lines.length * size * 1.18 > 900 && size > 40);
    size += 6;
    let y = 290 + size;
    for (const l of lines) { ctx.fillText(l, M, y); y += size * 1.18; }

    ctx.fillStyle = '#555';
    ctx.font = '400 40px "Segoe UI", system-ui, sans-serif';
    const by = norm(data.byline).replace(/^(by|von)\s+/i, '');
    if (by) ctx.fillText(by.slice(0, 60), M, H - 190);
    if (dateText) ctx.fillText(dateText, M, H - 130);

    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
    return new Uint8Array(await blob.arrayBuffer());
  }

  // ---------- Inhalt aufbereiten ----------

  function cleanTree(root) {
    const all = [...root.querySelectorAll('*')].reverse();
    for (const el of all) {
      const tag = el.localName;
      if (!ALLOWED.has(tag)) {
        el.replaceWith(...el.childNodes);
        continue;
      }
      const keep = KEEP_ATTRS[tag] || [];
      for (const attr of [...el.attributes]) {
        if (!keep.includes(attr.name)) el.removeAttribute(attr.name);
      }
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) n.nodeValue = stripCtl(n.nodeValue);
  }

  /**
   * @param {object} data  Artikeldaten (aus extract.js)
   * @param {object} opts  { images: boolean, embedImages: boolean, dateText, metaText, dekText }
   */
  async function build(data, opts) {
    const lang = (data.lang || 'en').split(/[\s,]/)[0];
    const content = document.querySelector('#body').cloneNode(true);
    const hero = document.querySelector('#hero');
    if (!hero.hidden && hero.firstChild) content.prepend(hero.cloneNode(true));

    // Abschnitts-IDs für das Inhaltsverzeichnis.
    const sections = [];
    content.querySelectorAll('h2, h3').forEach((h, i) => {
      h.id = 's' + (i + 1);
      if (norm(h.textContent)) sections.push({ id: h.id, title: norm(h.textContent) });
    });

    cleanTree(content);

    // Bilder einbetten (oder entfernen).
    const files = [];
    const manifestImages = [];
    const cache = new Map();
    let imageErrors = 0;
    for (const img of [...content.querySelectorAll('img')]) {
      const src = img.getAttribute('src');
      let entry = null;
      if (opts.images && opts.embedImages && src && /^https?:|^file:|^blob:/.test(src)) {
        if (cache.has(src)) entry = cache.get(src);
        else {
          try {
            const loaded = await loadImage(src);
            const n = manifestImages.length + 1;
            entry = { href: `images/img${n}.${loaded.ext}`, id: `img${n}`, ...loaded };
            files.push({ name: 'OEBPS/' + entry.href, data: entry.bytes, store: true });
            manifestImages.push(entry);
          } catch (_) {
            imageErrors++;
          }
          cache.set(src, entry);
        }
      }
      if (entry) {
        img.setAttribute('src', entry.href);
        if (!img.hasAttribute('alt')) img.setAttribute('alt', '');
      } else {
        const fig = img.closest('figure');
        if (fig && !norm(fig.textContent)) fig.remove(); else img.remove();
      }
    }

    // XHTML-Dokument zusammensetzen.
    const xdoc = document.implementation.createDocument(XHTML_NS, 'html', null);
    const html = xdoc.documentElement;
    html.setAttribute('lang', lang);
    html.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:lang', lang);
    const head = xdoc.createElementNS(XHTML_NS, 'head');
    const titleEl = xdoc.createElementNS(XHTML_NS, 'title');
    titleEl.textContent = stripCtl(norm(data.title));
    const link = xdoc.createElementNS(XHTML_NS, 'link');
    link.setAttribute('rel', 'stylesheet');
    link.setAttribute('type', 'text/css');
    link.setAttribute('href', 'style.css');
    head.append(titleEl, link);

    const body = xdoc.createElementNS(XHTML_NS, 'body');
    const add = (tag, cls, text) => {
      if (!text) return;
      const el = xdoc.createElementNS(XHTML_NS, tag);
      if (cls) el.setAttribute('class', cls);
      el.textContent = stripCtl(text);
      body.append(el);
    };
    add('p', 'site', [data.siteName, data.section].filter(Boolean).join(' · '));
    add('h1', '', norm(data.title));
    add('p', 'dek', opts.dekText);
    add('p', 'meta', opts.metaText);
    const wrapper = xdoc.createElementNS(XHTML_NS, 'div');
    wrapper.append(...[...content.childNodes].map((n) => xdoc.importNode(n, true)));
    body.append(wrapper);
    const src = xdoc.createElementNS(XHTML_NS, 'p');
    src.setAttribute('class', 'source');
    src.append(xdoc.createTextNode(`Quelle: ${data.siteName}${opts.dateText ? ', ' + opts.dateText : ''} – `));
    const a = xdoc.createElementNS(XHTML_NS, 'a');
    a.setAttribute('href', data.url);
    a.textContent = data.url;
    src.append(a);
    if (data.printNote) {
      src.append(xdoc.createElementNS(XHTML_NS, 'br'), xdoc.createTextNode(stripCtl(data.printNote)));
    }
    body.append(src);
    html.append(head, body);

    const articleXhtml = '<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n' +
      new XMLSerializer().serializeToString(xdoc);

    // Navigation (EPUB 3) und toc.ncx (EPUB 2).
    const title = esc(stripCtl(norm(data.title)));
    const navItems = sections.map((s) => `<li><a href="article.xhtml#${s.id}">${esc(s.title)}</a></li>`).join('');
    const navXhtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${esc(lang)}" xml:lang="${esc(lang)}">
<head><title>${title}</title></head>
<body><nav epub:type="toc" id="toc"><h1>Inhalt</h1><ol><li><a href="article.xhtml">${title}</a>${navItems ? '<ol>' + navItems + '</ol>' : ''}</li></ol></nav></body>
</html>`;

    const uid = 'urn:uuid:' + (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
    const navPoints = [{ id: '', title: norm(data.title) }, ...sections]
      .map((s, i) => `<navPoint id="np${i + 1}" playOrder="${i + 1}"><navLabel><text>${esc(s.title)}</text></navLabel><content src="article.xhtml${s.id ? '#' + s.id : ''}"/></navPoint>`)
      .join('\n    ');
    const ncx = `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head><meta name="dtb:uid" content="${uid}"/><meta name="dtb:depth" content="1"/></head>
  <docTitle><text>${title}</text></docTitle>
  <navMap>
    ${navPoints}
  </navMap>
</ncx>`;

    const cover = await makeCover(data, opts.dateText);
    const modified = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const byline = norm(data.byline).replace(/^(by|von)\s+/i, '');
    const pubDate = isoDate(data.published);
    const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="${esc(lang)}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">${uid}</dc:identifier>
    <dc:title>${title}</dc:title>
    <dc:language>${esc(lang)}</dc:language>
    ${byline ? `<dc:creator>${esc(byline)}</dc:creator>` : ''}
    <dc:publisher>${esc(data.siteName)}</dc:publisher>
    ${pubDate ? `<dc:date>${pubDate}</dc:date>` : ''}
    <dc:source>${esc(data.url)}</dc:source>
    ${data.excerpt ? `<dc:description>${esc(stripCtl(norm(data.excerpt)))}</dc:description>` : ''}
    <meta property="dcterms:modified">${modified}</meta>
    <meta name="cover" content="cover-image"/>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="css" href="style.css" media-type="text/css"/>
    <item id="cover-image" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>
    <item id="article" href="article.xhtml" media-type="application/xhtml+xml"/>
    ${manifestImages.map((m) => `<item id="${m.id}" href="${m.href}" media-type="${m.mime}"/>`).join('\n    ')}
  </manifest>
  <spine toc="ncx">
    <itemref idref="article"/>
  </spine>
</package>`;

    const container = `<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;

    const blob = await MiniZip.build([
      { name: 'mimetype', data: 'application/epub+zip', store: true },
      { name: 'META-INF/container.xml', data: container },
      { name: 'OEBPS/content.opf', data: opf },
      { name: 'OEBPS/nav.xhtml', data: navXhtml },
      { name: 'OEBPS/toc.ncx', data: ncx },
      { name: 'OEBPS/style.css', data: CSS },
      { name: 'OEBPS/article.xhtml', data: articleXhtml },
      { name: 'OEBPS/images/cover.jpg', data: cover, store: true },
      ...files,
    ], 'application/epub+zip');

    return { blob, imageCount: manifestImages.length, imageErrors };
  }

  return { build };
})();
