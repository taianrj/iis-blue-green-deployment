#requires -Version 5.1
#requires -RunAsAdministrator
<#
.SYNOPSIS Step 3. Puts the public site in front of the selector. Use a maintenance window.
.DESCRIPTION The site keeps its bindings and certificate. Only the folder and the pool change, and -Undo puts them back.
.PARAMETER ConfigureArr Enables the ARR proxy and turns off "Reverse rewrite host in response headers". These two settings are global: they apply to every site of the server.
.EXAMPLE .\scripts\Enable-AbEntry.ps1 -ConfigPath C:\AbDeploy\ab.config.json -ConfigureArr
.EXAMPLE .\scripts\Enable-AbEntry.ps1 -ConfigPath C:\AbDeploy\ab.config.json -Undo
#>
[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = 'High')]
param([Parameter(Mandatory = $true)][string]$ConfigPath, [switch]$ConfigureArr, [int]$ProxyTimeoutSeconds = 600, [switch]$Undo)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1", "$PSScriptRoot\..\src\AbIis.psm1" -Force
$config = Import-AbConfig $ConfigPath
$backup = Join-Path $config.root 'control\entry-before.json'
if ($Undo) {
    if (![IO.File]::Exists($backup)) { throw 'There is no saved configuration to restore.' }
    if (!$PSCmdlet.ShouldProcess($config.siteName, 'Give the public site its original folder and pool back')) { return }
    $iis = Open-AbIis
    try { Undo-AbEntrySite $iis ([IO.File]::ReadAllText($backup) | ConvertFrom-Json); $iis.CommitChanges() } finally { $iis.Dispose() }
    Write-Host 'Original site restored. The ARR settings were kept. Remember that the original folder still has the old version.'
    return
}
$status = Get-AbStatus $config
if ($status.Selector -ne 'OK') { throw "The selector is not ready: $($status.Selector)" }
if (!$PSCmdlet.ShouldProcess($config.siteName, 'Route the public site to the A/B slots')) { return }
$entry = Get-AbPath $config Entry
[IO.File]::WriteAllText((Join-Path $entry 'Web.config'), (New-AbEntryWebConfig $config "$PSScriptRoot\..\config\entry.web.config.template" (Get-AbSeal $config)), [Text.UTF8Encoding]::new($false))
$iis = Open-AbIis
try {
    $proxy = $iis.GetApplicationHostConfiguration().GetSection('system.webServer/proxy')
    if ($ConfigureArr) {
        Write-Host "ARR before: enabled=$($proxy['enabled']) reverseRewriteHostInResponseHeaders=$($proxy['reverseRewriteHostInResponseHeaders']) timeout=$($proxy['timeout'])"
        $proxy['enabled'] = $true
        $proxy['reverseRewriteHostInResponseHeaders'] = $false
        $proxy['timeout'] = [TimeSpan]::FromSeconds($ProxyTimeoutSeconds)
    } elseif (![bool]$proxy['enabled']) { throw 'The ARR proxy is off. Review the other sites of the server and run again with -ConfigureArr.' }
    $before = Set-AbEntrySite $iis $config $entry
    if (!$before) { Write-Host 'The entry was already active. Only the rules were updated.' }
    else { Save-AbText $backup ($before | ConvertTo-Json) }
    $iis.CommitChanges()
} finally { $iis.Dispose() }
& icacls.exe $entry /grant "IIS AppPool\$($config.appName)-Entry:(OI)(CI)RX" | Out-Null
$problem = 'publicUrl is empty: open the site and check it by hand'
for ($i = 0; $i -lt 30 -and $config.publicUrl; $i++) { $problem = Test-AbPublicUrl $config; if (!$problem) { break }; Start-Sleep -Seconds 2 }
if ($problem) { Write-Warning "$problem. To go back: .\scripts\Enable-AbEntry.ps1 -ConfigPath `"$ConfigPath`" -Undo"; exit 1 }
Write-Host 'The public site is now served by the A/B slots. Check sign-in, redirects, uploads and downloads before closing the window.'
