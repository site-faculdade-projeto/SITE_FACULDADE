param(
  [string]$MySqlHost = "127.0.0.1",
  [int]$MySqlPort = 3306,
  [string]$MySqlUser = "bibimix_app",
  [string]$MySqlPassword = "",
  [string]$DatabaseName = "bibimix_db",
  [string]$DumpPath = ""
)

$ErrorActionPreference = "Stop"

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

if ([string]::IsNullOrWhiteSpace($MySqlPassword)) {
  $MySqlPassword = Read-Host "Digite a senha do MySQL local"
}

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

Write-Host "Gerando backup em:" $backupPath
& $mysqldumpExe --host=$MySqlHost --port=$MySqlPort --user=$MySqlUser --password=$MySqlPassword --no-tablespaces --skip-lock-tables --single-transaction --default-character-set=utf8mb4 $DatabaseName > $backupPath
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

Write-Host "Importando dados do dump para:" $DatabaseName
Get-Content -Path $tempSql -Raw | & $mysqlExe --force --host=$MySqlHost --port=$MySqlPort --user=$MySqlUser --password=$MySqlPassword --default-character-set=utf8mb4 --database=$DatabaseName --binary-mode=1
if ($LASTEXITCODE -ne 0) {
  throw "Importacao falhou. Backup disponivel em: $backupPath"
}

Remove-Item $tempSql -Force

Write-Host ""
Write-Host "Importacao concluida com sucesso." -ForegroundColor Green
Write-Host "Banco atualizado:" $DatabaseName
Write-Host "Backup salvo em:" $backupPath
