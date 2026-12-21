#requires -Version 5.1
<#
.SYNOPSIS Read-only check of the server before the installation. It changes nothing.
.EXAMPLE .\scripts\Test-AbPrerequisites.ps1 -ConfigPath C:\AbDeploy\ab.config.json
#>
param([Parameter(Mandatory = $true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1", "$PSScriptRoot\..\src\AbIis.psm1" -Force
$config = Import-AbConfig $ConfigPath
$script:problems = 0
function Report([bool]$Ok, [string]$Text, [string]$Hint = '') {
    if ($Ok) { Write-Host "[ OK ] $Text" -ForegroundColor Green; return }
    $script:problems++
    Write-Host "[FAIL] $Text" -ForegroundColor Red
    if ($Hint) { Write-Host "       $Hint" }
}

$identity = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
Report $identity.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) 'PowerShell running as administrator' 'Open PowerShell with "Run as administrator".'
$os = Get-CimInstance Win32_OperatingSystem
$free = [int]($os.FreePhysicalMemory / 1024)
Report ($free -ge $config.minFreeMemoryMB) "Free memory: $free MB (minimum $($config.minFreeMemoryMB) MB)" 'Both versions stay in memory. Measure the pool of the application today and plan for twice that amount.'
$disk = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($config.root)).AvailableFreeSpace / 1GB
Report ($disk -ge $config.minFreeDiskGB) ('Free disk: {0:N1} GB (minimum {1} GB)' -f $disk, $config.minFreeDiskGB)
$used = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty LocalPort -Unique)
foreach ($port in $config.selectorPort, $config.slotPorts.A, $config.slotPorts.B) { Report ($port -notin $used) "Port $port is free" 'If this is a reinstallation, the port may already belong to the A/B sites.' }

$iis = $null
try { $iis = Open-AbIis } catch { Report $false 'IIS installed' $_.Exception.Message }
if ($iis) {
    try {
        Report $true 'IIS installed'
        $site = $iis.Sites[$config.siteName]
        Report ($null -ne $site) "Public site '$($config.siteName)' found" 'Use in siteName the exact name shown in IIS Manager.'
        if ($site) {
            Report (@($site.Bindings | Where-Object { $_.Protocol -eq 'https' }).Count -gt 0) 'The public site has an HTTPS binding'
            Report ($site.Applications.Count -eq 1) 'The public site has no child applications' 'Child applications need their own plan.'
        }
        $inetsrv = Join-Path $env:SystemRoot 'System32\inetsrv'
        Report ([IO.File]::Exists("$inetsrv\rewrite.dll")) 'URL Rewrite module' 'https://www.iis.net/downloads/microsoft/url-rewrite'
        $arr = $true
        try { $null = $iis.GetApplicationHostConfiguration().GetSection('system.webServer/proxy') } catch { $arr = $false }
        Report $arr 'Application Request Routing (ARR) 3' 'https://www.iis.net/downloads/microsoft/application-request-routing'
        Report ([IO.File]::Exists("$inetsrv\warmup.dll")) 'Application Initialization feature' 'Install-WindowsFeature Web-AppInit'
    } finally { $iis.Dispose() }
}
Report ([IO.File]::Exists((Join-Path (Get-AbPath $config Selector) 'caddy.exe'))) "caddy.exe in $(Get-AbPath $config Selector)" 'Download it from https://github.com/caddyserver/caddy/releases and check the published checksum.'
Write-Host ''
if ($script:problems) { Write-Host "$($script:problems) item(s) to solve before installing."; exit 1 }
Write-Host 'Ready to install.'
