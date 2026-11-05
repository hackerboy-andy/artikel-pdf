# Baut das Paket für Chrome Web Store / Edge Add-ons: dist\artikel-pdf-<version>.zip
# Enthalten ist nur, was die Erweiterung zum Laufen braucht (Positivliste) –
# Testkopien, Beispiele, Store-Unterlagen und Werkzeuge bleiben draußen.
#   .\tools\build-zip.ps1
#   .\tools\build-zip.ps1 -OhneDebugger   (Variante ohne die optionale debugger-Berechtigung,
#                                          falls die Store-Pruefung sie ablehnt; "PDF direkt
#                                          speichern" wird dann automatisch ausgeblendet)
param([switch]$OhneDebugger)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$manifest = Get-Content (Join-Path $root 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$version = $manifest.version

# Positivliste: Dateien und Ordner im Paket
$include = @(
  'manifest.json', 'background.js', 'extract.js', 'cleanup.js', 'cleanmode.js', 'exporters.js',
  'epub.js', 'notion.js', 'pdfconvert.js', 'view.html', 'view.css', 'view.js',
  'options.html', 'options.css', 'options.js', 'THIRD_PARTY_NOTICES.txt',
  'icons', 'lib'
)

$dist = Join-Path $root 'dist'
$stage = Join-Path $dist "stage-$version"
$zip = Join-Path $dist "artikel-pdf-$version.zip"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force $stage | Out-Null

foreach ($item in $include) {
  $src = Join-Path $root $item
  if (-not (Test-Path $src)) { throw "Fehlt: $item" }
  Copy-Item $src (Join-Path $stage $item) -Recurse -Force
}

if ($OhneDebugger) {
  $mf = Join-Path $stage 'manifest.json'
  $json = Get-Content $mf -Raw -Encoding UTF8 | ConvertFrom-Json
  $json.optional_permissions = @($json.optional_permissions | Where-Object { $_ -ne 'debugger' })
  if (-not $json.optional_permissions.Count) { $json.PSObject.Properties.Remove('optional_permissions') }
  [IO.File]::WriteAllText($mf, ($json | ConvertTo-Json -Depth 10), (New-Object Text.UTF8Encoding($false)))
  $zip = Join-Path $dist "artikel-pdf-$version-ohne-debugger.zip"
}

# Sicherheitspruefung: nichts aus Test/Beispielen darf im Paket landen
$bad = Get-ChildItem $stage -Recurse -File | ForEach-Object { $_.FullName.Substring($stage.Length + 1) } |
  Where-Object { $_ -match '(^|\\)(test|beispiele|fixtures|pdfs|store|tools|dist)\\' -or $_ -match '\.(pdf|epub|md)$' }
if ($bad) { throw "Unerwuenschte Dateien im Paket: $($bad -join ', ')" }

# Prüfen, dass alle im Code verwendeten Dateien im Paket sind
$referenced = @('lib/Readability.js', 'lib/zip.js', 'lib/pdfjs/pdf.min.mjs', 'lib/pdfjs/pdf.worker.min.mjs', 'lib/pdfjs/standard_fonts/FoxitSerif.pfb')
foreach ($r in $referenced) { if (-not (Test-Path (Join-Path $stage $r))) { throw "Im Paket fehlt: $r" } }

if (Test-Path $zip) { Remove-Item $zip -Force }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
# Eintrag fuer Eintrag schreiben, damit die Pfade im ZIP "/" verwenden (Stores lehnen "\" teils ab)
$archive = [IO.Compression.ZipFile]::Open($zip, [IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($file in Get-ChildItem $stage -Recurse -File) {
    $entryName = $file.FullName.Substring($stage.Length + 1).Replace('\', '/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $entryName, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
} finally { $archive.Dispose() }
Remove-Item $stage -Recurse -Force

$z = [IO.Compression.ZipFile]::OpenRead($zip)
$count = $z.Entries.Count
$z.Dispose()
'Paket: {0}  ({1} Dateien, {2} KB)' -f $zip, $count, [math]::Round((Get-Item $zip).Length / 1KB)
