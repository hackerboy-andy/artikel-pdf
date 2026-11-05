# Berechtigungen begründen (Chrome: Reiter „Datenschutz“, Edge: Feld „Hinweise für Zertifizierung“)

Die Stores wollen die Begründungen auf Englisch. Die deutsche Erklärung darunter ist nur für dich.

## Single purpose / Einziger Zweck

> Converts the article or PDF the user is currently viewing into a clean, readable version that can be saved as PDF or EPUB, printed, or sent to the user's e-reader or Notion workspace.

## Permission justifications

| Permission | Justification (zum Kopieren) |
|---|---|
| `activeTab` | Used only when the user clicks the extension icon or presses the shortcut, to read the article or PDF in the current tab. No access to other tabs or in the background. |
| `scripting` | Injects the bundled article extractor (Mozilla Readability) into the current tab after the user clicks the icon, to extract the article text and metadata. Also used to save a local test copy of the page when the user explicitly requests it. |
| `storage` | Stores user settings (template, font, export folder), site cleanup rules created by the user, and the optional Notion token locally in the browser. Session storage temporarily holds the extracted article for the print view. |
| `downloads` | Saves the generated PDF or EPUB file into a subfolder of the user's download folder and shows it in the file explorer, when the user chooses an export. |
| Host permission `file:///*` | Lets the extension read a local PDF file the user has opened in the browser, to convert it into an e-book. Only effective if the user enables "Allow access to file URLs". |
| Optional `debugger` | Requested only when the user chooses "Save PDF directly to folder". Used solely to call Page.printToPDF on the extension's own print-view tab. Never attached to web pages. |
| Optional host permission `<all_urls>` | Requested only when the user exports an EPUB with images, to download the article's images and embed them in the e-book file. |
| Optional host permission `https://api.notion.com/*` | Requested only when the user chooses "Save to Notion", to create a page in the user's own Notion workspace via the official Notion API. |

**Remote code:** No. All code is bundled in the package (including Mozilla Readability and PDF.js). No code is loaded from external servers and nothing is evaluated dynamically.

## Deutsch – was jede Berechtigung tut

- **activeTab:** Nur beim Klick auf das Symbol darf die Erweiterung den aktuellen Tab lesen.
- **scripting:** Damit wird der Artikel-Ausleser in die Seite gesetzt.
- **storage:** Speichert Einstellungen, eigene Aufräum-Regeln und den Notion-Token, alles lokal.
- **downloads:** Damit PDFs und EPUBs direkt im Ablageordner landen.
- **file:///\*:** Damit lokale PDFs gelesen werden können. Das wirkt nur mit dem Schalter „Zugriff auf Datei-URLs“.
- **debugger (optional):** Nur für „PDF direkt speichern“ und nur auf der eigenen Druckansicht. Diese Berechtigung prüfen die Stores am strengsten. Falls die Prüfung hakt, kann man sie für den Store auch weglassen; dann bleibt das Speichern über den Druckdialog.
- **Webseiten-Zugriff (optional):** Nur, um Bilder ins EPUB zu laden.
- **Notion (optional):** Nur für „In Notion speichern“.
