# Datenschutz-Angaben in den Stores

## Chrome Web Store – Reiter „Datenschutzpraktiken“

**Einziger Zweck / Single purpose:** Text aus `berechtigungen.md` übernehmen.

**Begründungen der Berechtigungen:** Tabelle aus `berechtigungen.md` übernehmen, je ein Feld pro Berechtigung.

**Remote-Code:** „Nein, ich verwende keinen Remote-Code“.

**Datennutzung – welche Nutzerdaten erhebt die Erweiterung?**
Google fragt hier nach Daten, die die Erweiterung *erhebt oder überträgt*. Ehrlich und auf der sicheren Seite:

| Kategorie | Ankreuzen? | Warum |
|---|---|---|
| Personenbezogene Daten, Gesundheit, Finanzen, Standort, Kommunikation, Nutzeraktivität, Webprotokoll | nein | wird nicht erhoben |
| **Authentifizierungsinformationen** | **ja** | Notion-Token (nur lokal gespeichert, nur an Notion gesendet) |
| **Website-Inhalte** | **ja** | Artikeltext wird gelesen; bei „In Notion speichern“ an Notion übertragen |

**Die drei Bestätigungen** (alle drei ankreuzen, sie treffen zu):
- Ich verkaufe oder übertrage Nutzerdaten nicht an Dritte, außer für die zugelassenen Anwendungsfälle.
- Ich verwende oder übertrage Nutzerdaten nicht für Zwecke, die nichts mit dem einzigen Zweck zu tun haben.
- Ich verwende oder übertrage Nutzerdaten nicht zur Bestimmung der Kreditwürdigkeit oder für Kredite.

**URL der Datenschutzerklärung:** öffentliche Adresse, unter der `datenschutz.html` liegt (siehe unten).

## Microsoft Edge Add-ons – Partner Center

- **Datenschutzrichtlinie erforderlich?** Ja (die Erweiterung verarbeitet Website-Inhalte und optional einen Zugangstoken) → URL eintragen.
- **Hinweise für die Zertifizierung:** Englischen Text aus `berechtigungen.md` (Single purpose + Tabelle) hineinkopieren und ergänzen:
  > No account or test credentials are needed. To test: open any news article, click the extension icon, then use the "Mehr" menu for PDF/EPUB export. To test PDF conversion, open any PDF (e.g. an arXiv paper) and click the icon.

## Datenschutzerklärung veröffentlichen

Die Stores brauchen eine **öffentlich erreichbare** Adresse ohne Login. Einfache Wege:
1. **GitHub Pages:** Neues öffentliches Repository, `datenschutz.html` als `index.html` hochladen und Pages einschalten. Kostenlos, die Adresse bleibt stabil.
2. **Eigene Webseite oder Uni-Webspace:** Datei hochladen. Die Uni nur nutzen, wenn das zur Dienstaufgabe passt.
3. **Öffentliche Notion- oder Google-Sites-Seite:** Text hineinkopieren und „im Web veröffentlichen“.

Vorher die Platzhalter **[NAME]** und **[E-MAIL-ADRESSE]** ersetzen. Die Anschrift brauchst du nur, wenn du als Händler veröffentlichst.

## EU-Händlerangabe (beide Stores)

- **Kostenlos und ohne Gewinnabsicht** (z. B. nur fürs Team): „**Kein Händler**“ / „Non-trader“. Dann werden keine Adressdaten öffentlich angezeigt.
- **Später mit Bezahlversion:** auf „Händler“ umstellen. Dann sind Name, Anschrift, E-Mail und Telefon im Store öffentlich sichtbar.
