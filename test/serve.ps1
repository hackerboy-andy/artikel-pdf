# Kleiner lokaler Testserver (nur für die Entwicklung).
#   GET  /…                 liefert Dateien aus -Root
#   GET  /__fixtures        Liste der Testkopien in test/fixtures (JSON)
#   POST /__fixture?name=x  speichert den Request-Body als test/fixtures/x.html
param([string]$Root, [int]$Port = 8772)

$Root = [IO.Path]::GetFullPath($Root)
$fixtures = Join-Path $Root 'test\fixtures'
New-Item -ItemType Directory -Force $fixtures | Out-Null
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8'; '.pdf'='application/pdf'; '.css'='text/css; charset=utf-8'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.json'='application/json' }

$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
Write-Host "Serving $Root on http://localhost:$Port/"

function Send($ctx, [int]$status, [string]$type, [byte[]]$bytes) {
  $r = $ctx.Response
  $r.StatusCode = $status
  $r.Headers.Add('Access-Control-Allow-Origin', '*')
  $r.Headers.Add('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  $r.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
  $r.Headers.Add('Access-Control-Allow-Private-Network', 'true')
  $r.Headers.Add('Cache-Control', 'no-store')
  if ($type) { $r.ContentType = $type }
  if ($bytes) { $r.OutputStream.Write($bytes, 0, $bytes.Length) }
  $r.Close()
}

while ($l.IsListening) {
  $ctx = $l.GetContext()
  try {
    $req = $ctx.Request
    $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
    $utf8 = New-Object Text.UTF8Encoding($false)

    if ($req.HttpMethod -eq 'OPTIONS') { Send $ctx 204 $null $null; continue }

    if ($rel -eq '__fixtures') {
      $list = @(Get-ChildItem $fixtures -Filter *.html | Sort-Object Name | ForEach-Object { $_.BaseName })
      Send $ctx 200 'application/json' $utf8.GetBytes((ConvertTo-Json -InputObject $list -Compress))
      continue
    }

    if ($rel -eq '__fixture' -and $req.HttpMethod -eq 'POST') {
      $name = ($req.QueryString['name'] -replace '[^a-zA-Z0-9._-]', '-')
      if (-not $name) { Send $ctx 400 'text/plain' $utf8.GetBytes('name fehlt'); continue }
      $reader = New-Object IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)
      $body = $reader.ReadToEnd()
      [IO.File]::WriteAllText((Join-Path $fixtures "$name.html"), $body, $utf8)
      Write-Host "Testkopie gespeichert: $name ($($body.Length) Zeichen)"
      Send $ctx 200 'text/plain' $utf8.GetBytes("ok $name")
      continue
    }

    if (-not $rel) { $rel = 'view.html' }
    $path = [IO.Path]::GetFullPath((Join-Path $Root $rel))
    if ($path.StartsWith($Root) -and (Test-Path $path -PathType Leaf)) {
      $ext = [IO.Path]::GetExtension($path).ToLower()
      $type = $(if ($types[$ext]) { $types[$ext] } else { 'application/octet-stream' })
      Send $ctx 200 $type ([IO.File]::ReadAllBytes($path))
    } else {
      Send $ctx 404 'text/plain' $utf8.GetBytes('nicht gefunden')
    }
  } catch {
    Write-Host "Fehler: $($_.Exception.Message)"
    try { $ctx.Response.Close() } catch {}
  }
}
