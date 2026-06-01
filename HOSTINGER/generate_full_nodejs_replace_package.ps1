$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$hostingerRoot = Join-Path $root 'HOSTINGER'
$timestamp = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
$dest = Join-Path $hostingerRoot $timestamp
$nodejsDest = Join-Path $dest 'nodejs'
$serverPublic = Join-Path $root 'server\public'
$distDir = Join-Path $root 'dist'

function Invoke-RoboCopy {
  param(
    [Parameter(Mandatory = $true)][string]$Source,
    [Parameter(Mandatory = $true)][string]$Destination,
    [string[]]$ExtraArgs = @()
  )

  New-Item -ItemType Directory -Path $Destination -Force | Out-Null
  $args = @($Source, $Destination, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP') + $ExtraArgs
  & robocopy @args | Out-Host
  if ($LASTEXITCODE -gt 7) {
    throw "Falha ao copiar de '$Source' para '$Destination' com robocopy. Codigo: $LASTEXITCODE"
  }
}

Write-Host 'Gerando build do frontend...'
Push-Location $root
try {
  npm run build
  if ($LASTEXITCODE -ne 0) {
    throw 'Falha no build do frontend.'
  }
} finally {
  Pop-Location
}

Write-Host 'Atualizando server/public...'
if (Test-Path $serverPublic) {
  Get-ChildItem -Path $serverPublic -Force | Remove-Item -Recurse -Force
} else {
  New-Item -ItemType Directory -Path $serverPublic -Force | Out-Null
}
Copy-Item -Path (Join-Path $distDir '*') -Destination $serverPublic -Recurse -Force

Write-Host 'Criando pasta nodejs completa...'
New-Item -ItemType Directory -Path $nodejsDest -Force | Out-Null
Invoke-RoboCopy -Source (Join-Path $root 'server') -Destination $nodejsDest -ExtraArgs @('/XD', 'node_modules')

$summary = @(
  'Pasta nodejs completa para substituicao total na Hostinger.',
  '',
  'Conteudo incluido:',
  '- backend completo',
  '- public com o build atual do frontend',
  '- uploads',
  '- arquivos .env, .env.production, .env.staging e .env.development',
  '',
  'Apos substituir, reinicie a app Node no painel da Hostinger.',
  'Se a Hostinger nao reinstalar dependencias automaticamente, rode npm install --omit=dev.'
)

Set-Content -Path (Join-Path $dest 'LEIA-ME-NODEJS-COMPLETA.txt') -Value $summary -Encoding UTF8

Write-Host 'Pasta pronta:'
Write-Host $dest
