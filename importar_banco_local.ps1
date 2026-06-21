param(
  [string]$MySqlHost = "127.0.0.1",
  [int]$MySqlPort = 3306,
  [string]$MySqlUser = "root",
  [System.Security.SecureString]$MySqlSecret,
  [string]$DatabaseName = "u773840637_BelAmori_DB",
  [string]$DumpPath = ""
)

$ErrorActionPreference = "Stop"

function Convert-SecureStringToPlainText {
  param(
    [Parameter(Mandatory)]
    [System.Security.SecureString]$Value
  )

  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  }
  finally {
    if ($bstr -ne [IntPtr]::Zero) {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
  }
}

function Resolve-MySqlCliPassword {
  param(
    [string]$Prompt
  )

  if ($null -ne $MySqlSecret) {
    return Convert-SecureStringToPlainText -Value $MySqlSecret
  }

  $secureSecret = Read-Host $Prompt -AsSecureString
  return Convert-SecureStringToPlainText -Value $secureSecret
}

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

$mysqlCliPassword = Resolve-MySqlCliPassword -Prompt "Digite a senha do MySQL/MariaDB local"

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
  ('--host={0}' -f $MySqlHost),
  ('--port={0}' -f $MySqlPort),
  ('--user={0}' -f $MySqlUser),
  "--default-character-set=utf8mb4",
  "--binary-mode=1",
  ('--password={0}' -f $mysqlCliPassword)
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
