$ErrorActionPreference = 'Stop'
$dateStr = Get-Date -Format 'yyyyMMdd_HHmm'
$destDir = "J:\SITEBIBIMIX\SITEBIBIMIX\HOSTINGER\UPDATE_$dateStr"
New-Item -ItemType Directory -Force -Path $destDir

Write-Host "Copiando frontend para public_html..."
$publicHtmlDir = "$destDir\public_html"
New-Item -ItemType Directory -Force -Path $publicHtmlDir
Copy-Item -Path "J:\SITEBIBIMIX\SITEBIBIMIX\dist\*" -Destination $publicHtmlDir -Recurse

Write-Host "Copiando backend para nodejs..."
$nodejsDir = "$destDir\nodejs"
New-Item -ItemType Directory -Force -Path $nodejsDir
Copy-Item -Path "J:\SITEBIBIMIX\SITEBIBIMIX\server\*" -Destination $nodejsDir -Recurse

# Remover node_modules e .env do backend copiado, caso existam
if (Test-Path "$nodejsDir\node_modules") { Remove-Item -Recurse -Force "$nodejsDir\node_modules" }
if (Test-Path "$nodejsDir\.env") { Remove-Item -Force "$nodejsDir\.env" }

Write-Host "Arquivos copiados com sucesso para $destDir"
