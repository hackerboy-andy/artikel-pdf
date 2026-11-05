# Artikel als PDF – Browser-Erweiterung für Edge und Chrome

Macht aus einem Zeitungsartikel (NYT, Bloomberg und andere) eine saubere Druckansicht ohne Werbung. Daraus wird mit einem Klick ein schönes **PDF** oder **EPUB**. Auf Wunsch geht der Artikel direkt an **Kindle, reMarkable, tolino** oder in **Notion**.

Alles läuft lokal in deinem Browser. Weil die Erweiterung die Seite liest, die du gerade siehst, funktioniert sie auch bei Artikeln hinter der Paywall, für die du ein Abo hast. Daten verlassen den Rechner nur, wenn du selbst an Notion sendest oder eine Datei hochlädst.

## Installation (einmalig, ca. 1 Minute)

1. Diesen Ordner `artikel-pdf` an einen festen Ort legen, z. B. `Dokumente\artikel-pdf`. Der Browser lädt die Erweiterung aus diesem Ordner, also danach nicht mehr verschieben oder löschen.
2. In Edge `edge://extensions` öffnen (in Chrome `chrome://extensions`).
3. **Entwicklermodus** einschalten (in Edge links in der Seitenleiste, in Chrome oben rechts).
4. **Entpackte Erweiterung laden** anklicken und den Ordner `artikel-pdf` auswählen.
5. Über das Puzzle-Symbol in der Symbolleiste die Erweiterung **anheften**.

**Update auf eine neue Version:** Dateien im Ordner ersetzen, dann auf `edge://extensions` bei der Erweiterung auf **Neu laden** klicken.

## Benutzung

1. Artikel ganz normal öffnen und einmal bis zum Ende scrollen, damit alle Bilder geladen sind.
2. Auf das Symbol klicken oder **Alt+Shift+P** drücken. Daneben öffnet sich die Druckansicht.
3. In der Leiste oben einstellen (wird für das nächste Mal gespeichert):

   | Einstellung | Möglichkeiten |
   |---|---|
   | **Vorlage** | *Klassisch* · *Magazin* (große zentrierte Überschrift, Initiale, Zitate hervorgehoben) · *Kompakt* (schmale Ränder, spart Papier) · *E-Reader / Tablet* (A5, ideal für reMarkable oder iPad) |
   | **Schrift** | alle passenden Schriften, die auf dem Rechner installiert sind |
   | **A− / A+** | Schriftgröße 9–14 pt |
   | **1 / 2 Spalten** | zwei Spalten nur bei A4 |
   | **Bilder** | an oder aus |

4. Speichern:
   - **Als PDF speichern** öffnet den Druckdialog. Dort *Als PDF speichern* wählen und unter „Weitere Einstellungen“ die **Kopf- und Fußzeilen ausschalten**.
   - **Mehr ▾** bietet die übrigen Exporte (siehe unten).

## PDFs als E-Book (z. B. Paper für den tolino)

1. PDF im Browser öffnen, aus dem Web oder als lokale Datei.
2. Auf das Symbol klicken oder **Alt+Shift+P** drücken. Die Erweiterung erkennt das PDF und setzt es neu:
   - zweispaltige Paper in richtiger Lesereihenfolge
   - Überschriften und Inhaltsverzeichnis
   - Absätze, bei denen am Zeilenende getrennte Wörter wieder zusammengefügt sind
   - Kopf- und Fußzeilen sowie Seitenzahlen entfernt
   - Fußnoten gesammelt am Ende
   - Literaturliste
   - **Abbildungen, Tabellen und abgesetzte Formeln** als scharfe Bildausschnitte mit Bildunterschrift
3. Danach geht alles wie bei Artikeln: **Mehr ▾ → An tolino senden** oder **EPUB herunterladen**. Vorlagen und Schrift wirken auch hier.

Hinweise:
- **Lokale PDFs** (`file:///…`): Unter `edge://extensions` bei „Artikel als PDF“ → **Details** die Option **„Zugriff auf Datei-URLs zulassen“** einschalten. Alternativ die PDF-Datei einfach in das Fenster ziehen, das dann erscheint.
- Die Umwandlung läuft komplett lokal (mit Mozillas PDF.js) und dauert bei 15–20 Seiten wenige Sekunden.
- **Grenzen:** Gescannte PDFs ohne Textebene gehen nicht. Formeln mitten im Satz bleiben Text und sehen deshalb nicht immer perfekt aus. Sehr frei gestaltete Layouts (Magazine, Folien) werden nur mittelmäßig.
- Tipp: Viele arXiv-Paper gibt es auch als HTML (`arxiv.org/html/…`). Darauf funktioniert der normale Artikel-Modus.

## Aufräumen per Klick

Bleibt in der Druckansicht etwas Störendes stehen (Werbekasten, Hinweis, Bild):

1. In der Leiste auf **Aufräumen** klicken. Der Block unter der Maus wird rot markiert.
2. Den Block anklicken, und er ist weg. **Rückgängig** geht über die Statuszeile oder mit Strg+Z.
3. Kommt derselbe Block auf dieser Website immer wieder vor, wähle **„Auf … immer entfernen“**. Er verschwindet dann künftig automatisch.
4. Mit **Fertig** oder Esc beendest du den Modus.

Gemerkte Regeln kannst du in den Einstellungen ansehen, löschen und als Datei exportieren. So eine Datei kann später helfen, die festen Regeln der Erweiterung zu verbessern.

## Die Exporte im Menü „Mehr“

| Aktion | Was passiert |
|---|---|
| **PDF direkt im Ablageordner speichern** | Das PDF entsteht ohne Druckdialog und landet in `Downloads\Artikel`. Beim ersten Mal fragt der Browser nach der Berechtigung „Debugger“, die zum Erzeugen des PDFs nötig ist. Während der Erzeugung blendet der Browser kurz einen Hinweis ein. |
| **EPUB herunterladen** | Ein E-Book mit Cover, Inhaltsverzeichnis und eingebetteten Bildern. Läuft auf Kindle, tolino, Kobo, reMarkable und Apple Books. Beim ersten Mal fragt der Browser nach Zugriff auf Webseiten, um die Bilder zu laden. Wird er abgelehnt, entsteht das EPUB ohne Bilder. |
| **An Kindle senden** | Speichert das EPUB, öffnet Amazons „Send to Kindle“-Seite und zeigt die Datei im Explorer. Du ziehst sie nur noch auf die Seite. |
| **An reMarkable senden** | Wie oben, mit der reMarkable-Webseite (*Import*). Standardformat ist PDF und kann in den Einstellungen auf EPUB umgestellt werden. Für reMarkable passt die Vorlage *E-Reader (A5)* am besten. |
| **An tolino senden** | Wie oben, mit dem tolino-Webreader. Datei in den Webreader ziehen, die tolino-Cloud synchronisiert sie dann auf den Reader. |
| **In Notion speichern** | Legt eine Notion-Seite mit dem ganzen Artikel an: Absätze, Überschriften, Zitate und Bilder als echte Notion-Blöcke, dazu der Link zum Original. |

Warum es bei Kindle, reMarkable und tolino noch das Hineinziehen braucht: Keiner der drei Anbieter hat eine offizielle Schnittstelle, über die eine Erweiterung direkt hochladen darf. Der Upload über die offizielle Webseite ist der zuverlässige Weg.

## Einstellungen

Über **Mehr ▾ → Einstellungen …** oder Rechtsklick auf das Symbol → *Erweiterungsoptionen*:

- **Ablageordner** (Standard `Artikel`, liegt unter `Downloads`)
- **Bilder ins EPUB einbetten** (an/aus)
- **Upload-Seiten** für Kindle, reMarkable und tolino. Für ein Amazon.com-Konto die Kindle-Adresse auf `https://www.amazon.com/sendtokindle` ändern.
- **reMarkable-Format** PDF oder EPUB
- **Notion-Zugang** (siehe unten)

## Automatisch in OneDrive oder Google Drive ablegen

Die Erweiterung speichert in `Downloads\Artikel`. Damit die Dateien von selbst in der Cloud landen, verknüpfst du diesen Ordner einmalig mit deiner Cloud-Synchronisation:

**OneDrive:** Den Ordner `Downloads\Artikel` vorher löschen oder umbenennen, falls er schon existiert. Dann in PowerShell (ohne Administratorrechte):

```powershell
New-Item -ItemType Directory -Force "$env:OneDrive\Artikel" | Out-Null
New-Item -ItemType Junction -Path "$env:USERPROFILE\Downloads\Artikel" -Target "$env:OneDrive\Artikel"
```

Danach ist `Downloads\Artikel` nur ein Verweis auf `OneDrive\Artikel`. Alles, was die Erweiterung dort speichert, synchronisiert OneDrive.

**Google Drive (Drive for desktop):** In den Einstellungen von Drive for desktop unter *Mein Laptop/PC* → *Ordner hinzufügen* den Ordner `Downloads\Artikel` auswählen und *Mit Google Drive synchronisieren* wählen.

## Notion einrichten

1. Auf <https://www.notion.so/profile/integrations> eine **interne Integration** anlegen und das Token kopieren (beginnt mit `ntn_` oder `secret_`).
2. In Notion die Zielseite oder Zieldatenbank öffnen → **•••** → **Verbindungen** → deine Integration hinzufügen.
3. In den Einstellungen der Erweiterung Token und Link der Seite oder Datenbank eintragen.

Bei einer **Seite** wird jeder Artikel eine Unterseite. Bei einer **Datenbank** wird jeder Artikel ein Eintrag. Gibt es dort eine URL- oder Datumsspalte, werden Link und Erscheinungsdatum eingetragen. Ideal ist eine Leseliste mit den Spalten *Name*, *URL* und *Datum*.

Bilder übernimmt Notion als verlinkte Bilder von der Zeitungsseite. Das Token wird nur lokal in diesem Browser gespeichert.

## Anpassen

- **Regeln pro Website:** in `extract.js` in der Liste `SITES`. Unter `remove` stehen CSS-Selektoren, die vor dem Auslesen entfernt werden.
- **Füllsätze** wie „Advertisement“, „Image“ oder „Listen · 8:37 min“: in `view.js` in der Liste `JUNK`.
- **Eigenwerbung** der Zeitungen (z. B. „How The Times decides…“): in `view.js` in der Liste `PROMO`.
- **Ende des Artikels:** Ab Zwischenüberschriften wie „More in …“, „Editors’ Picks“ oder „Mehr zum Thema“ wird abgeschnitten, sofern danach kaum noch Fließtext folgt. Die Liste heißt `END_MARKER` in `view.js`.
- Der **Hinweis auf die Druckausgabe** („A version of this article appears in print…“) wird zu einer Zeile zusammengefasst und unten bei der Quelle angezeigt.
- **Layout und Vorlagen:** in `view.css`.
- **EPUB-Layout:** in `epub.js` im `CSS`-Block.

## Grenzen

- Interaktive Grafiken, Videos und eingebettete Tweets fehlen. Übernommen werden nur Text und Bilder.
- Die Druckansicht ist nur für die aktuelle Browsersitzung gespeichert.
- Auf Browser-internen Seiten (`edge://…`) und im PDF-Viewer geht es nicht. Dann zeigt das Symbol kurz ein rotes „!“.
- Edge zeigt beim Start gelegentlich einen Hinweis zu Erweiterungen im Entwicklermodus. Den kannst du schließen.

## Testkopien für bessere Regeln

Für Medien hinter einer Paywall oder einer Cookie-Wand lassen sich feste Regeln nur mit echten Seiten entwickeln:

1. Artikel ganz normal (eingeloggt) öffnen, bis zum Ende scrollen und auf das Symbol klicken.
2. In der Druckansicht **Mehr ▾ → Testkopie für Regel-Entwicklung speichern** wählen. Die Datei landet in `Downloads\Artikel\_testkopien`.
3. Die Dateien nach `test\fixtures` in diesem Ordner kopieren.

Die Testkopien enthalten den vollen Artikel. Sie dienen nur als lokale Testdaten und dürfen nicht weitergegeben oder mitveröffentlicht werden. Der Ordner `test` gehört bei einer Veröffentlichung im Store nicht ins Paket.

**Stand der festen Regeln** (geprüft mit Testkopien):

| Medium | Stand |
|---|---|
| Guardian, BBC, Handelsblatt, NZZ | geprüft, sauber |
| SPIEGEL, SZ | nur frei lesbare Artikel geprüft, SPIEGEL+ und SZ Plus fehlen noch |
| NYT | per nachgebautem Testartikel und deinem Export geprüft |
| Bloomberg, WSJ, FT, Economist, WaPo, Atlantic, New Yorker, AP, Reuters, ZEIT, FAZ | noch keine Testkopien, je 2–3 Artikel nötig |

## Testumgebung

Testserver starten (in PowerShell, in diesem Ordner):

```powershell
.\test\serve.ps1 -Root . -Port 8772
```

Dann `http://localhost:8772/test/runner.html` öffnen. Alle Testkopien laufen dort durch genau denselben Code wie in der Erweiterung, und verdächtige Reste werden markiert. Frei zugängliche Seiten lassen sich mit `.\test\fetch-fixture.ps1 -Url … -Name guardian-3` als Testkopie holen.

## Testmodus

`view.html` über einen lokalen Webserver geöffnet (ohne Erweiterung) rendert den Beispielartikel aus `test/sample.js`. Einstellungen gehen per URL, z. B. `view.html?template=magazine&font=garamond&cols=2`. Mit `?sample=nyt` wird ein Testartikel im Aufbau einer NYT-Seite geladen (`test/sample-nyt.js`). Er enthält die typischen Störer und hat einen erfundenen Text. Den Testserver startest du mit `test\serve.ps1 -Root . -Port 8772`.

## Lizenz

- `lib/Readability.js` stammt von Mozilla (Apache License 2.0, Version 0.6.0).
- `lib/pdfjs/` ist Mozillas PDF.js (Apache License 2.0, Version 4.10.38). Die Standardschriften darin haben eigene freie Lizenzen (Foxit, Liberation), siehe die Lizenzdateien im Ordner.

Zum Testen: `view.html?pdf=test/pdfs/<datei>.pdf` über den Testserver öffnen. Die Test-PDFs und Testkopien gehören nicht in ein veröffentlichtes Paket.
