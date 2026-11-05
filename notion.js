'use strict';

// Speichert den Artikel als Notion-Seite – entweder als Unterseite einer Seite
// oder als neuer Eintrag in einer Datenbank. Der Text wird in echte Notion-Blöcke
// umgewandelt (Absätze, Überschriften, Zitate, Listen, Bilder).

const NotionExport = (() => {
  const API = 'https://api.notion.com/v1';
  const VERSION = '2022-06-28';
  const MAX_TEXT = 1900; // Notion erlaubt max. 2000 Zeichen pro Textstück
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

  // Akzeptiert eine reine ID oder einen kompletten Notion-Link.
  function parseId(input) {
    const m = String(input || '').replace(/-/g, '').match(/[0-9a-f]{32}/i);
    if (!m) return '';
    const h = m[0].toLowerCase();
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  async function call(token, method, path, body) {
    const res = await fetch(API + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        'Notion-Version': VERSION,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(json.message || `Notion antwortet mit ${res.status}`);
      err.status = res.status;
      err.code = json.code;
      throw err;
    }
    return json;
  }

  // ---------- HTML → Notion Rich Text ----------

  function richText(node) {
    const out = collect(node, {}, null, []);
    // Leerzeichen am Anfang/Ende glätten, leere Stücke weg.
    if (out.length) {
      out[0].text.content = out[0].text.content.replace(/^\s+/, '');
      out[out.length - 1].text.content = out[out.length - 1].text.content.replace(/\s+$/, '');
    }
    return out.filter((r) => r.text.content).slice(0, 100);
  }

  function collect(node, ann, href, out) {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        let text = child.nodeValue.replace(/\s+/g, ' ');
        if (!text) continue;
        while (text.length) {
          const piece = text.slice(0, MAX_TEXT);
          text = text.slice(MAX_TEXT);
          out.push({
            type: 'text',
            text: { content: piece, link: href ? { url: href } : null },
            annotations: { bold: !!ann.bold, italic: !!ann.italic, strikethrough: !!ann.strike, underline: !!ann.underline, code: !!ann.code, color: 'default' },
          });
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.localName;
        if (tag === 'br') { out.push({ type: 'text', text: { content: '\n' } }); continue; }
        if (tag === 'img') continue;
        const next = { ...ann };
        if (tag === 'strong' || tag === 'b') next.bold = true;
        if (tag === 'em' || tag === 'i' || tag === 'cite') next.italic = true;
        if (tag === 's' || tag === 'del') next.strike = true;
        if (tag === 'u') next.underline = true;
        if (tag === 'code') next.code = true;
        let link = href;
        if (tag === 'a' && /^https?:/i.test(child.getAttribute('href') || '')) link = child.getAttribute('href');
        collect(child, next, link, out);
      }
    }
    return out;
  }

  const textBlock = (type, rt) => ({ object: 'block', type, [type]: { rich_text: rt } });

  function imageBlock(img, captionNode) {
    const src = img.getAttribute('src') || '';
    if (!/^https:/i.test(src)) return null;
    return {
      object: 'block',
      type: 'image',
      image: { type: 'external', external: { url: src }, caption: captionNode ? richText(captionNode) : [] },
    };
  }

  function toBlocks(root, blocks = []) {
    for (const el of root.children) {
      const tag = el.localName;
      if (/^h[1-6]$/.test(tag)) {
        const rt = richText(el);
        if (rt.length) blocks.push(textBlock(tag === 'h1' || tag === 'h2' ? 'heading_2' : 'heading_3', rt));
      } else if (tag === 'p') {
        el.querySelectorAll('img').forEach((img) => { const b = imageBlock(img); if (b) blocks.push(b); });
        const rt = richText(el);
        if (rt.length) blocks.push(textBlock('paragraph', rt));
      } else if (tag === 'blockquote') {
        const rt = richText(el);
        if (rt.length) blocks.push(textBlock('quote', rt));
      } else if (tag === 'ul' || tag === 'ol') {
        const type = tag === 'ul' ? 'bulleted_list_item' : 'numbered_list_item';
        for (const li of el.children) {
          const rt = richText(li);
          if (rt.length) blocks.push(textBlock(type, rt));
        }
      } else if (tag === 'figure' || tag === 'picture') {
        const img = el.querySelector('img');
        const b = img && imageBlock(img, el.querySelector('figcaption'));
        if (b) blocks.push(b);
      } else if (tag === 'img') {
        const b = imageBlock(el);
        if (b) blocks.push(b);
      } else if (tag === 'hr') {
        blocks.push({ object: 'block', type: 'divider', divider: {} });
      } else if (tag === 'pre') {
        blocks.push({ object: 'block', type: 'code', code: { language: 'plain text', rich_text: richText(el) } });
      } else if (el.children.length) {
        toBlocks(el, blocks); // div, section, table usw.: Inhalt übernehmen
      } else {
        const rt = richText(el);
        if (rt.length) blocks.push(textBlock('paragraph', rt));
      }
    }
    return blocks;
  }

  // ---------- Speichern ----------

  async function save(data, { token, target, metaText }) {
    const id = parseId(target);
    if (!token) throw new Error('Kein Notion-Token hinterlegt. Bitte in den Einstellungen eintragen.');
    if (!id) throw new Error('Keine gültige Notion-Seite oder -Datenbank in den Einstellungen.');

    const title = norm(data.title).slice(0, 1900);
    const header = [];
    if (metaText) header.push(textBlock('paragraph', [{ type: 'text', text: { content: metaText }, annotations: { italic: true, color: 'gray' } }]));
    header.push({ object: 'block', type: 'bookmark', bookmark: { url: data.url } });
    const hero = document.querySelector('#hero');
    const heroImg = !hero.hidden && hero.querySelector('img');
    if (heroImg) { const b = imageBlock(heroImg); if (b) header.push(b); }

    const blocks = [...header, ...toBlocks(document.querySelector('#body'))];
    if (data.printNote) {
      blocks.push({ object: 'block', type: 'divider', divider: {} });
      blocks.push(textBlock('paragraph', [{ type: 'text', text: { content: data.printNote.slice(0, 1900) }, annotations: { italic: true, color: 'gray' } }]));
    }

    // Ziel ist eine Datenbank oder eine Seite?
    let parent;
    let properties;
    try {
      const db = await call(token, 'GET', `/databases/${id}`);
      const props = db.properties || {};
      const find = (type) => Object.keys(props).find((k) => props[k].type === type);
      properties = { [find('title') || 'Name']: { title: [{ type: 'text', text: { content: title } }] } };
      const urlProp = find('url');
      if (urlProp) properties[urlProp] = { url: data.url };
      const dateProp = find('date');
      const d = data.published && new Date(data.published);
      if (dateProp && d && !isNaN(d)) properties[dateProp] = { date: { start: d.toISOString().slice(0, 10) } };
      parent = { database_id: id };
    } catch (err) {
      if (err.status === 401) throw new Error('Notion lehnt den Token ab. Bitte in den Einstellungen prüfen.');
      parent = { page_id: id };
      properties = { title: { title: [{ type: 'text', text: { content: title } }] } };
    }

    let page;
    try {
      page = await call(token, 'POST', '/pages', { parent, properties, children: blocks.slice(0, 100) });
    } catch (err) {
      if (err.status === 404) {
        throw new Error('Notion findet das Ziel nicht. Ist die Seite/Datenbank mit deiner Integration geteilt („Verbindungen“ → Integration hinzufügen)?');
      }
      throw err;
    }
    for (let i = 100; i < blocks.length; i += 100) {
      await call(token, 'PATCH', `/blocks/${page.id}/children`, { children: blocks.slice(i, i + 100) });
    }
    return page.url;
  }

  return { save, parseId, toBlocks };
})();
