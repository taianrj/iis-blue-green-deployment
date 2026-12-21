#requires -Version 5.1
#requires -RunAsAdministrator
<#
.SYNOPSIS Step 1. Creates slots A and B from a copy of the current application. The public site is not touched.
.PARAMETER SourcePath Folder where the application runs today.
.EXAMPLE .\scripts\Install-AbSlots.ps1 -ConfigPath C:\AbDeploy\ab.config.json -SourcePath C:\inetpub\MyApp
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param([Parameter(Mandatory = $true)][string]$ConfigPath, [Parameter(Mandatory = $true)][string]$SourcePath)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1", "$PSScriptRoot\..\src\AbIis.psm1" -Force
$config = Import-AbConfig $ConfigPath
if (![IO.File]::Exists((Join-Path $SourcePath 'Web.config'))) { throw "Web.config not found in $SourcePath." }
if (!(Read-AbXml (Join-Path $SourcePath 'Web.config')).SelectSingleNode('/configuration/system.web/machineKey[@validationKey and not(contains(@validationKey, "AutoGenerate"))]')) {
    throw 'The application has no fixed machineKey. Without it, users are signed out on every switch. Create one with scripts\New-MachineKey.ps1, publish it in the current application and run this step again.'
}
if (!$PSCmdlet.ShouldProcess($config.root, 'Create slots A and B')) { return }
Initialize-AbRoot $config
$administrators = '*S-1-5-32-544'; $system = '*S-1-5-18'
& icacls.exe $config.root /inheritance:r /grant:r "${administrators}:(OI)(CI)F" "${system}:(OI)(CI)F" | Out-Null
if ($LASTEXITCODE) { throw 'Could not protect the root folder.' }
$seal = Get-AbSeal $config
foreach ($slot in 'A', 'B') {
    $path = Get-AbPath $config "Slot$slot"
    if (!@(Get-ChildItem -LiteralPath $path -Force).Count) {
        & robocopy.exe $SourcePath $path /E /COPY:DAT /R:2 /W:2 /NFL /NDL /NJH /NJS | Out-Null
        if ($LASTEXITCODE -ge 8) { throw "Copy to slot $slot failed (robocopy $LASTEXITCODE)." }
    }
    $null = Add-AbSlotRules $config (Join-Path $path 'Web.config') "$PSScriptRoot\..\config\slot-rules.template.xml" $seal
}
$iis = Open-AbIis
try { Install-AbSlotSites $iis $config @{ A = (Get-AbPath $config SlotA); B = (Get-AbPath $config SlotB) } } finally { $iis.Dispose() }
foreach ($slot in 'A', 'B') {
    $path = Get-AbPath $config "Slot$slot"
    & icacls.exe $path /grant "IIS AppPool\$($config.appName)-${slot}:(OI)(CI)RX" | Out-Null
    if ($LASTEXITCODE) { throw "Could not grant read access to slot $slot." }
}
Write-Host 'Slots created. Before going on:'
Write-Host "  1. Give each pool ($($config.appName)-A and $($config.appName)-B) the same access the current pool has outside the site: uploads, logs, certificates and database."
Write-Host '  2. Make sure background jobs do not run in the slots.'
Write-Host '  3. Run scripts\Install-AbSelector.ps1.'
