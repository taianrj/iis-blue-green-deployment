#requires -Version 5.1
<#
.SYNOPSIS Stops only the processes started by Start-AbLab.ps1 and deletes the lab folder.
.EXAMPLE .\lab\Stop-AbLab.ps1
#>
param([string]$Root = (Join-Path ([IO.Path]::GetTempPath()) 'ab-lab'))
$ErrorActionPreference = 'Stop'
$list = Join-Path $Root 'lab-processes.json'
if (![IO.File]::Exists($list)) { throw "No lab found in $Root." }
foreach ($item in ([IO.File]::ReadAllText($list) | ConvertFrom-Json)) {
    $process = Get-Process -Id $item.id -ErrorAction SilentlyContinue
    # Windows reuses process numbers. The start time confirms that it is the same process.
    if ($process -and $process.ProcessName -eq $item.name -and $process.StartTime.ToUniversalTime().ToString('o') -eq ([datetime]$item.started).ToUniversalTime().ToString('o')) { $process | Stop-Process -Force; $process.WaitForExit(10000) | Out-Null }
}
for ($i = 0; (Test-Path -LiteralPath $Root) -and $i -lt 20; $i++) {
    try { Remove-Item -LiteralPath $Root -Recurse -Force -ErrorAction Stop } catch { if ($i -eq 19) { throw }; Start-Sleep -Milliseconds 500 }
}
Write-Host 'Lab stopped and removed.'
