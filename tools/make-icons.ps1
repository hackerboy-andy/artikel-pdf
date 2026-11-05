# Zeichnet das Symbol der Erweiterung (dunkles Quadrat mit Textblatt) als PNG.
#   .\tools\make-icons.ps1 -OutDir icons -Sizes 16,32,48,128
#   .\tools\make-icons.ps1 -OutDir store\bilder -Sizes 300
param([string]$OutDir = 'icons', [int[]]$Sizes = @(16, 32, 48, 128))
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force $OutDir | Out-Null

foreach ($s in $Sizes) {
  $bmp = New-Object System.Drawing.Bitmap $s, $s
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)

  $r = [single]($s * 0.22)
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $w = [single]($s - 1)
  $path.AddArc(0, 0, $r, $r, 180, 90)
  $path.AddArc($w - $r, 0, $r, $r, 270, 90)
  $path.AddArc($w - $r, $w - $r, $r, $r, 0, 90)
  $path.AddArc(0, $w - $r, $r, $r, 90, 90)
  $path.CloseFigure()
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 34, 34, 34))), $path)

  $px = [single]($s * 0.24); $py = [single]($s * 0.16)
  $pw = [single]($s * 0.52); $ph = [single]($s * 0.68)
  $g.FillRectangle([System.Drawing.Brushes]::White, $px, $py, $pw, $ph)

  $ink = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 34, 34, 34))
  $grey = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 150, 150, 150))
  $lh = [Math]::Max(1, [single]($s * 0.055))
  $mx = $px + [single]($s * 0.07); $lw = $pw - [single]($s * 0.14)
  $g.FillRectangle($ink, $mx, $py + [single]($s * 0.09), $lw * 0.8, [Math]::Max(1.5, $lh * 1.6))
  $y = $py + [single]($s * 0.24)
  for ($i = 0; $i -lt 4; $i++) {
    $len = if ($i -eq 3) { $lw * 0.6 } else { $lw }
    $g.FillRectangle($grey, $mx, $y, $len, $lh)
    $y += [single]($s * 0.11)
  }

  $name = if ($Sizes.Count -eq 1 -and $s -ge 300) { "logo-$s.png" } else { "icon$s.png" }
  $bmp.Save((Join-Path (Resolve-Path $OutDir) $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}
