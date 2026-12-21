#requires -Version 5.1
#requires -RunAsAdministrator
<#
.SYNOPSIS Step 2. Installs Caddy as a Windows service that listens only on 127.0.0.1. The public site is not touched.
.EXAMPLE .\scripts\Install-AbSelector.ps1 -ConfigPath C:\AbDeploy\ab.config.json
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param([Parameter(Mandatory = $true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1" -Force
$config = Import-AbConfig $ConfigPath
$folder = Get-AbPath $config Selector
$caddy = Join-Path $folder 'caddy.exe'
$caddyfile = Join-Path $folder 'Caddyfile'
$service = "$($config.appName)-Selector"
if (![IO.File]::Exists($caddy)) { throw "Copy caddy.exe to $folder. Download it from https://github.com/caddyserver/caddy/releases and check the published checksum." }
if (!$PSCmdlet.ShouldProcess($service, 'Install the selector service')) { return }
[IO.File]::WriteAllText($caddyfile, (New-AbCaddyfile $config "$PSScriptRoot\..\config\Caddyfile.template"), [Text.UTF8Encoding]::new($false))
& $caddy validate --config $caddyfile --adapter caddyfile
if ($LASTEXITCODE) { throw 'Caddy refused the configuration.' }
if (!(Get-Service -Name $service -ErrorAction SilentlyContinue)) {
    # NT SERVICE\<name> is an account that Windows creates for this service only. It has no password and no administrative rights.
    $result = Invoke-CimMethod -ClassName Win32_Service -MethodName Create -Arguments @{
        Name = $service; DisplayName = "$($config.appName) A/B selector"; StartName = "NT SERVICE\$service"
        PathName = "`"$caddy`" run --config `"$caddyfile`" --adapter caddyfile"; StartMode = 'Automatic'; ServiceType = [byte]16; ErrorControl = [byte]1
    }
    if ($result.ReturnValue) { throw "Could not create the service (code $($result.ReturnValue))." }
}
$sid = [Security.Principal.NTAccount]::new('NT SERVICE', $service).Translate([Security.Principal.SecurityIdentifier]).Value
foreach ($path in $folder, (Get-AbPath $config State)) {
    & icacls.exe $path /grant "*${sid}:(OI)(CI)RX" | Out-Null
    if ($LASTEXITCODE) { throw "Could not grant read access to $path." }
}
& sc.exe failure $service reset= 86400 actions= restart/1000/restart/3000/restart/5000 | Out-Null
Restart-Service -Name $service
Start-Sleep -Seconds 2
$status = Get-AbStatus $config
$status | Format-List
if ($status.Selector -ne 'OK') { throw "The selector is running, but the active slot did not answer: $($status.Selector)" }
Write-Host 'Selector ready. Practice with Publish-AbRelease.ps1 and Undo-AbRelease.ps1 now: users are still on the original site.'
Write-Host 'When you are confident, run scripts\Enable-AbEntry.ps1 in a maintenance window.'
