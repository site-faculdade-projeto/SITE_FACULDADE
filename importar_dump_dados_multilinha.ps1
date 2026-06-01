param(
  [string]$MySqlHost = "127.0.0.1",
  [int]$MySqlPort = 3306,
  [string]$MySqlUser = "bibimix_app",
  [string]$MySqlPassword = "",
  [string]$DatabaseName = "bibimix_db",
  [string]$DumpPath = "C:\Users\Ricardo Gomes\Desktop\SITEBIBIMIX\SITEBIBIMIX\banco.sql"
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

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$tempSql = Join-Path $env:TEMP "sitebibimix-data-import-$timestamp.sql"

$insertStartRegex = [regex]'^\s*INSERT INTO `([^`]+)`'
$tables = New-Object System.Collections.Generic.List[string]
$statementBuilder = New-Object System.Text.StringBuilder
$capturing = $false
$statements = New-Object System.Collections.Generic.List[string]

foreach ($line in Get-Content -Path $DumpPath) {
  if (-not $capturing) {
    $match = $insertStartRegex.Match($line)
    if (-not $match.Success) {
      continue
    }

    $tableName = $match.Groups[1].Value
    if (-not $tables.Contains($tableName)) {
      [void]$tables.Add($tableName)
    }

    $statementBuilder.Clear() | Out-Null
    [void]$statementBuilder.AppendLine($line)
    $capturing = $true

    if ($line.TrimEnd().EndsWith(';')) {
      [void]$statements.Add($statementBuilder.ToString())
      $capturing = $false
    }
    continue
  }

  [void]$statementBuilder.AppendLine($line)
  if ($line.TrimEnd().EndsWith(';')) {
    [void]$statements.Add($statementBuilder.ToString())
    $capturing = $false
  }
}

if ($capturing) {
  throw "O dump terminou com um INSERT incompleto."
}

if ($statements.Count -eq 0) {
  throw "Nenhum bloco INSERT foi encontrado em $DumpPath"
}

$builder = New-Object System.Text.StringBuilder
[void]$builder.AppendLine("SET FOREIGN_KEY_CHECKS=0;")
[void]$builder.AppendLine("SET UNIQUE_CHECKS=0;")
[void]$builder.AppendLine("")
foreach ($tableName in $tables) {
  [void]$builder.AppendLine("DELETE FROM ``$tableName``;")
}
[void]$builder.AppendLine("")
foreach ($statement in $statements) {
  [void]$builder.AppendLine($statement.TrimEnd())
  [void]$builder.AppendLine("")
}
[void]$builder.AppendLine("SET UNIQUE_CHECKS=1;")
[void]$builder.AppendLine("SET FOREIGN_KEY_CHECKS=1;")

[System.IO.File]::WriteAllText($tempSql, $builder.ToString(), [System.Text.UTF8Encoding]::new($false))

Write-Host "Importando dados do dump para:" $DatabaseName
Get-Content -Path $tempSql -Raw | & $mysqlExe --host=$MySqlHost --port=$MySqlPort --user=$MySqlUser --password=$MySqlPassword --default-character-set=utf8mb4 --database=$DatabaseName --binary-mode=1
if ($LASTEXITCODE -ne 0) {
  throw "Importacao falhou."
}

Remove-Item $tempSql -Force

Write-Host ""
Write-Host "Importacao de dados concluida com sucesso." -ForegroundColor Green
Write-Host "Tabelas atualizadas:" $tables.Count
