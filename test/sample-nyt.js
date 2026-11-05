// Testartikel im Aufbau einer NYT-Seite (Text frei erfunden) – enthält die
// Problemstellen aus echten Exporten: Audio-Player, "Image"-Labels, Credits,
// Datumszeile, Eigenwerbung, zerstückelter Druckhinweis, Empfehlungsgalerien.
(function () {
  const img = new URL('foto.svg', document.currentScript.src).href;
  const img2 = new URL('foto-lazy.svg', document.currentScript.src).href;
  const p = (t) => `<p class="css-at9mc1 evys1bk0">${t}</p>`;
  const fig = (src, cap, credit) => `
    <figure class="css-1ef3qb">
      <div><span class="css-1u46b97">Image</span>
      <picture><img src="${src}" alt=""></picture></div>
      <figcaption class="css-1l44abu"><span class="css-cnj6d5">${cap}</span><span class="css-1u46b97"><span class="css-1ly73wi">Credit</span><span>...</span></span><span>${credit}</span></figcaption>
    </figure>`;
  const gallery = (title, n) => `
    <section class="css-recirc"><h2 class="css-hdr">${title}</h2>
      <ul>${Array.from({ length: n }, (_, i) => `<li><a href="/x${i}"><figure><img src="${i % 2 ? img : img2}?g=${title.length}${i}" alt=""><figcaption>Photographer ${i + 1} for The Example Times</figcaption></figure></a></li>`).join('')}</ul>
    </section>`;

  const body = [
    'The inventor of the folding umbrella stand, a device now found in nearly every hotel lobby, has died at 98, his family said this week.',
    'Born above a hardware shop, he spent his childhood taking apart door hinges and putting them back together in slightly better ways, a habit his parents tolerated with growing alarm.',
    'After studying engineering, he worked for two decades at a firm that made railway signals, where colleagues remembered him as patient, exacting and allergic to meetings.',
    'His breakthrough came almost by accident, when a gust of wind toppled a row of wet umbrellas onto a client he was trying to impress.',
    'He filed his first patent the following spring and, according to his daughter, never again walked past an umbrella without inspecting how it was stored.',
    'In later years he taught evening classes in design, insisting that students build every idea at full size before drawing it.',
    'He is survived by two children, five grandchildren and, by his own count, more than forty unfinished prototypes in the garage.',
  ];

  globalThis.__SAMPLE = {
    url: 'https://www.example-times.com/2026/11/01/technology/umbrella-stand-inventor-dead.html',
    html: `<!doctype html><html lang="en"><head>
<title>The Man Behind the Umbrella Stand - The Example Times</title>
<meta property="og:title" content="That Umbrella Stand in Every Lobby? Thank This Engineer.">
<meta property="og:site_name" content="The Example Times">
<meta name="description" content="The engineer who designed the folding umbrella stand has died at 98.">
<meta property="article:section" content="Technology">
<meta name="byl" content="By Alex Writer">
<script type="application/ld+json">{"@type":"NewsArticle","datePublished":"2026-11-01T09:00:00-04:00","author":{"@type":"Person","name":"Alex Writer"}}</script>
</head><body>
<div id="app"><main id="site-content">
<article id="story">
  <header class="css-header">
    <h1 data-testid="headline">That Umbrella Stand in Every Lobby? Thank This Engineer.</h1>
    <p id="article-summary">The engineer who designed the folding umbrella stand has died at 98.</p>
    <div class="css-audio"><div><span>Listen</span></div><div><span>· 8:37 min</span></div></div>
    ${fig(img, 'The engineer in his workshop in 1966. Known as “the umbrella man,” he redesigned a humble object.', 'via the Family')}
    <div class="css-byline"><p>By Alex Writer</p><div><time datetime="2026-11-01">Nov. 1, 2026</time></div></div>
  </header>
  <section name="articleBody" class="meteredContent">
    <div class="StoryBodyCompanionColumn">${body.slice(0, 3).map(p).join('')}</div>
    <div class="css-promo"><p><strong>How The Times decides who gets an obituary.</strong> There is no formula or checklist. We investigate before settling on our subjects. If you know of a candidate, please suggest it here.</p></div>
    ${fig(img2, 'In the workshop, 1972.', 'via the Family')}
    <div class="StoryBodyCompanionColumn">${body.slice(3).map(p).join('')}</div>
  </section>
  <div class="bottom-of-article">
    <div class="css-print"><span>A version of this article appears in print on</span></div>
    <div><span>Nov. 3, 2026</span><span>, Section</span></div>
    <div>B</div><div>, Page</div><div>11</div><div>of the New York edition</div><div>with the headline:</div>
    <div>Umbrella Stand Inventor Is Dead at 98. <a href="/reprints">Order Reprints</a> | <a href="/paper">Today’s Paper</a> | <a href="/sub">Subscribe</a></div>
  </div>
  <div><button>Read 53 Comments</button><button>Share full article</button></div>
</article>
${gallery('More in Technology', 6)}
${gallery('Editors’ Picks', 4)}
${gallery('Trending in The Times', 6)}
</main></div></body></html>`,
  };
})();
