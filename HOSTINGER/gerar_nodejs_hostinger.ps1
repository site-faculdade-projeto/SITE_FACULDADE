$ROOT = 'D:\Users\Public\SITE_FACUL\SITE-FACUL'
$KEEP = 3
$HOSTINGER = Join-Path $ROOT 'HOSTINGER'
$STAMP = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
$DEPLOY = Join-Path $HOSTINGER $STAMP
$NODE = Join-Path $DEPLOY 'nodejs'
$SERVER = Join-Path $ROOT 'server'

New-Item -ItemType Directory -Force -Path $NODE | Out-Null

# Este projeto usa deploy separado na Hostinger:
# - public_html = frontend
# - nodejs = backend
# Por isso, a pasta nodejs nao recebe o build do dist.
robocopy $SERVER $NODE /E /XD node_modules uploads public /XF .env .env.test | Out-Null
if ($LASTEXITCODE -gt 7) {
  throw 'Falha ao copiar os arquivos do backend.'
}

Remove-Item (Join-Path $NODE '.env'), (Join-Path $NODE '.env.test') -Force -ErrorAction SilentlyContinue

Get-ChildItem $HOSTINGER -Directory |
  Where-Object { $_.Name -match '^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$' } |
  Sort-Object Name -Descending |
  Select-Object -Skip $KEEP |
  Remove-Item -Recurse -Force

Write-Host ''
Write-Host 'Pasta pronta para subir na Hostinger:' -ForegroundColor Green
Write-Host $NODE
Write-Host "Mantidos apenas os ultimos $KEEP backups locais em HOSTINGER." -ForegroundColor Yellow
Write-Host 'Entry file da Node App: server.js | Node: 20.x ou 22.x | Frontend separado em public_html' -ForegroundColor Yellow
