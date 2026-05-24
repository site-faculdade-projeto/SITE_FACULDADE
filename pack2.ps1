$ErrorActionPreference = 'Stop'
$dateStr = Get-Date -Format 'yyyyMMdd_HHmm'
$destDir = "J:\SITEBIBIMIX\SITEBIBIMIX\HOSTINGER\UPDATE_$dateStr"
New-Item -ItemType Directory -Force -Path $destDir

Write-Host "Building frontend..."
# npx vite build has already been run successfully.
# But let's copy dist to server/public
if (Test-Path "J:\SITEBIBIMIX\SITEBIBIMIX\server\public") {
    Remove-Item -Recurse -Force "J:\SITEBIBIMIX\SITEBIBIMIX\server\public\*"
} else {
    New-Item -ItemType Directory -Force -Path "J:\SITEBIBIMIX\SITEBIBIMIX\server\public"
}
Copy-Item -Path "J:\SITEBIBIMIX\SITEBIBIMIX\dist\*" -Destination "J:\SITEBIBIMIX\SITEBIBIMIX\server\public" -Recurse

if (Test-Path 'J:\SITEBIBIMIX\SITEBIBIMIX\dist') {
    Write-Host "Zipping public_html..."
    Compress-Archive -Path "J:\SITEBIBIMIX\SITEBIBIMIX\dist\*" -DestinationPath "$destDir\public_html.zip" -Force
}

if (Test-Path 'J:\SITEBIBIMIX\SITEBIBIMIX\server') {
    Write-Host "Zipping nodejs..."
    $tempDir = New-Item -ItemType Directory -Force -Path "$env:TEMP\server_temp_$dateStr"
    Copy-Item -Path "J:\SITEBIBIMIX\SITEBIBIMIX\server\*" -Destination $tempDir -Recurse
    if (Test-Path "$tempDir\node_modules") { Remove-Item -Recurse -Force "$tempDir\node_modules" }
    if (Test-Path "$tempDir\.env") { Remove-Item -Force "$tempDir\.env" }
    Compress-Archive -Path "$tempDir\*" -DestinationPath "$destDir\nodejs.zip" -Force
    Remove-Item -Recurse -Force $tempDir
}

Write-Host "Archived successfully to $destDir"
