$hostingerDir = 'J:\SITEBIBIMIX\SITEBIBIMIX\HOSTINGER'
$publicHtmlDir = "$hostingerDir\public_html"
$nodejsDir = "$hostingerDir\nodejs"

if (Test-Path $publicHtmlDir) { Remove-Item -Recurse -Force $publicHtmlDir }
if (Test-Path $nodejsDir) { Remove-Item -Recurse -Force $nodejsDir }

New-Item -ItemType Directory -Force -Path $publicHtmlDir
New-Item -ItemType Directory -Force -Path $nodejsDir

Copy-Item -Path 'J:\SITEBIBIMIX\SITEBIBIMIX\dist\*' -Destination $publicHtmlDir -Recurse

Copy-Item -Path 'J:\SITEBIBIMIX\SITEBIBIMIX\server\*' -Destination $nodejsDir -Recurse
if (Test-Path "$nodejsDir\node_modules") { Remove-Item -Recurse -Force "$nodejsDir\node_modules" }
if (Test-Path "$nodejsDir\.env") { Remove-Item -Force "$nodejsDir\.env" }

# Clean up UPDATE_* folders
Get-ChildItem -Path $hostingerDir -Directory -Filter 'UPDATE_*' | Remove-Item -Recurse -Force

Write-Output 'Done'