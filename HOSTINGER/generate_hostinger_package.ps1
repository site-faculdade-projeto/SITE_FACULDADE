$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$hostingerRoot = Join-Path $root 'HOSTINGER'
$timestamp = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
$dest = Join-Path $hostingerRoot $timestamp
$nodejsDest = Join-Path $dest 'nodejs_ATUALIZAR_SEM_APAGAR'
$publicHtmlDest = Join-Path $dest 'public_html_SUBSTITUIR'
$envDest = Join-Path $dest 'env_exemplos'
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

Write-Host "Gerando build do frontend..."
Push-Location $root
try {
  npm run build
  if ($LASTEXITCODE -ne 0) {
    throw 'Falha no build do frontend.'
  }
} finally {
  Pop-Location
}

Write-Host "Atualizando server/public com o build atual..."
if (Test-Path $serverPublic) {
  Get-ChildItem -Path $serverPublic -Force | Remove-Item -Recurse -Force
} else {
  New-Item -ItemType Directory -Path $serverPublic -Force | Out-Null
}
Copy-Item -Path (Join-Path $distDir '*') -Destination $serverPublic -Recurse -Force

Write-Host "Criando pasta de deploy em $dest ..."
New-Item -ItemType Directory -Path $nodejsDest -Force | Out-Null
New-Item -ItemType Directory -Path $publicHtmlDest -Force | Out-Null
New-Item -ItemType Directory -Path $envDest -Force | Out-Null

Write-Host 'Copiando backend para nodejs_ATUALIZAR_SEM_APAGAR...'
Invoke-RoboCopy -Source (Join-Path $root 'server') -Destination $nodejsDest -ExtraArgs @('/XD', 'node_modules', '/XF', '.env', '.env.production', '.env.development', '.env.staging')

$pathsToRemove = @(
  (Join-Path $nodejsDest 'node_modules'),
  (Join-Path $nodejsDest '.env'),
  (Join-Path $nodejsDest '.env.production'),
  (Join-Path $nodejsDest '.env.development'),
  (Join-Path $nodejsDest '.env.staging')
)

foreach ($item in $pathsToRemove) {
  if (Test-Path $item) {
    Remove-Item -Path $item -Recurse -Force
  }
}

Write-Host 'Copiando frontend para public_html_SUBSTITUIR...'
Invoke-RoboCopy -Source $distDir -Destination $publicHtmlDest

Write-Host 'Copiando arquivos auxiliares de deploy...'
Invoke-RoboCopy -Source (Join-Path $hostingerRoot 'env_exemplos') -Destination $envDest
Copy-Item -Path (Join-Path $hostingerRoot 'README_DEPLOY_HOSTINGER.md') -Destination $dest -Force
Copy-Item -Path (Join-Path $hostingerRoot 'HOSTINGER_CONFIG_NOTES.md') -Destination $dest -Force

$summary = @(
  'Pacote gerado automaticamente.',
  '',
  'Estrutura:',
  '- nodejs_ATUALIZAR_SEM_APAGAR/: backend + frontend em public, para MESCLAR dentro da nodejs existente da Hostinger.',
  '- public_html_SUBSTITUIR/: build do frontend separado, pode substituir a public_html quando esse modelo for usado.',
  '- env_exemplos/: modelos de variaveis de ambiente.',
  '',
  'Importante:',
  '- Nao apague nem substitua a pasta nodejs inteira na Hostinger.',
  '- Entre na nodejs atual da Hostinger e envie apenas os arquivos novos por cima.',
  '- Preserve node_modules e os arquivos .env, .env.production, .env.staging e .env.development.',
  '- Se package.json ou package-lock.json mudarem, rode npm install --omit=dev e reinicie a app Node.',
  '- Valide /api/health apos publicar.'
)

Set-Content -Path (Join-Path $dest 'LEIA-ME-DEPLOY.txt') -Value $summary -Encoding UTF8
Set-Content -Path (Join-Path $dest 'COMANDOS-RECUPERAR-503.txt') -Value @(
  'Se o site caiu com 503 apos substituir a pasta nodejs inteira, siga esta ordem:',
  '',
  '1. Reenvie os arquivos deste pacote para DENTRO da pasta nodejs existente, sem apagar a pasta inteira.',
  '2. Restaure os arquivos .env/.env.production da Hostinger se eles tiverem sido removidos.',
  '3. No terminal da Hostinger, dentro da pasta nodejs, rode:',
  '   npm install --omit=dev',
  '4. Reinicie a Node.js App no painel.',
  '5. Teste:',
  '   /api/health',
  '   /api/settings/public',
  '   /api/products',
  '',
  'Se a app usar server.js como Entry file, mantenha:',
  '- Entry file: server.js',
  '- Node: 22.x',
  '- NODE_ENV=production'
) -Encoding UTF8

Write-Host 'Pacote final gerado com sucesso:'
Write-Host $dest
