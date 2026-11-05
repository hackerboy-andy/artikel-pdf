// Beispielseite für den Testmodus (view.html ohne Erweiterung geöffnet).
// Enthält absichtlich typischen Ballast: Werbung, Newsletter-Kasten,
// "Related"-Liste, Lazy-Loading-Bild und Bild mit srcset.
(function () {
  const img = new URL('foto.svg', document.currentScript.src).href;
  const lazyImg = new URL('foto-lazy.svg', document.currentScript.src).href;
  const p = (t) => `<p>${t}</p>`;

  globalThis.__SAMPLE = {
    url: 'https://www.example-times.com/2026/11/03/business/central-banks-rate-turn.html',
    html: `<!doctype html><html lang="en"><head>
<title>How Central Banks Are Wrestling With the New Rate Turn - The Example Times</title>
<meta property="og:title" content="How Central Banks Are Wrestling With the New Rate Turn">
<meta property="og:site_name" content="The Example Times">
<meta name="description" content="Policymakers on three continents face the same dilemma: inflation is cooling, but not evenly, and markets have already priced in the next move.">
<meta property="article:section" content="Business">
<meta property="og:image" content="${img}">
<meta name="author" content="Jane Example">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"NewsArticle","datePublished":"2026-11-03T05:00:00-05:00","author":[{"@type":"Person","name":"Jane Example"}]}</script>
</head><body>
<header><nav><a href="/">Home</a> <a href="/world">World</a> <a href="/business">Business</a> <a href="/subscribe">Subscribe</a></nav></header>
<div id="top-wrapper" class="ad-top"><div class="ad">Advertisement</div></div>
<main>
<article>
  <h1>How Central Banks Are Wrestling With the New Rate Turn</h1>
  <p class="byline">By Jane Example</p>
  <p class="summary">Policymakers on three continents face the same dilemma: inflation is cooling, but not evenly, and markets have already priced in the next move.</p>
  <div class="share-tools"><button>Share full article</button><span>Share</span></div>
  <figure>
    <picture>
      <source srcset="${img}?w=600 600w, ${img}?w=1600 1600w">
      <img src="${img}?w=300" srcset="${img}?w=600 600w, ${img}?w=1600 1600w" alt="Mountains at dusk">
    </picture>
    <figcaption>Officials met in the mountains last week to discuss the outlook. Photo: Example Agency</figcaption>
  </figure>
  <section name="articleBody">
  ${p('For most of the past two years, the conversation among central bankers was strikingly uniform. Prices were rising too fast, interest rates had to go up, and the only open question was how far. That consensus has now fractured, and the divisions are visible in the minutes, the speeches and, increasingly, in the decisions themselves.')}
  ${p('In Frankfurt, officials have signalled that they are comfortable waiting. In Washington, a growing faction argues that the labour market is softening faster than the headline numbers suggest. And in Tokyo, the debate runs in the opposite direction entirely, with policymakers still feeling their way out of a decade of ultra-low rates.')}
  <div class="ad" id="ad-inline-1"><span>Advertisement</span></div>
  <div><p>SKIP ADVERTISEMENT</p></div>
  ${p('“We are no longer moving as a group,” one senior official said in an interview, speaking on condition of anonymity because the deliberations are private. “That is not a failure. It reflects the fact that our economies are in genuinely different places.”')}
  <h2>A market that moved first</h2>
  ${p('Investors have not waited for the official signals. Bond yields fell sharply over the summer as traders bet that cuts would come sooner than policymakers were prepared to say out loud. That has created an awkward dynamic: if central banks now disappoint those expectations, they risk tightening financial conditions without lifting a finger.')}
  <figure><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" data-src="${lazyImg}" alt="Chart"><figcaption>A lazily loaded image that only has a placeholder in its src attribute.</figcaption></figure>
  ${p('Economists describe the situation as a classic communication problem. A central bank that speaks too softly invites markets to run ahead of it; one that speaks too firmly can choke off a recovery that is only just beginning. The art lies in the middle, and the middle has rarely looked so narrow.')}
  <div class="newsletter-signup"><h3>Sign up for the Business Briefing newsletter</h3><p>Get the day’s top stories in your inbox.</p><button>Sign up</button></div>
  ${p('Some analysts think the divergence will prove temporary. Supply chains have largely normalised, energy prices have stabilised, and wage growth is slowing across most advanced economies. Under that view, the differences in timing between central banks are a matter of weeks or months rather than a lasting split in strategy.')}
  <blockquote>The question is not whether rates come down, but how much damage is done while everyone waits.</blockquote>
  ${p('Others are less sanguine. They point to persistent service-sector inflation, to housing markets that have barely cooled, and to government budgets that remain expansionary. In that world, cutting too early could force a painful reversal later — the outcome every central banker most wants to avoid.')}
  ${p('For now, the officials themselves are hedging. Nearly every recent speech has contained some version of the same line: decisions will be taken meeting by meeting, guided by the data. It is a formula that preserves flexibility. It is also, as one former policymaker put it, “a way of saying we don’t know yet, in more words.”')}
  </section>
  <p>Continue reading the main story</p>
</article>
<aside class="related"><h3>Related content</h3><ul><li><a href="/a">Five charts that explain the economy</a></li><li><a href="/b">What a rate cut means for your mortgage</a></li></ul></aside>
</main>
<footer><p>© 2026 The Example Times Company</p><a href="/privacy">Privacy</a></footer>
</body></html>`,
  };
})();
