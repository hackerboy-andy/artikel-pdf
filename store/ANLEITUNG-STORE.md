# Veröffentlichung in Chrome Web Store und Edge Add-ons – Schritt für Schritt

Alles liegt in diesem Ordner `store\` bereit:

| Datei | Wofür |
|---|---|
| `..\dist\artikel-pdf-1.0.0.zip` | das Paket zum Hochladen (mit `.\tools\build-zip.ps1` neu bauen) |
| `..\dist\artikel-pdf-1.0.0-ohne-debugger.zip` | Ersatz, falls eine Prüfung die `debugger`-Berechtigung ablehnt |
| `eintrag-de.md`, `listing-en.md` | Texte für den Store-Eintrag |
| `berechtigungen.md` | Zweck und Begründung jeder Berechtigung (Englisch zum Kopieren) |
| `datenschutz.html` | Datenschutzerklärung, muss öffentlich erreichbar sein |
| `datenschutz-formular.md` | was du in den Datenschutz-Formularen ankreuzt |
| `bilder\1-…4-*.png` | 4 Screenshots in 1280×800 |
| `bilder\werbebild-440x280.png` | kleines Werbebild (Chrome Pflicht, Edge optional) |
| `bilder\logo-300.png` | Logo für Edge (300×300) |

---

**Datenschutzerklärung (online):** https://hackerboy-andy.github.io/artikel-pdf-datenschutz/
Quelle: öffentliches Repo `hackerboy-andy/artikel-pdf-datenschutz`. Zum Ändern `store\datenschutz.html` anpassen, als `index.html` dorthin kopieren und pushen.
**Code:** privates Repo https://github.com/hackerboy-andy/artikel-pdf

## 0. Vorbereitung (erledigt)

1. In `datenschutz.html` die Platzhalter **[NAME]** und **[E-MAIL-ADRESSE]** ersetzen. **[ANSCHRIFT]** nur ausfüllen, wenn du als Händler veröffentlichst, sonst die Zeile löschen.
2. `datenschutz.html` öffentlich ablegen, am einfachsten mit **GitHub Pages**:
   1. Auf github.com ein öffentliches Repository anlegen, z. B. `artikel-pdf-datenschutz`.
   2. Die Datei als `index.html` hochladen.
   3. Unter *Settings → Pages* den Branch `main` auswählen und speichern.
   4. Nach etwa 1 Minute ist sie unter `https://<dein-name>.github.io/artikel-pdf-datenschutz/` erreichbar.
3. Paket frisch bauen (in PowerShell im Projektordner):
   ```powershell
   .\tools\build-zip.ps1
   ```

## 1. Chrome Web Store (ca. 45 Minuten, Prüfung meist 1–7 Tage)

1. **Konto:** <https://chrome.google.com/webstore/devconsole> mit einem Google-Konto öffnen. Einmalig 5 $ zahlen. Die Bestätigung in zwei Schritten muss im Google-Konto aktiv sein.
2. **Konto-Einstellungen:** Kontakt-E-Mail bestätigen. Bei *Händlerstatus* „**Kein Händler**“ wählen (kostenlos, ohne Gewinnabsicht).
3. **Neues Element** → `artikel-pdf-1.0.0.zip` hochladen.
4. Reiter **Store-Eintrag**:
   - Beschreibung aus `eintrag-de.md`
   - Kategorie *Produktivität → Tools*, Sprache *Deutsch*
   - Screenshots: die 4 Bilder aus `bilder\`
   - Kleine Werbekachel: `werbebild-440x280.png`
   - Optional über *Lokalisierung* eine englische Fassung aus `listing-en.md` ergänzen
5. Reiter **Datenschutzpraktiken**: alles laut `datenschutz-formular.md` und `berechtigungen.md` ausfüllen, dazu die URL der Datenschutzerklärung.
6. Reiter **Vertrieb**:
   - **Fürs Team:** Sichtbarkeit „**Nicht gelistet**“. Dann findet niemand die Erweiterung über die Suche, aber alle mit dem Link können sie installieren.
   - Später öffentlich: einfach auf „Öffentlich“ umstellen
   - Regionen: alle; Preis: kostenlos
7. **Zur Überprüfung einreichen.** Du bekommst eine E-Mail, sobald sie freigegeben ist.

## 2. Microsoft Edge Add-ons (ca. 45 Minuten, Prüfung meist 3–7 Werktage)

1. **Konto:** <https://partner.microsoft.com/dashboard/microsoftedge> öffnen und mit einem Microsoft-Konto als **Einzelperson** registrieren (kostenlos). Ein privates Konto ist besser als das Uni-Konto.
2. **Neue Erweiterung erstellen** → dasselbe ZIP hochladen.
3. **Verfügbarkeit:**
   - Sichtbarkeit „**Ausgeblendet**“ (*Hidden*): nur über den direkten Link auffindbar, ideal fürs Team
   - Märkte: alle
4. **Eigenschaften:**
   - Kategorie *Produktivität*
   - Datenschutzrichtlinie erforderlich: **Ja** → URL eintragen
   - Support-Kontakt: deine E-Mail
5. **Store-Einträge → Deutsch:**
   - Beschreibung aus `eintrag-de.md`
   - Logo: `logo-300.png`
   - Kleine Werbekachel: `werbebild-440x280.png`
   - Screenshots: die 4 Bilder
6. **Hinweise für die Zertifizierung:** den englischen Text aus `datenschutz-formular.md` einfügen.
7. **Veröffentlichen.**

## 3. Wenn eine Prüfung die `debugger`-Berechtigung ablehnt

Variante ohne `debugger` bauen und als neue Version hochladen:

```powershell
.\tools\build-zip.ps1 -OhneDebugger
```

Vorher in `manifest.json` die Versionsnummer erhöhen (z. B. `1.0.1`). In dieser Variante verschwindet „PDF direkt im Ablageordner speichern“ automatisch. Speichern über den Druckdialog funktioniert weiter, und „An reMarkable senden“ nimmt EPUB statt PDF.

---

## 4. Verteilung an dein Team

**Empfohlen: nicht gelistet bzw. ausgeblendet veröffentlichen und den Link teilen.**
- Jede Person öffnet den Link und klickt auf „Hinzufügen“. Fertig.
- **Updates kommen automatisch:** Du lädst eine neue Version hoch, und nach der Prüfung erhalten alle sie ohne eigenes Zutun.
- **Edge-Nutzer:** Sie können auch den Chrome-Link nutzen. Edge fragt dann einmal „Erweiterungen aus anderen Stores zulassen“. Bequemer ist aber der Edge-Link.

**Kurze Nachricht an das Team (Vorlage):**
> Ich habe eine Browser-Erweiterung gebaut, die Artikel und PDFs ohne Werbung als saubere PDF- oder EPUB-Datei speichert – auch für Kindle, tolino und reMarkable. Installation: Edge → [EDGE-LINK], Chrome → [CHROME-LINK]. Danach auf einem Artikel auf das Symbol klicken (oder Alt+Shift+P). Für lokale PDFs unter edge://extensions bei der Erweiterung → Details „Zugriff auf Datei-URLs zulassen“ einschalten.

**Auf von der IT verwalteten Rechnern:**
- Manche Dienstrechner erlauben nur freigegebene Erweiterungen. Dann muss die IT die Erweiterung auf ihre Freigabeliste setzen (Richtlinie *ExtensionInstallAllowlist*) oder sie automatisch verteilen (*ExtensionInstallForcelist*).
- Dafür braucht sie nur die **Erweiterungs-ID**. Die steht nach der Veröffentlichung im Store-Link, z. B. `…/detail/artikel-als-pdf/<ID>`.

**Übergangslösung bis zur Freigabe** (ohne automatische Updates):
1. Das ZIP aus `dist\` verteilen.
2. Jede Person entpackt es in einen festen Ordner.
3. Unter `edge://extensions` den Entwicklermodus einschalten und „Entpackte Erweiterung laden“ wählen.

Das klappt nur, wenn der Entwicklermodus nicht gesperrt ist. Edge zeigt dann beim Start gelegentlich einen Hinweis.

**Einstellungen pro Person:** Ablageordner, Notion-Token und gemerkte Aufräum-Regeln sind persönlich und werden nicht geteilt. Gemerkte Regeln lassen sich in den Einstellungen exportieren. Wer gute Regeln hat, kann die Datei schicken; daraus werden feste Regeln für alle.

## 5. Updates veröffentlichen

1. In `manifest.json` die Version erhöhen (`1.0.0` → `1.0.1`).
2. Paket neu bauen:
   ```powershell
   .\tools\build-zip.ps1
   ```
3. Im jeweiligen Dashboard „Neues Paket hochladen“ und einreichen.

Nach der Prüfung bekommt das ganze Team das Update automatisch.
