# Artikel als PDF

Browser-Erweiterung für Edge und Chrome: Artikel und PDFs ohne Werbung und Ballast als saubere PDF- oder EPUB-Datei speichern – zum Drucken oder für Kindle, tolino, reMarkable und Notion.

- **Druckansicht** mit vier Vorlagen, Schriftwahl, ein-/zweispaltig
- **Export:** PDF, EPUB (mit Cover und Bildern), Senden an E-Reader, Notion
- **PDF → E-Book:** Paper und Fachartikel werden neu gesetzt (Spalten, Überschriften, Fußnoten, Literatur; Abbildungen, Tabellen und Formeln als Bildausschnitte)
- **Aufräumen per Klick** mit gemerkten Regeln pro Website
- Läuft komplett lokal, kein Server, kein Tracking

## Ordner

| Pfad | Inhalt |
|---|---|
| Wurzel, `icons\`, `lib\` | die Erweiterung selbst |
| `tools\` | Build-Skript (`build-zip.ps1`), Icons, Store-Bilder |
| `store\` | Store-Texte, Datenschutzerklärung, Screenshots, Anleitung für die Veröffentlichung |
| `test\` | Testserver und Testumgebung (Testkopien und Test-PDFs liegen nicht im Repository) |
| `ANLEITUNG.md` | Bedienung, Installation, Anpassen |

## Paket bauen

```powershell
.\tools\build-zip.ps1
```

Erzeugt `dist\artikel-pdf-<version>.zip` für den Chrome Web Store und Edge Add-ons.

## Lizenzen von Drittkomponenten

Siehe `THIRD_PARTY_NOTICES.txt` (Mozilla Readability und PDF.js, Apache License 2.0).
