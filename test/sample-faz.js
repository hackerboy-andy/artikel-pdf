// Testartikel im Aufbau einer FAZ-Seite (Text frei erfunden): Kommentar-Kopf,
// "Zur App", Google-Kasten, Karte mit SVG-Beschriftung, "Mehr zum Thema" mitten
// im Text, Artikelrechte, Autorenkasten, Schlagworte, Anzeigen, Copyright.
(function () {
  const img = new URL('foto.svg', document.currentScript.src).href;
  const P = (t) => `<p class="body-elements__paragraph">${t}</p>`;
  const long = (s) => P(`${s} `.repeat(3).trim());

  globalThis.__SAMPLE = {
    url: 'https://www.faz.net/aktuell/politik/beispiel/der-tag-an-dem-alles-anders-wurde-200000001.html',
    html: `<!doctype html><html lang="de"><head>
<title>Beispiel: Der Tag, an dem alles anders wurde | FAZ</title>
<meta property="og:title" content="Der Tag, an dem alles anders wurde">
<meta property="og:site_name" content="FAZ.NET">
<meta name="description" content="Der Verlierer hat in seiner Partei nicht mehr viel zu sagen. Die Sieger wissen aber auch nicht, wessen Weg zum Ziel führt.">
<meta name="author" content="Andreas Beispiel">
<script type="application/ld+json">{"@type":"NewsArticle","datePublished":"2026-11-04T12:37:00+01:00","author":{"@type":"Person","name":"Andreas Beispiel"}}</script>
</head><body>
<nav class="breadcrumb"><ul><li><a href="/">Startseite</a></li><li><a href="/politik">Politik</a></li><li><a href="/x">Beispiel</a></li></ul></nav>
<main><article>
  <header>
    <span class="kicker">BEISPIEL-DEBAKEL</span>
    <h1>Der Tag, an dem alles anders wurde</h1>
    <div class="author"><img src="${img}?portrait" width="80" height="80" alt=""><p>Ein Kommentar von Andreas Beispiel</p></div>
    <p><time>04.11.2026, 12:37</time> Lesezeit: 3 Min.</p>
    <figure><img src="${img}" alt=""><figcaption>Am Vorabend der Wahl gönnte sich der Präsident einen großen Auftritt. <em>Bloomberg</em></figcaption></figure>
    <p class="teaser"><strong>Der Verlierer hat in seiner Partei nicht mehr viel zu sagen. Die Sieger wissen aber auch nicht, wessen Weg zum Ziel führt.</strong></p>
    <div class="tools"><span>Zur App</span></div>
  </header>
  <div class="body-elements">
    ${long('In einer Hinsicht hat der Präsident seinen Willen bekommen: Die Wahl war die erbettelte Abstimmung über ihn.')}
    ${long('Dort sind die Tage des Kults gezählt. Die Opportunisten werden sich rasch umorientieren und neue Wege suchen.')}
    <div class="google-box"><p>F.A.Z.-Artikel häufiger in Ihren Suchergebnissen sehen</p><p><a href="#">F.A.Z. bei Google bevorzugen</a></p></div>
    <h2>Sein Gespür für die Stimmung ist dahin</h2>
    ${long('Er wurde nicht nur für gebrochene Versprechen bestraft, sondern auch für eine groteske Kandidatenauswahl im ganzen Land.')}
    <div class="map"><p>MIDTERMS 2026</p><h3>Wahlergebnisse im Senat</h3>
      <svg viewBox="0 0 10 10"><text>TX</text><text>MT</text><text>NM</text><text>CO</text><text>OR</text></svg>
      <p>Zuletzt aktualisiert: 04.11.2026, 18:06 Uhr / Quelle: AP / F.A.Z.-Karte: jpg.</p></div>
    ${long('Allerdings haben auch die anderen keinen Gewinner, hinter dem sie sich nun scharen könnten. Beide stehen ohne Anführer da.')}
    <h2>Die Sieger müssen liefern – aber was?</h2>
    ${long('Auf welchem Kurs es in die nächste Wahl geht, ist so offen wie lange nicht. Die Vorwahlen werden hart.')}
    <p class="related-title">MEHR ZUM THEMA</p>
    <p>US-MIDTERMS 2026</p><p><a href="/a">Er rechnete mit einer Welle. Es kam ein Tsunami</a></p>
    <p>USA</p><p><a href="/b">„Jeder weiß, warum wir verloren haben“</a></p>
    ${long('Die bequemen Mehrheitsverhältnisse vermindern das Störpotential von Außenseitern in den eigenen Reihen deutlich.')}
    ${long('Die Taktik, den Gegner zu spalten, beherrschen aber beide Seiten. Was das Weiße Haus angeht, ist nur eines sicher.')}
    <p>Quelle: F.A.Z. <a href="/rechte">Artikelrechte erwerben</a></p>
    <div class="author-box"><img src="${img}?portrait2" width="96" height="96" alt=""><div><p><strong>Andreas Beispiel</strong></p><p>Verantwortlicher Redakteur für Nachrichten und Politik Online.</p><p>Folgen</p></div></div>
    <div class="tools"><span>Teilen</span><span>Merken</span><span>Drucken</span></div>
    <p>Schlagworte: <a>Donald Trump</a> <a>Weißes Haus</a> <a>Alle Themen</a></p>
  </div>
</article>
<aside class="ads"><span>ANZEIGE</span><div><p>HAUSFRAGE</p><p>Makler packt aus: Wer das ignoriert, verliert</p></div></aside>
<footer><p>© Frankfurter Allgemeine Zeitung GmbH 2001–2026</p><p>Alle Rechte vorbehalten.</p></footer>
</main></body></html>`,
  };
})();
