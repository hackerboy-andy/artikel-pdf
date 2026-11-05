# Rendert die Werbekacheln neu und wandelt alle Store-Bilder in 24-Bit-PNG ohne Alpha-Kanal um
# (Chrome Web Store verlangt "JPEG oder 24-Bit-PNG, kein Alpha").
#   .\tools\store-bilder.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$bilder = Join-Path $root 'store\bilder'
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$profile = Join-Path $env:TEMP 'artikel-pdf-store-bilder'

# 1) Werbekacheln aus HTML rendern
$tiles = @(
  @{ html = 'store\werbebild.html'; out = 'werbebild-440x280.png'; size = '440,280' },
  @{ html = 'store\werbebild-gross.html'; out = 'werbebild-gross-1400x560.png'; size = '1400,560' }
)
foreach ($t in $tiles) {
  $src = ([Uri](Join-Path $root $t.html)).AbsoluteUri
  Start-Process -FilePath $edge -Wait -ArgumentList @('--headless=new', '--disable-gpu', "--user-data-dir=$profile", '--hide-scrollbars',
    '--force-device-scale-factor=1', "--window-size=$($t.size)", '--virtual-time-budget=2000', "--screenshot=$(Join-Path $bilder $t.out)", $src)
}

# 2) Alle PNGs auf weissen Hintergrund flach rechnen und als 24-Bit-PNG speichern
Add-Type -AssemblyName System.Drawing
foreach ($f in Get-ChildItem $bilder -Filter *.png) {
  $img = [System.Drawing.Image]::FromFile($f.FullName)
  $bmp = New-Object System.Drawing.Bitmap $img.Width, $img.Height, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::White)
  $g.DrawImage($img, 0, 0, $img.Width, $img.Height)
  $g.Dispose(); $img.Dispose()
  $tmp = "$($f.FullName).tmp"
  $bmp.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Move-Item $tmp $f.FullName -Force
}

# 3) Pruefen
foreach ($f in Get-ChildItem $bilder -Filter *.png) {
  $img = [System.Drawing.Image]::FromFile($f.FullName)
  '{0,-32} {1,5} x {2,-5} {3}' -f $f.Name, $img.Width, $img.Height, $img.PixelFormat
  $img.Dispose()
}
