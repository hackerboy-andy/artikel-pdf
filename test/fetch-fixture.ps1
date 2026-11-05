# Lädt eine frei zugängliche Artikelseite als Testkopie nach test/fixtures/<Name>.html.
# Nur für lokale Tests – Testkopien nicht weitergeben oder veröffentlichen.
#   .\test\fetch-fixture.ps1 -Url https://… -Name guardian-1
# Seiten mit Bot-Schutz oder Cookie-Wand (AP, Reuters, ZEIT, FAZ, Paywall-Medien) werden NICHT
# so geholt, sondern über "Testkopie speichern" in der Erweiterung aus dem normalen Browser.
param([Parameter(Mandatory)] [string]$Url, [Parameter(Mandatory)] [string]$Name)

$dir = Join-Path $PSScriptRoot 'fixtures'
New-Item -ItemType Directory -Force $dir | Out-Null
$res = Invoke-WebRequest -UseBasicParsing -Uri $Url -Headers @{ 'Accept-Language' = 'de-DE,de;q=0.9,en;q=0.8' } -TimeoutSec 30
# Inhalt immer als UTF-8 lesen (Invoke-WebRequest rät sonst manchmal falsch).
$ms = New-Object IO.MemoryStream
$res.RawContentStream.Position = 0
$res.RawContentStream.CopyTo($ms)
$html = [Text.Encoding]::UTF8.GetString($ms.ToArray())

# Skripte (außer JSON-LD) und Styles entfernen, Original-URL vermerken.
$html = [regex]::Replace($html, '(?is)<script(?![^>]*application/ld\+json)[^>]*>.*?</script>', '')
$html = [regex]::Replace($html, '(?is)<style[^>]*>.*?</style>', '')
$meta = '<meta name="cleanprint-url" content="' + [Net.WebUtility]::HtmlEncode($Url) + '">'
$html = [regex]::Replace($html, '(?i)<head([^>]*)>', "<head`$1>$meta", 1)

$safe = $Name -replace '[^a-zA-Z0-9._-]', '-'
[IO.File]::WriteAllText((Join-Path $dir "$safe.html"), $html, (New-Object Text.UTF8Encoding($false)))
'{0,-22} {1,7} KB  {2}' -f $safe, [math]::Round($html.Length / 1KB), $Url
