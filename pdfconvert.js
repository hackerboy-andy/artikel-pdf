// PDF → fließender Text (HTML) für E-Reader.
// Liest ein PDF mit PDF.js und setzt den Text neu: Spalten in Lesereihenfolge,
// Überschriften, Absätze, Silbentrennung zusammengefügt, Kopf-/Fußzeilen und
// Seitenzahlen entfernt. Abbildungen, Tabellen und abgesetzte Formeln werden als
// scharfe Bildausschnitte übernommen (umbrochen wären sie unlesbar).

import * as pdfjsLib from './lib/pdfjs/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./lib/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

const OPS = pdfjsLib.OPS;
const MATH_FONT = /(CMMI|CMSY|CMEX|CMBSY|MSBM|MSAM|Math|Symbol|STIX|esint|rsfs|eufm|wasy|LMMath|Cambria-?Math)/i;
const MATH_CHARS = /[∑∫∏√∞≤≥≠≈±×÷∂∇∈∉⊂⊆∪∩∀∃→←↔⇒⇔αβγδεζηθλμνξπρστφχψωΓΔΘΛΞΠΣΦΨΩ∥⊥⟨⟩‖]/g;
const CAPTION = /^(fig(ure)?\.?|abb(ildung)?\.?|abb\.|table|tab\.?|tabelle|algorithm|algorithmus|listing)\s*([0-9]+|[IVX]+)[a-z]?\s*[.:|–—]/i;
const TABLE_CAPTION = /^(table|tab\.?|tabelle)\s/i;
const REF_HEADING = /^((\d+|[IVX]+)\.?\s+)?(references|bibliography|literatur(verzeichnis)?|quellen(verzeichnis)?|works cited|literature cited)$/i;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
const median = (arr) => {
  if (!arr.length) return 0;
  const a = [...arr].sort((x, y) => x - y);
  return a[Math.floor(a.length / 2)];
};

// ---------- 1. Seiten lesen ----------

async function readPage(page) {
  const vp = page.getViewport({ scale: 1 });
  const W = vp.width;
  const H = vp.height;
  const opList = await page.getOperatorList();
  const tc = await page.getTextContent();

  // Schriftnamen (für fett / Formel-Schriften)
  const fontInfo = {};
  for (const item of tc.items) {
    if (!item.fontName || fontInfo[item.fontName]) continue;
    let name = '';
    let bold = false;
    let italic = false;
    try {
      const f = page.commonObjs.get(item.fontName);
      name = (f && (f.name || f.loadedName)) || '';
      bold = !!(f && (f.bold || f.black));
      italic = !!(f && f.italic);
    } catch (_) { /* Schrift nicht geladen */ }
    if (/bold|black|heavy|semibold|demi|medi/i.test(name)) bold = true;
    if (/italic|oblique/i.test(name)) italic = true;
    fontInfo[item.fontName] = { name, bold, italic, math: MATH_FONT.test(name) };
  }

  // Textstücke in Seitenkoordinaten (y von oben)
  const items = [];
  for (const it of tc.items) {
    if (!it.str || !it.transform) continue;
    const [a, b, c, d, e, f] = it.transform;
    if (Math.abs(b) > 0.01 || Math.abs(c) > 0.01) continue; // gedrehter Text (Wasserzeichen, arXiv-Stempel)
    const size = Math.abs(d) || Math.hypot(c, d);
    if (size < 3) continue;
    const fi = fontInfo[it.fontName] || {};
    items.push({
      str: it.str, x: e, y: H - f, w: it.width || it.str.length * size * 0.5, size,
      bold: fi.bold, italic: fi.italic, math: fi.math,
    });
  }

  // Bilder (Rastergrafiken) mit ihrer Position – über die Transformationsmatrix
  const images = [];
  let ctm = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
  ];
  for (let i = 0; i < opList.fnArray.length; i++) {
    const fn = opList.fnArray[i];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
    else if (fn === OPS.transform) ctm = mul(ctm, opList.argsArray[i]);
    else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageMaskXObject) {
      const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => [ctm[0] * u + ctm[2] * v + ctm[4], ctm[1] * u + ctm[3] * v + ctm[5]]);
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => H - p[1]);
      const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      if (box.x1 - box.x0 > 40 && box.y1 - box.y0 > 30) images.push(box);
    }
  }

  // Spaltenzwischenraum suchen: senkrechter Streifen in der Seitenmitte, den (fast) kein Text kreuzt.
  let gutter = null;
  // Nur Text in der häufigsten Schriftgröße zählt (Beschriftungen in Abbildungen stören sonst).
  const sizeWeight = new Map();
  for (const it of items) { const k = Math.round(it.size); sizeWeight.set(k, (sizeWeight.get(k) || 0) + it.str.length); }
  const pageBody = [...sizeWeight.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
  // Wörter einer Zeile zu durchgehenden Abschnitten zusammenfassen – manche PDFs (z. B. aus
  // Browsern) speichern jedes Wort einzeln, dann wäre "kreuzt die Mitte" Zufall.
  const bodyItems = items.filter((it) => it.size >= pageBody * 0.9 && it.size <= pageBody * 1.3)
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const textItems = [];
  for (const it of bodyItems) {
    const run = textItems.find((r) => Math.abs(r.y - it.y) < it.size * 0.4 && it.x >= r.x + r.w - 1 && it.x - (r.x + r.w) < it.size * 0.9);
    if (run) { run.w = it.x + it.w - run.x; run.str += it.str; } else textItems.push({ x: it.x, y: it.y, w: it.w, size: it.size, str: it.str });
  }
  if (textItems.length > 20) {
    const crossingAt = (x) => textItems.filter((it) => it.x < x - 1 && it.x + it.w > x + 1).length;
    let best = null;
    for (let x = Math.round(W * 0.38); x <= Math.round(W * 0.62); x += 1) {
      const crossing = crossingAt(x);
      if (!best || crossing < best.crossing) best = { x, crossing };
    }
    // Mitte des freien Streifens bestimmen
    let a = best.x;
    let b = best.x;
    const free = (x) => crossingAt(x) <= best.crossing;
    while (a > W * 0.3 && free(a - 1)) a--;
    while (b < W * 0.7 && free(b + 1)) b++;
    const mid = (a + b) / 2;
    const left = textItems.filter((it) => it.x + it.w <= mid).length;
    const right = textItems.filter((it) => it.x >= mid).length;
    const colDensity = Math.min(
      Math.max(...[0.18, 0.23, 0.28, 0.33].map((f) => crossingAt(W * f))),
      Math.max(...[0.67, 0.72, 0.77, 0.82].map((f) => crossingAt(W * f))),
    );
    if (best.crossing * 3 < colDensity && left > textItems.length * 0.2 && right > textItems.length * 0.2) gutter = mid;
  }

  return { W, H, items, images, page, gutter };
}

// ---------- 2. Zeilen bilden ----------

function buildLines(p, pageNo) {
  const items = [...p.items].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows = [];
  for (const it of items) {
    // Hoch-/tiefgestellte Zeichen (kleiner, leicht versetzt) gehören zur Zeile daneben.
    const row = rows.find((r) => {
      const small = it.size < r.size * 0.85 || r.size < it.size * 0.85;
      const near = r.items.some((o) => it.x <= o.x + o.w + o.size * 1.5 && it.x + it.w >= o.x - o.size * 1.5);
      return Math.abs(r.y - it.y) < Math.max(r.size, it.size) * (small && near ? 0.75 : 0.45);
    });
    if (row) {
      row.items.push(it);
      // Grundlinie und Größe der Zeile richten sich nach dem normalen (größten) Text.
      if (it.size > row.size) { row.size = it.size; row.y = it.y; }
    } else rows.push({ y: it.y, size: it.size, items: [it] });
  }
  const lines = [];
  for (const row of rows) {
    const its = row.items.sort((a, b) => a.x - b.x);
    let seg = [];
    const flush = () => {
      if (!seg.length) return;
      let text = '';
      let prevEnd = null;
      let mathChars = 0;
      let boldChars = 0;
      let chars = 0;
      const sizes = [];
      for (const it of seg) {
        if (prevEnd !== null && it.x - prevEnd > it.size * 0.18 && !/\s$/.test(text) && !/^\s/.test(it.str)) text += ' ';
        text += it.str;
        prevEnd = it.x + it.w;
        const n = it.str.trim().length;
        chars += n;
        if (it.math) mathChars += n;
        if (it.bold) boldChars += n;
        sizes.push(...Array(Math.max(1, n)).fill(it.size)); // nach Textmenge gewichtet
      }
      text = norm(text);
      if (text) {
        const symbolHits = (text.match(MATH_CHARS) || []).length;
        lines.push({
          page: pageNo, text, x0: seg[0].x, x1: prevEnd, y: row.y,
          top: row.y - row.size * 0.85, bottom: row.y + row.size * 0.25,
          size: median(sizes), bold: chars > 0 && boldChars / chars > 0.6,
          mathRatio: chars ? Math.max(mathChars / chars, symbolHits / Math.max(chars, 1) * 3) : 0,
        });
      }
      seg = [];
    };
    for (const it of its) {
      const last = seg[seg.length - 1];
      const gap = last ? it.x - (last.x + last.w) : 0;
      const crossesGutter = p.gutter && last && last.x + last.w <= p.gutter + 1 && it.x >= p.gutter - 1 && gap > it.size * 0.7;
      if (last && (gap > Math.max(it.size, last.size) * 1.8 || crossesGutter)) flush();
      seg.push(it);
    }
    flush();
  }
  return lines;
}

// ---------- 3. Spalten und Lesereihenfolge ----------

function orderLines(lines, W, pageGutter) {
  const twoCol = !!pageGutter;
  const gutter = pageGutter || W / 2;
  for (const l of lines) {
    if (!twoCol) l.col = 0;
    else if (l.x1 <= gutter + 4) l.col = 0;
    else if (l.x0 >= gutter - 4) l.col = 1;
    else l.col = 2; // über beide Spalten
  }
  const sorted = [...lines].sort((a, b) => a.y - b.y || a.x0 - b.x0);
  if (!twoCol) return { ordered: sorted, twoCol, gutter };
  const out = [];
  let left = [];
  let right = [];
  const flush = () => { out.push(...left, ...right); left = []; right = []; };
  for (const l of sorted) {
    if (l.col === 2) { flush(); out.push(l); } else (l.col === 0 ? left : right).push(l);
  }
  flush();
  return { ordered: out, twoCol, gutter };
}

// ---------- 4. Kopf- und Fußzeilen erkennen ----------

function markRunningHeads(pages) {
  const count = new Map();
  const key = (l) => l.text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ');
  for (const p of pages) {
    const seen = new Set();
    for (const l of p.lines) {
      if (l.y > p.H * 0.1 && l.y < p.H * 0.9) continue;
      const k = key(l);
      if (!seen.has(k)) { seen.add(k); count.set(k, (count.get(k) || 0) + 1); }
    }
  }
  const minPages = Math.max(2, Math.ceil(pages.length * 0.3));
  for (const p of pages) {
    for (const l of p.lines) {
      const inBand = l.y < p.H * 0.1 || l.y > p.H * 0.9;
      if (!inBand) continue;
      if ((pages.length > 1 && count.get(key(l)) >= minPages) || /^([-–—]\s*)?(page\s+|seite\s+)?\d{1,4}(\s*(of|von|\/)\s*\d{1,4})?(\s*[-–—])?$/i.test(l.text)) {
        l.drop = true;
      }
    }
  }
}

// ---------- 5. Abbildungen, Tabellen, Formeln als Bildbereiche ----------

function colBounds(p, col) {
  if (!p.twoCol || col === 2) return [p.margin.x0, p.margin.x1];
  return col === 0 ? [p.margin.x0, p.gutter] : [p.gutter, p.margin.x1];
}

function findRegions(p, body) {
  const regions = [];
  const lines = p.ordered.filter((l) => !l.drop);
  const isBody = (l) => Math.abs(l.size - body.size) < body.size * 0.12 && l.mathRatio < 0.3 &&
    (l.x1 - l.x0) > (p.twoCol && l.col !== 2 ? (p.gutter - p.margin.x0) * 0.6 : (p.margin.x1 - p.margin.x0) * 0.45);

  for (const cap of lines) {
    if (cap.used || !CAPTION.test(cap.text)) continue;
    // Bildunterschrift-Block: diese und direkt folgende Zeilen gleicher Größe
    const capLines = [cap];
    let idx = lines.indexOf(cap);
    for (let j = idx + 1; j < lines.length; j++) {
      const n = lines[j];
      const prev = capLines[capLines.length - 1];
      if (n.col !== cap.col || Math.abs(n.size - cap.size) > 0.6 || n.y - prev.y > cap.size * 1.8 || CAPTION.test(n.text)) break;
      capLines.push(n);
    }
    const isTable = TABLE_CAPTION.test(cap.text);
    const lastCap = capLines[capLines.length - 1];
    // Geometrisch suchen: Zeilen oberhalb/unterhalb, die horizontal im Bereich der Unterschrift liegen.
    const [cx0, cx1] = colBounds(p, cap.col);
    const overlaps = (l) => l.x1 > cx0 + 2 && l.x0 < cx1 - 2 && !capLines.includes(l);
    const prose = (l) => {
      if (!isBody(l)) return false;
      const words = l.text.match(/[A-Za-zÄÖÜäöüß]{3,}/g) || [];
      const lower = words.filter((w) => /^[a-zäöüß]/.test(w)).length;
      return words.length >= 5 && lower / words.length >= 0.5 && (l.text.match(/\d/g) || []).length / l.text.length < 0.2;
    };
    const headingLike = (l) => l.bold && l.text.length < 90 && /^(\d+(\.\d+)*\.?|[A-Z](\.\d+)*)\s+[A-Z]/.test(l.text);
    const stop = (l) => prose(l) || headingLike(l) || l.used || CAPTION.test(l.text);
    const walk = (list) => {
      const inside = [];
      for (const l of list) { if (stop(l)) return { inside, edge: l }; inside.push(l); }
      return { inside, edge: null };
    };

    // 1) Bereich über der Unterschrift (Abbildungen, und Tabellen im ACL/IEEE-Stil)
    const up = walk(lines.filter((l) => l.y < cap.y && overlaps(l)).sort((a, b) => b.y - a.y));
    let top = up.edge ? up.edge.bottom + 3 : p.margin.y0;
    let bottom = cap.top - 2;
    for (const im of p.images) {
      if (im.y1 <= cap.top + 4 && (!up.edge || im.y0 >= up.edge.bottom - 4) && im.x1 > cx0 && im.x0 < cx1) top = Math.min(top, im.y0 - 2);
    }
    let inside = up.inside;
    // 2) Tabellen mit Überschrift oben: Bereich darunter
    if (isTable && (bottom - top < 25 || !inside.length)) {
      const down = walk(lines.filter((l) => l.y > lastCap.y && overlaps(l)).sort((a, b) => a.y - b.y));
      if (down.inside.length) {
        top = lastCap.bottom + 2;
        bottom = down.edge ? down.edge.top - 3 : p.margin.y1;
        inside = down.inside;
      }
    }
    if (bottom - top < 25) continue; // kein Platz für eine Grafik – nur Unterschrift
    let [x0, x1] = colBounds(p, cap.col);
    for (const l of inside) { x0 = Math.min(x0, l.x0 - 2); x1 = Math.max(x1, l.x1 + 2); }
    inside.forEach((l) => { l.used = true; });
    capLines.forEach((l) => { l.used = true; });
    regions.push({
      kind: isTable ? 'table' : 'figure', x0, x1, y0: top, y1: bottom,
      caption: capLines.map((l) => l.text).join(' '), anchor: isTable ? cap : capLines[capLines.length - 1],
    });
  }

  // Bilder ohne erkannte Unterschrift (z. B. Fotos) als Abbildung übernehmen
  for (const im of p.images) {
    if (regions.some((r) => im.x0 >= r.x0 - 5 && im.x1 <= r.x1 + 5 && im.y0 >= r.y0 - 5 && im.y1 <= r.y1 + 5)) continue;
    if ((im.x1 - im.x0) * (im.y1 - im.y0) < p.W * p.H * 0.02) continue;
    lines.forEach((l) => { if (l.x0 >= im.x0 - 2 && l.x1 <= im.x1 + 2 && l.y >= im.y0 && l.y <= im.y1) l.used = true; });
    const after = lines.find((l) => l.y > im.y1 && !l.used) || lines[lines.length - 1];
    regions.push({ kind: 'figure', x0: im.x0, x1: im.x1, y0: im.y0, y1: im.y1, caption: '', anchor: after, before: true });
  }

  // Abgesetzte Formeln: Zeilen mit hohem Formelanteil (zusammenhängend) als Bild
  let group = [];
  const flushMath = () => {
    if (!group.length) return;
    const g = group;
    group = [];
    const [cx0, cx1] = colBounds(p, g[0].col);
    regions.push({
      kind: 'formula', x0: cx0, x1: cx1,
      y0: Math.min(...g.map((l) => l.top)) - g[0].size * 0.35, y1: Math.max(...g.map((l) => l.bottom)) + g[0].size * 0.35,
      caption: '', anchor: g[0], before: true,
    });
    g.forEach((l) => { l.used = true; });
  };
  for (const l of lines) {
    const fewWords = !(l.text.split(' ').filter((w) => /^[A-Za-zÄÖÜäöüß]{4,}$/.test(w)).length > 6);
    // Abgesetzte Gleichung: Formel-Schrift ODER "… = … (3)" mit Gleichungsnummer am Ende
    const numbered = /=/.test(l.text) && /\(\d{1,3}[a-z]?\)\s*$/.test(l.text) && l.text.length < 140;
    const looksMath = !l.used && l.text.length < 160 && fewWords && (l.mathRatio >= 0.35 || numbered);
    if (looksMath && (!group.length || (l.col === group[0].col && l.y - group[group.length - 1].y < l.size * 2.6))) group.push(l);
    else { flushMath(); if (looksMath) group.push(l); }
  }
  flushMath();
  return regions;
}

async function cropRegions(p, regions, scale = 2.5) {
  if (!regions.length) return;
  const vp = p.page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(vp.width);
  canvas.height = Math.ceil(vp.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Sicherheitsnetz: hängt das Rendern einer Seite, ohne Bildausschnitte weitermachen.
  const task = p.page.render({ canvasContext: ctx, viewport: vp, intent: 'print' });
  const ok = await Promise.race([task.promise.then(() => true), new Promise((r) => setTimeout(() => r(false), 20000))]);
  if (!ok) { task.cancel(); regions.forEach((r) => { r.src = null; }); return; }
  for (const r of regions) {
    const sx = Math.max(0, Math.floor(r.x0 * scale));
    const sy = Math.max(0, Math.floor(r.y0 * scale));
    const sw = Math.min(canvas.width - sx, Math.ceil((r.x1 - r.x0) * scale));
    const sh = Math.min(canvas.height - sy, Math.ceil((r.y1 - r.y0) * scale));
    if (sw < 10 || sh < 10) continue;
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    c.getContext('2d').drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    r.src = URL.createObjectURL(blob);
    r.width = Math.round(sw / scale);
  }
  canvas.width = canvas.height = 0;
}

// ---------- 6. Blöcke (Absätze, Überschriften) bilden ----------

function buildHtml(pages, body, meta) {
  const out = [];
  const footnotes = [];
  let para = null;
  let inRefs = false;
  let titleDone = false;
  let frontDone = false;
  let pending = []; // Abbildungen, die erst nach dem laufenden Absatz kommen

  const writeRegion = (r) => {
    const cls = r.kind === 'formula' ? ' class="formula"' : '';
    const cap = r.caption ? `<figcaption>${esc(r.caption)}</figcaption>` : '';
    out.push(`<figure${cls}><img src="${r.src}" alt="${esc(r.caption || r.kind)}" style="width:${r.pct}%">${cap}</figure>`);
  };
  const flushPara = () => {
    if (para) {
      const text = norm(para.text);
      if (text && !/^[\d\s.,]{1,6}$/.test(text)) { // lose Zahlen (Achsen, Fußnotenzeichen) weglassen
        if (inRefs) {
          // Literaturliste: an [1] / 1. aufteilen
          const parts = text.split(/\s(?=\[\d+\]\s)/);
          parts.forEach((t) => out.push(`<p class="ref">${esc(t)}</p>`));
        } else out.push(`<p>${esc(text)}</p>`);
      }
      para = null;
    }
    pending.forEach(writeRegion);
    pending = [];
  };
  const joinText = (a, b) => {
    if (!a) return b;
    if (/[A-Za-zÄÖÜäöüß]-$/.test(a) && /^[a-zäöüß]/.test(b)) return a.slice(0, -1) + b; // Trennung
    if (/­$/.test(a)) return a.slice(0, -1) + b;
    return a + ' ' + b;
  };
  const headingLevel = (l) => {
    const t = l.text;
    // Bekannte Abschnittsnamen als eigene kurze Zeile – auch ohne Fettdruck
    if (t.length < 40 && (REF_HEADING.test(t) || /^((\d+|[IVX]+)\.?\s+)?(abstract|zusammenfassung|keywords|introduction|einleitung|conclusions?|fazit|acknowledg(e)?ments?|danksagung|appendix|anhang|notes|anmerkungen|funding|declaration of conflicting interests)$/i.test(t))) return 2;
    if (l.text.length > 160 || /[.,;]$/.test(t) && !/^\d/.test(t)) return 0;
    if (l.size >= body.size * 1.5) return 2;
    if (l.size >= body.size * 1.12) return /^\d+\.\d+/.test(t) ? 3 : 2;
    if (l.bold && t.length < 90 && /^(\d+(\.\d+)*\.?|[IVX]+\.|[A-Z]\.)\s+\S/.test(t)) return /^\d+\.\d+/.test(t) ? 3 : 2;
    if (l.bold && t.length < 70 && /^(abstract|zusammenfassung|introduction|einleitung|conclusions?|fazit|acknowledg(e)?ments?|danksagung|appendix|anhang|discussion|diskussion|results|ergebnisse|methods?|methoden|related work|references|bibliography|literatur(verzeichnis)?|quellen(verzeichnis)?)$/i.test(t)) return 2;
    if (l.bold && t.length < 80 && /^[A-Z](\.\d+)*\.?\s+[A-Z][a-z]/.test(t) && !/[.:]$/.test(t)) return /^[A-Z]\.\d/.test(t) ? 3 : 2; // Anhang "A Details"
    return 0;
  };

  for (const p of pages) {
    const lines = p.ordered.filter((l) => !l.drop);
    const regionsByAnchor = new Map();
    for (const r of p.regions) {
      if (!r.src) continue;
      const list = regionsByAnchor.get(r.anchor) || [];
      list.push(r);
      regionsByAnchor.set(r.anchor, list);
    }
    const emitRegion = (r) => {
      r.pct = Math.max(30, Math.min(100, Math.round(r.width / ((p.twoCol ? (p.margin.x1 - p.margin.x0) / 2 : p.margin.x1 - p.margin.x0)) * 100)));
      // Formeln gehören an ihre Stelle im Text; Abbildungen warten, bis der Satz zu Ende ist.
      if (r.kind !== 'formula' && para && !/[.!?:]["”»)]?$/.test(norm(para.text))) pending.push(r);
      else { flushPara(); writeRegion(r); }
    };

    let prev = null;
    for (const l of lines) {
      const regs = regionsByAnchor.get(l) || [];
      regs.filter((r) => r.before).forEach(emitRegion);
      if (l.used) {
        regs.filter((r) => !r.before).forEach(emitRegion);
        prev = null;
        continue;
      }

      // Titelzeilen (vorab erkannt) überspringen; alles über dem Titel bzw. daneben
      // (Lizenzhinweise, Journal-Seitenleiste, DOI) kommt in den Kopfbereich.
      if (l.isTitle) { prev = l; continue; }
      if (p.index === 0 && meta.titleY != null && l.y < meta.titleEndY + 2) {
        meta.front.push(l.text);
        continue;
      }
      if (p.index === 0 && meta.titleY != null) titleDone = true;

      // Kopfbereich auf Seite 1: Autoren, Institutionen (zentriert, vor "Abstract"/erstem Absatz)
      if (titleDone && !frontDone && p.index === 0) {
        const words = l.text.match(/[A-Za-zÄÖÜäöüß]{3,}/g) || [];
        const lowerShare = words.length ? words.filter((w) => /^[a-zäöüß]/.test(w)).length / words.length : 0;
        const proseLine = Math.abs(l.size - body.size) < body.size * 0.12 && (l.x1 - l.x0) > (p.margin.x1 - p.margin.x0) * (p.twoCol ? 0.38 : 0.7) && lowerShare >= 0.5;
        const sectionStart = /^(abstract|zusammenfassung|summary|keywords|key words|schlüsselwörter|schlagwörter|introduction|einleitung|(\d+|[IVX]+)\.?\s+[A-ZÄÖÜ])/i.test(l.text);
        if (!sectionStart && !proseLine && l.text.length < 200) {
          const nameLike = !/@|\d{3,}|universit|institut|department|school|college|laborator|research|gmbh|inc\.|ltd|google|microsoft|meta|openai/i.test(l.text) && lowerShare < 0.4;
          const cleaned = l.text.replace(/[∗*†‡§¶\d]+/g, ' ').replace(/\s+,/g, ',').replace(/\s+/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '').trim();
          const isName = nameLike && /[A-Za-zÄÖÜäöüß]{2,}\s+[A-Za-zÄÖÜäöüß]{2,}/.test(cleaned);
          if (isName && meta.names.length < 4) meta.names.push(cleaned);
          // Autorennamen stehen schon in der Kopfzeile; Ziffern-/Zeichenreste weglassen
          if (!isName && /[A-Za-zÄÖÜäöüß]{3,}/.test(l.text)) meta.front.push(l.text);
          prev = l;
          continue;
        }
        frontDone = true;
      }

      // Fußnoten: kleine Schrift unten auf der Seite, beginnend mit Nummer oder Symbol
      if (l.size < body.size * 0.88 && l.y > p.H * 0.7 && !inRefs) {
        if (/^(\d{1,2}|[*†‡§¶])\s?\S/.test(l.text) || (prev && prev.footnote && l.y - prev.y < l.size * 1.8)) {
          if (prev && prev.footnote && !/^(\d{1,2}|[*†‡§¶])\s?\S/.test(l.text)) footnotes[footnotes.length - 1] = joinText(footnotes[footnotes.length - 1], l.text);
          else footnotes.push(l.text);
          l.footnote = true;
          prev = l;
          continue;
        }
      }

      const level = headingLevel(l);
      if (level) {
        flushPara();
        inRefs = REF_HEADING.test(l.text);
        // Mehrzeilige Überschrift zusammenfassen
        const lastOut = out[out.length - 1];
        if (prev && prev.heading && lastOut && lastOut.startsWith(`<h${level}>`) && l.y - prev.y < l.size * 1.6) {
          out[out.length - 1] = lastOut.replace(/<\/h\d>$/, ' ' + esc(l.text) + `</h${level}>`);
        } else out.push(`<h${level}>${esc(l.text)}</h${level}>`);
        l.heading = true;
        prev = l;
        continue;
      }

      // Neuer Absatz?
      {
        // Einzug relativ zum linken Rand der eigenen Spalte (Textzeilen dieser Spalte)
        const colLines = lines.filter((x) => x.col === l.col && !x.used);
        l.rel = l.x0 - Math.min(...colLines.map((x) => x.x0));
      }
      let newPara = !para || (prev && prev.heading);
      if (para && prev && !newPara) {
        const sameFlow = prev.page === l.page && prev.col === l.col;
        const gap = l.y - prev.y;
        const [cx0, cx1] = colBounds(p, l.col);
        const prevShort = prev.x1 < cx1 - body.size * 2.5;
        const endsSentence = /[.!?:"”“»)]$/.test(prev.text);
        const indent = l.x0 > cx0 + body.size * 0.8 && l.x0 < cx0 + body.size * 4;
        if (inRefs && !/^\[\d+\]/.test(para.text)) {
          // Literaturliste mit hängendem Einzug: neuer Eintrag nur, wenn die Zeile wieder am Rand
          // beginnt (gemessen am Rand der jeweiligen Seite/Spalte – gerade/ungerade Seiten sind verschoben)
          const atStart = l.rel <= body.size * 0.6;
          const prevIndented = prev.rel > body.size * 0.6;
          newPara = atStart && (prevIndented || /[.)]$/.test(prev.text));
        } else if (sameFlow && gap > body.lineGap * 1.45) newPara = true;
        else if (prevShort && endsSentence) newPara = true;
        else if (indent && endsSentence) newPara = true;
        else if (Math.abs(l.size - prev.size) > body.size * 0.15) newPara = true;
        else if (inRefs && /^\[\d+\]/.test(l.text)) newPara = true;
      }
      if (newPara) { flushPara(); para = { text: l.text, firstX: l.x0, lines: 1 }; } else { para.text = joinText(para.text, l.text); para.lines++; }
      l.heading = false;
      prev = l;
      regs.filter((r) => !r.before).forEach((r) => { emitRegion(r); });
    }
  }
  flushPara();
  if (footnotes.length) {
    out.push('<h2>Anmerkungen</h2>');
    footnotes.forEach((f) => out.push(`<p class="footnote">${esc(f.replace(/^(\d{1,2}|[*†‡§¶])(?=\S)/, '$1 '))}</p>`));
  }
  return out.join('\n');
}

// Für die Fehlersuche in der Testumgebung.
export const _internals = { readPage, buildLines, orderLines, findRegions, pdfjsLib };

// ---------- Hauptfunktion ----------

export async function convertPdf(data, { onProgress = () => {} } = {}) {
  const pdf = await pdfjsLib.getDocument({
    data,
    isEvalSupported: false,
    standardFontDataUrl: new URL('./lib/pdfjs/standard_fonts/', import.meta.url).href,
  }).promise;
  const n = pdf.numPages;
  const pages = [];
  for (let i = 1; i <= n; i++) {
    onProgress(`Seite ${i} von ${n} wird gelesen …`);
    const page = await pdf.getPage(i);
    const p = await readPage(page);
    p.index = i - 1;
    p.lines = buildLines(p, i - 1);
    pages.push(p);
  }

  // Grundschrift (häufigste Größe nach Textmenge) und Zeilenabstand
  const sizeCount = new Map();
  for (const p of pages) for (const l of p.lines) {
    const k = Math.round(l.size * 2) / 2;
    sizeCount.set(k, (sizeCount.get(k) || 0) + l.text.length);
  }
  const bodySize = [...sizeCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
  markRunningHeads(pages);

  const gaps = [];
  for (const p of pages) {
    const { ordered, twoCol, gutter } = orderLines(p.lines.filter((l) => !l.drop), p.W, p.gutter);
    p.ordered = ordered;
    p.twoCol = twoCol;
    p.gutter = gutter;
    const vis = p.lines.filter((l) => !l.drop);
    // Satzspiegel aus Text und Bildern
    const boxes = [...vis.map((l) => ({ x0: l.x0, x1: l.x1, y0: l.top, y1: l.bottom })), ...p.images];
    p.margin = boxes.length
      ? { x0: Math.min(...boxes.map((b) => b.x0)) - 2, x1: Math.max(...boxes.map((b) => b.x1)) + 2, y0: Math.max(0, Math.min(...boxes.map((b) => b.y0)) - 4), y1: Math.min(p.H, Math.max(...boxes.map((b) => b.y1)) + 4) }
      : { x0: 0, x1: p.W, y0: 0, y1: p.H };
    for (let i = 1; i < ordered.length; i++) {
      const a = ordered[i - 1];
      const b = ordered[i];
      if (a.col === b.col && Math.abs(a.size - bodySize) < 0.6 && Math.abs(b.size - bodySize) < 0.6 && b.y > a.y) gaps.push(b.y - a.y);
    }
  }
  const body = { size: bodySize, lineGap: median(gaps.filter((g) => g < bodySize * 3)) || bodySize * 1.2 };

  for (const p of pages) {
    onProgress(`Abbildungen auf Seite ${p.index + 1} von ${n} …`);
    p.regions = findRegions(p, body);
    await cropRegions(p, p.regions);
  }

  const first = pages[0];
  const titleSize = first ? Math.max(...first.lines.filter((l) => l.y < first.H * 0.5).map((l) => l.size), 0) : 0;
  // Titel: zusammenhängende Zeilen in der größten Schrift oben auf Seite 1
  // (unabhängig davon, was daneben steht, z. B. eine Journal-Seitenleiste).
  const titleCands = first ? first.lines
    .filter((l) => !l.drop && Math.abs(l.size - titleSize) < 0.6 && l.size > bodySize * 1.25 && l.y < first.H * 0.5)
    .sort((a, b) => a.y - b.y) : [];
  const cluster = [];
  for (const l of titleCands) {
    if (!cluster.length || l.y - cluster[cluster.length - 1].y < titleSize * 2) cluster.push(l); else break;
  }
  cluster.forEach((l) => { l.isTitle = true; });
  const meta = {
    titleSize,
    titleY: cluster.length ? cluster[0].y : null,
    titleEndY: cluster.length ? cluster[cluster.length - 1].y : null,
    titleLines: cluster.map((l) => l.text),
    byline: '', names: [], front: [],
  };
  onProgress('Text wird gesetzt …');
  let html = buildHtml(pages, body, meta);
  meta.byline = meta.names.filter(Boolean).join(', ').slice(0, 160);
  if (meta.front.length) html = `<p class="front">${meta.front.map(esc).join('<br>')}</p>\n` + html;

  // Metadaten
  let info = {};
  try { info = (await pdf.getMetadata()).info || {}; } catch (_) { /* keine */ }
  const infoTitle = norm(info.Title);
  const usefulInfoTitle = infoTitle.length > 6 && !/^(microsoft word|untitled|unbenannt|document|dokument)|\.(docx?|tex|pdf)$/i.test(infoTitle);
  const title = norm(meta.titleLines.join(' ')) || (usefulInfoTitle ? infoTitle : '');
  const created = String(info.CreationDate || '').match(/D:(\d{4})(\d{2})?(\d{2})?/);
  const plain = html.replace(/<[^>]+>/g, ' ');
  const de = (plain.match(/\b(der|die|und|das|nicht|mit|ist)\b/gi) || []).length;
  const en = (plain.match(/\b(the|and|of|is|with|that)\b/gi) || []).length;

  return {
    title,
    author: meta.byline || norm(info.Author),
    published: created ? `${created[1]}-${created[2] || '01'}-${created[3] || '01'}` : '',
    pages: n,
    lang: de > en ? 'de' : 'en',
    content: html,
  };
}
