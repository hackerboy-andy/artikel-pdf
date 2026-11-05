// Läuft im Tab des Artikels (isolierte Umgebung der Erweiterung, Seitenskripte
// kommen nicht heran). Liest den Artikel mit Readability aus einer Kopie der
// Seite aus – die Seite selbst wird nicht verändert.
// Der Wert des letzten Ausdrucks dieser Datei geht an background.js zurück.

globalThis.__cleanPrintExtract = function (srcDoc, pageUrl) {
  srcDoc = srcDoc || document;
  pageUrl = pageUrl || location.href;

  // Regeln pro Website. "remove" wird vor der Extraktion immer entfernt.
  // Die Selektoren werden nach den ersten Tests mit echten Artikeln nachgeschärft.
  const SITES = [
    {
      match: /(^|\.)nytimes\.com$/,
      short: 'NYT',
      name: 'The New York Times',
      remove: [
        '#top-wrapper', '#bottom-wrapper', '[id^="story-ad"]', '[data-testid="StandardAd"]',
        '[data-testid="inline-message"]', '[data-testid="share-tools"]', '[data-testid="brand-bar"]',
        '#gateway-content', '#site-index',
      ],
    },
    {
      match: /(^|\.)bloomberg\.com$/,
      short: 'Bloomberg',
      name: 'Bloomberg',
      remove: ['[data-component="ad"]', '[class*="ad-container" i]', '[data-testid*="newsletter" i]'],
    },
    { match: /(^|\.)wsj\.com$/, short: 'WSJ', name: 'The Wall Street Journal', remove: [] },
    { match: /(^|\.)ft\.com$/, short: 'FT', name: 'Financial Times', remove: [] },
    { match: /(^|\.)economist\.com$/, short: 'Economist', name: 'The Economist', remove: [] },
    { match: /(^|\.)washingtonpost\.com$/, short: 'WaPo', name: 'The Washington Post', remove: [] },
    { match: /(^|\.)theguardian\.com$/, short: 'Guardian', name: 'The Guardian', remove: [] },
    { match: /(^|\.)theatlantic\.com$/, short: 'Atlantic', name: 'The Atlantic', remove: [] },
    { match: /(^|\.)newyorker\.com$/, short: 'New Yorker', name: 'The New Yorker', remove: [] },
    { match: /(^|\.)reuters\.com$/, short: 'Reuters', name: 'Reuters', remove: [] },
    { match: /(^|\.)spiegel\.de$/, short: 'SPIEGEL', name: 'DER SPIEGEL', remove: [] },
    { match: /(^|\.)zeit\.de$/, short: 'ZEIT', name: 'DIE ZEIT', remove: [] },
    { match: /(^|\.)faz\.net$/, short: 'FAZ', name: 'Frankfurter Allgemeine', remove: [] },
    { match: /(^|\.)sueddeutsche\.de$/, short: 'SZ', name: 'Süddeutsche Zeitung', remove: [] },
    {
      match: /(^|\.)handelsblatt\.com$/,
      short: 'Handelsblatt',
      name: 'Handelsblatt',
      remove: [
        'app-advertisement', 'app-content-advertisement', 'app-commercial-teaser', 'app-default-teaser',
        'app-related-content-teaser-group', 'app-outbrain', 'app-link-menu-item-list', 'app-side-menu',
        'app-side-menu-top-topics', 'app-footer', 'app-detail-page-footer', 'app-bottom-layer', 'hmg-bottom-layer',
        'app-bookmark-button', 'app-interaction-overlay', 'app-search-form',
      ],
    },
    { match: /(^|\.)bbc\.(com|co\.uk)$/, short: 'BBC', name: 'BBC News', remove: ['[data-component="links-block"]', '[data-component="tags"]', '[data-component="ad-slot"]'] },
    { match: /(^|\.)apnews\.com$/, short: 'AP', name: 'Associated Press', remove: [] },
    { match: /(^|\.)nzz\.ch$/, short: 'NZZ', name: 'Neue Zürcher Zeitung', remove: ['[data-nzz-comment-preview]'] },
  ];

  // Allgemeine Störer. Nur kleine Elemente werden entfernt, damit ein unglücklich
  // benannter Container nie den eigentlichen Artikel mitreißt.
  const GENERIC = [
    ['[class*="advert" i]', 400], ['[id*="advert" i]', 400], ['[aria-label*="advertisement" i]', 400],
    ['[class~="ad"]', 400], ['[class~="ads"]', 400], ['[id^="ad-" i]', 400], ['[id^="ad_" i]', 400],
    ['[class*="adslot" i]', 400], ['[class*="ad-slot" i]', 400], ['[data-ad-slot]', 400],
    ['[class*="newsletter" i]', 500], ['[class*="share-tools" i]', 300], ['[class*="social-share" i]', 300],
    ['aside', 1500], ['[role="complementary"]', 1500],
  ];

  const PLACEHOLDER = /placeholder|blank\.(gif|png)|spacer|transparent\.(gif|png)|1x1/i;

  const abs = (u) => {
    try { return new URL(u, pageUrl).href; } catch (_) { return ''; }
  };
  const meta = (sel) => {
    const el = srcDoc.querySelector(sel);
    return (el && (el.getAttribute('content') || '').trim()) || '';
  };

  function bestFromSrcset(srcset) {
    if (!srcset) return '';
    const cands = srcset
      .split(/,\s+(?=\S)/)
      .map((part) => {
        const [u, d] = part.trim().split(/\s+/);
        const n = parseFloat(d) || 1;
        return { u, w: /w$/i.test(d || '') ? n : n * 1000 };
      })
      .filter((c) => c.u);
    if (!cands.length) return '';
    cands.sort((a, b) => a.w - b.w);
    // Für den Druck reicht ~1400 px Breite; größer bläht nur das PDF auf.
    return (cands.find((c) => c.w >= 1400) || cands[cands.length - 1]).u;
  }

  function fixImages(doc) {
    for (const img of [...doc.querySelectorAll('img')]) {
      const w = parseInt(img.getAttribute('width'), 10);
      const h = parseInt(img.getAttribute('height'), 10);
      if ((w && w <= 3) || (h && h <= 3)) { img.remove(); continue; }

      const pic = img.closest('picture');
      const sourceSet = pic
        ? [...pic.querySelectorAll('source')]
            .map((s) => s.getAttribute('srcset') || s.getAttribute('data-srcset'))
            .find(Boolean)
        : '';
      const srcset = img.getAttribute('srcset') || img.getAttribute('data-srcset') || sourceSet;
      const lazy = img.getAttribute('data-src') || img.getAttribute('data-original') ||
        img.getAttribute('data-lazy-src') || img.getAttribute('data-url');
      const cur = img.getAttribute('src') || '';
      const curIsDummy = !cur || cur.startsWith('data:') || PLACEHOLDER.test(cur);

      let src = bestFromSrcset(srcset);
      if (!src && lazy && curIsDummy) src = lazy;
      if (!src) src = cur;
      if (!src || src.startsWith('data:') || PLACEHOLDER.test(src)) { img.remove(); continue; }

      img.setAttribute('src', abs(src));
      ['srcset', 'data-srcset', 'sizes', 'data-src', 'loading'].forEach((a) => img.removeAttribute(a));
      if (pic) pic.querySelectorAll('source').forEach((s) => s.remove());
    }
  }

  function fromJsonLd(doc) {
    const out = {};
    for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
      let j;
      try { j = JSON.parse(s.textContent); } catch (_) { continue; }
      const stack = [j];
      while (stack.length) {
        const o = stack.pop();
        if (!o || typeof o !== 'object') continue;
        if (Array.isArray(o)) { stack.push(...o); continue; }
        if (!out.datePublished && o.datePublished) out.datePublished = String(o.datePublished);
        if (!out.author && o.author) {
          const names = [].concat(o.author)
            .map((a) => (typeof a === 'string' ? a : a && a.name))
            .filter((n) => n && !/^https?:/.test(n));
          if (names.length) out.author = names.join(', ');
        }
        if (!out.section && o.articleSection) out.section = String([].concat(o.articleSection)[0]);
        if (o['@graph']) stack.push(o['@graph']);
      }
    }
    return out;
  }

  try {
    const host = new URL(pageUrl).hostname.replace(/^www\./, '');
    const site = SITES.find((s) => s.match.test(host)) || null;

    const clone = srcDoc.cloneNode(true);
    if (site) site.remove.forEach((sel) => clone.querySelectorAll(sel).forEach((el) => el.remove()));
    for (const [sel, max] of GENERIC) {
      clone.querySelectorAll(sel).forEach((el) => {
        if ((el.textContent || '').trim().length <= max) el.remove();
      });
    }
    fixImages(clone);

    const article = new Readability(clone, { charThreshold: 300 }).parse();
    if (!article || !article.content) {
      return { ok: false, url: pageUrl, error: 'Auf dieser Seite wurde kein Artikeltext gefunden.' };
    }

    const ld = fromJsonLd(srcDoc);
    const timeEl = srcDoc.querySelector('time[datetime]');
    const authorMeta = meta('meta[name="author"]') || meta('meta[name="byl"]');

    return {
      ok: true,
      url: pageUrl,
      title: meta('meta[property="og:title"]') || article.title || srcDoc.title || '',
      byline: article.byline || (authorMeta && !/^https?:/.test(authorMeta) ? authorMeta : '') || ld.author || '',
      siteName: (site && site.name) || article.siteName || meta('meta[property="og:site_name"]') || host,
      siteShort: (site && site.short) || article.siteName || host,
      section: meta('meta[property="article:section"]') || ld.section || '',
      published: article.publishedTime || meta('meta[property="article:published_time"]') ||
        ld.datePublished || (timeEl && timeEl.getAttribute('datetime')) || '',
      excerpt: article.excerpt || meta('meta[name="description"]') || '',
      leadImage: abs(meta('meta[property="og:image"]')),
      lang: srcDoc.documentElement.getAttribute('lang') || article.lang || '',
      content: article.content,
      textLength: article.length || 0,
      savedAt: new Date().toISOString(),
    };
  } catch (err) {
    return { ok: false, url: pageUrl, error: String((err && err.message) || err) };
  }
};

globalThis.__CLEANPRINT_AUTORUN === false ? null : globalThis.__cleanPrintExtract();
