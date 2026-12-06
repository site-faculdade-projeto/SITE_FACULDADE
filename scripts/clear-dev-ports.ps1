param(
  [int[]]$Ports = @(3000, 3001, 5000)
)

$ErrorActionPreference = "SilentlyContinue"

$owningProcesses = @()
foreach ($port in $Ports) {
  $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if ($connections) {
    $owningProcesses += $connections | Select-Object -ExpandProperty OwningProcess
  }
}

$owningProcesses = $owningProcesses | Where-Object { $_ -gt 0 } | Select-Object -Unique

foreach ($processId in $owningProcesses) {
  try {
    Stop-Process -Id $processId -Force -ErrorAction Stop
    Write-Host "Porta liberada ao encerrar PID $processId."
  } catch {
    Write-Warning "Nao foi possivel encerrar o PID $processId."
  }
}

Start-Sleep -Milliseconds 700

foreach ($port in $Ports) {
  $stillListening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if ($stillListening) {
    $pids = ($stillListening | Select-Object -ExpandProperty OwningProcess -Unique) -join ', '
    throw "A porta $port continua em uso pelos processos: $pids"
  }
}

Write-Host "Portas de desenvolvimento prontas: $($Ports -join ', ')."
