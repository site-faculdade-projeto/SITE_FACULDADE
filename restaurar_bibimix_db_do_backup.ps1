param(
  [string]$MySqlHost = "127.0.0.1",
  [int]$MySqlPort = 3306,
  [string]$MySqlUser = "bibimix_app",
  [System.Security.SecureString]$MySqlSecret,
  [string]$DatabaseName = "bibimix_db",
  [string]$BackupPath = "C:\Users\Ricardo Gomes\Desktop\SITEBIBIMIX\SITEBIBIMIX\bibimix_db-backup-before-import-20260531-165617.sql"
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

if (-not (Test-Path $BackupPath)) {
  throw "Backup nao encontrado em: $BackupPath"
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
$safetyBackupPath = Join-Path $PSScriptRoot "bibimix_db-backup-before-restore-$timestamp.sql"
$tempSql = Join-Path $env:TEMP "bibimix-restore-data-only-$timestamp.sql"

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
  ('--host={0}' -f $MySqlHost),
  ('--port={0}' -f $MySqlPort),
  ('--user={0}' -f $MySqlUser),
  ('--password={0}' -f $mysqlCliPassword),
  "--default-character-set=utf8mb4",
  ('--database={0}' -f $DatabaseName),
  "--binary-mode=1"
)

Write-Host "Gerando backup de seguranca em:" $safetyBackupPath
& $mysqldumpExe @mysqldumpArgs > $safetyBackupPath
if ($LASTEXITCODE -ne 0) {
  throw "Falha ao gerar backup de seguranca do estado atual."
}

$insertRegex = [regex]'^\s*INSERT INTO `([^`]+)`'
$tables = New-Object System.Collections.Generic.List[string]
$insertLines = New-Object System.Collections.Generic.List[string]

foreach ($line in Get-Content -Path $BackupPath) {
  $match = $insertRegex.Match($line)
  if (-not $match.Success) {
    continue
  }

  $tableName = $match.Groups[1].Value
  if (-not $tables.Contains($tableName)) {
    [void]$tables.Add($tableName)
  }
  [void]$insertLines.Add($line)
}

if ($insertLines.Count -eq 0) {
  throw "Nenhum INSERT encontrado no backup: $BackupPath"
}

$builder = New-Object System.Text.StringBuilder
[void]$builder.AppendLine("SET FOREIGN_KEY_CHECKS=0;")
[void]$builder.AppendLine("SET UNIQUE_CHECKS=0;")
[void]$builder.AppendLine("")
foreach ($tableName in $tables) {
  [void]$builder.AppendLine("DELETE FROM ``$tableName``;")
}
[void]$builder.AppendLine("")
foreach ($insertLine in $insertLines) {
  [void]$builder.AppendLine($insertLine)
}
[void]$builder.AppendLine("")
[void]$builder.AppendLine("SET UNIQUE_CHECKS=1;")
[void]$builder.AppendLine("SET FOREIGN_KEY_CHECKS=1;")

[System.IO.File]::WriteAllText($tempSql, $builder.ToString(), [System.Text.UTF8Encoding]::new($false))

Write-Host "Restaurando dados do backup para:" $DatabaseName
Get-Content -Path $tempSql -Raw | & $mysqlExe @mysqlArgs
if ($LASTEXITCODE -ne 0) {
  throw "Restauracao falhou. Backup de seguranca salvo em: $safetyBackupPath"
}

Remove-Item $tempSql -Force

Write-Host ""
Write-Host "Restauracao concluida com sucesso." -ForegroundColor Green
Write-Host "Banco restaurado:" $DatabaseName
Write-Host "Backup de seguranca do estado quebrado:" $safetyBackupPath
