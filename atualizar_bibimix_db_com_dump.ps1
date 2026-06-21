param(
  [string]$MySqlHost = "127.0.0.1",
  [int]$MySqlPort = 3306,
  [string]$MySqlUser = "bibimix_app",
  [System.Security.SecureString]$MySqlSecret,
  [string]$DatabaseName = "bibimix_db",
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

function Find-Exe($commandName, $fallbacks) {
  $detected = Get-Command $commandName -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue
  $candidates = @($detected) + $fallbacks
  foreach ($candidate in $candidates | Where-Object { $_ }) {
    if (Test-Path $candidate) {
      return $candidate
    }
  }
  throw "Nao foi possivel localizar $commandName."
}

if ([string]::IsNullOrWhiteSpace($DumpPath)) {
  $DumpPath = Join-Path $PSScriptRoot "banco.sql"
}

if (-not (Test-Path $DumpPath)) {
  throw "Dump nao encontrado em: $DumpPath"
}

$mysqlCliPassword = Resolve-MySqlCliPassword -Prompt "Digite a senha do MySQL local"

$mysqlExe = Find-Exe "mysql" @(
  "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
  "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe",
  "C:\xampp\mysql\bin\mysql.exe"
)

$mysqldumpExe = Find-Exe "mysqldump" @(
  "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe",
  "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqldump.exe",
  "C:\xampp\mysql\bin\mysqldump.exe"
)

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupPath = Join-Path $PSScriptRoot "bibimix_db-backup-before-import-$timestamp.sql"
$tempSql = Join-Path $env:TEMP "bibimix-import-data-only-$timestamp.sql"

$mysqldumpArgs = @(
  ('--host={0}' -f $MySqlHost),
  ('--port={0}' -f $MySqlPort),
  ('--user={0}' -f $MySqlUser),
  ('--password={0}' -f $mysqlCliPassword),
  "--no-tablespaces",
  "--skip-lock-tables",
  "--single-transaction",
  "--default-character-set=utf8mb4",
  $DatabaseName
)

$mysqlArgs = @(
  "--force",
  ('--host={0}' -f $MySqlHost),
  ('--port={0}' -f $MySqlPort),
  ('--user={0}' -f $MySqlUser),
  ('--password={0}' -f $mysqlCliPassword),
  "--default-character-set=utf8mb4",
  ('--database={0}' -f $DatabaseName),
  "--binary-mode=1"
)

Write-Host "Gerando backup em:" $backupPath
& $mysqldumpExe @mysqldumpArgs > $backupPath
if ($LASTEXITCODE -ne 0) {
  throw "Falha ao gerar backup do banco atual."
}

$content = Get-Content -Path $DumpPath -Raw
if ([string]::IsNullOrWhiteSpace($content)) {
  throw "O dump esta vazio: $DumpPath"
}

$transformed = $content.Replace('CREATE TABLE `', 'CREATE TABLE IF NOT EXISTS `')
$transformed = $transformed.Replace('INSERT INTO `', 'REPLACE INTO `')
$transformed = "SET FOREIGN_KEY_CHECKS=0;`r`n`r`n" + $transformed + "`r`n`r`nSET FOREIGN_KEY_CHECKS=1;`r`n"

[System.IO.File]::WriteAllText($tempSql, $transformed, [System.Text.UTF8Encoding]::new($false))

try {
  Write-Host "Importando dados do dump para:" $DatabaseName
  Get-Content -Path $tempSql -Raw | & $mysqlExe @mysqlArgs
  if ($LASTEXITCODE -ne 0) {
    throw "Importacao falhou. Backup disponivel em: $backupPath"
  }

  Write-Host ""
  Write-Host "Importacao concluida com sucesso." -ForegroundColor Green
  Write-Host "Banco atualizado:" $DatabaseName
  Write-Host "Backup salvo em:" $backupPath
}
finally {
  if (Test-Path $tempSql) {
    Remove-Item $tempSql -Force
  }
}
