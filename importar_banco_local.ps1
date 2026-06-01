param(
  [string]$MySqlHost = "127.0.0.1",
  [int]$MySqlPort = 3306,
  [string]$MySqlUser = "root",
  [string]$MySqlPassword = "",
  [string]$DatabaseName = "u773840637_BelAmori_DB",
  [string]$DumpPath = ""
)

$ErrorActionPreference = "Stop"

function Find-MySqlExe {
  $candidates = @(
    (Get-Command mysql -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue),
    "C:\xampp\mysql\bin\mysql.exe",
    "C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysql.exe",
    "C:\laragon\bin\mysql\mysql-8.0.36-winx64\bin\mysql.exe",
    "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
    "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe",
    "C:\Program Files\MariaDB 11.4\bin\mysql.exe",
    "C:\Program Files\MariaDB 11.8\bin\mysql.exe"
  ) | Where-Object { $_ }

  foreach ($candidate in $candidates) {
    if (Test-Path $candidate) {
      return $candidate
    }
  }

  throw "Nao foi possivel localizar o mysql.exe. Instale MySQL/MariaDB ou ajuste o PATH."
}

if ([string]::IsNullOrWhiteSpace($DumpPath)) {
  $DumpPath = Join-Path $PSScriptRoot "banco.sql"
}

if (-not (Test-Path $DumpPath)) {
  throw "Arquivo SQL nao encontrado em: $DumpPath"
}

if ([string]::IsNullOrWhiteSpace($MySqlPassword)) {
  $MySqlPassword = Read-Host "Digite a senha do MySQL/MariaDB local"
}

$mysqlExe = Find-MySqlExe
$tempSql = Join-Path $env:TEMP "sitebibimix-import-$(Get-Date -Format 'yyyyMMdd-HHmmss').sql"

$bootstrapSql = @"
CREATE DATABASE IF NOT EXISTS `$DatabaseName` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `$DatabaseName`;
"@

Set-Content -Path $tempSql -Value $bootstrapSql -Encoding UTF8
Add-Content -Path $tempSql -Value "`r`n" -Encoding UTF8
Get-Content -Path $DumpPath -Raw | Add-Content -Path $tempSql -Encoding UTF8

Write-Host "Usando cliente MySQL:" $mysqlExe
Write-Host "Importando dump para o banco:" $DatabaseName
Write-Host "Arquivo:" $DumpPath

$mysqlArgs = @(
  "--host=$MySqlHost",
  "--port=$MySqlPort",
  "--user=$MySqlUser",
  "--default-character-set=utf8mb4",
  "--binary-mode=1",
  "--password=$MySqlPassword"
)

try {
  Get-Content -Path $tempSql -Raw | & $mysqlExe @mysqlArgs
  if ($LASTEXITCODE -ne 0) {
    throw "A importacao retornou codigo de saida $LASTEXITCODE."
  }

  Write-Host ""
  Write-Host "Importacao concluida com sucesso." -ForegroundColor Green
  Write-Host "Banco atualizado:" $DatabaseName
}
finally {
  if (Test-Path $tempSql) {
    Remove-Item $tempSql -Force
  }
}
