param(
  [string]$MySqlHost = "127.0.0.1",
  [int]$MySqlPort = 3306,
  [string]$MySqlUser = "bibimix_app",
  [System.Security.SecureString]$MySqlSecret,
  [string]$DatabaseName = "bibimix_db",
  [string]$DumpPath = "C:\Users\Ricardo Gomes\Desktop\SITEBIBIMIX\SITEBIBIMIX\banco.sql"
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

if (-not (Test-Path $DumpPath)) {
  throw "Dump nao encontrado em: $DumpPath"
}

$mysqlCliPassword = Resolve-MySqlCliPassword -Prompt "Digite a senha do MySQL local"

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
$mysqlArgs = @(
  ('--host={0}' -f $MySqlHost),
  ('--port={0}' -f $MySqlPort),
  ('--user={0}' -f $MySqlUser),
  ('--password={0}' -f $mysqlCliPassword),
  "--default-character-set=utf8mb4",
  ('--database={0}' -f $DatabaseName),
  "--binary-mode=1"
)

try {
  Get-Content -Path $tempSql -Raw | & $mysqlExe @mysqlArgs
  if ($LASTEXITCODE -ne 0) {
    throw "Importacao falhou."
  }

  Write-Host ""
  Write-Host "Importacao de dados concluida com sucesso." -ForegroundColor Green
  Write-Host "Tabelas atualizadas:" $tables.Count
}
finally {
  if (Test-Path $tempSql) {
    Remove-Item $tempSql -Force
  }
}
