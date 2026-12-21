#requires -Version 5.1
<#
.SYNOPSIS Starts the whole A/B setup on your computer, without administrator rights and without changing IIS.
.DESCRIPTION Uses IIS Express for the slots and Caddy for the selector. What is missing is replaced by a small Node.js stand-in.
.EXAMPLE .\lab\Start-AbLab.ps1 -Caddy C:\tools\caddy.exe
#>
param(
    [string]$Root = (Join-Path ([IO.Path]::GetTempPath()) 'ab-lab'),
    [string]$Caddy = (Get-Command caddy.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source),
    [int]$FirstPort = 18080,
    [switch]$StandIns
)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1", "$PSScriptRoot\..\src\AbIis.psm1" -Force
if (Test-Path -LiteralPath $Root) { throw "The folder $Root already exists. Run Stop-AbLab.ps1 first or choose another -Root." }
$iisExpress = Join-Path $env:ProgramFiles 'IIS Express\iisexpress.exe'
$useIis = !$StandIns -and [IO.File]::Exists($iisExpress)
$useCaddy = !$StandIns -and $Caddy -and [IO.File]::Exists($Caddy)
if (!($useIis -and $useCaddy) -and !(Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node.js, or IIS Express and Caddy, to run the lab.' }
$processes = @()
function Start-LabProcess([string]$File, [string[]]$Arguments) {
    $process = Start-Process -FilePath $File -ArgumentList $Arguments -WindowStyle Hidden -PassThru
    $script:processes += [pscustomobject]@{ id = $process.Id; name = $process.ProcessName; started = $process.StartTime.ToUniversalTime().ToString('o') }
}

$null = [IO.Directory]::CreateDirectory($Root)
$configPath = Join-Path $Root 'ab.config.json'
# Without administrator rights, IIS Express only answers for the name "localhost". On a real server use 127.0.0.1.
Save-AbText $configPath ([ordered]@{
        root = $Root; appName = 'Lab'; hostName = 'www.example.com'; siteName = 'Lab'; loopbackHost = $(if ($useIis) { 'localhost' } else { '127.0.0.1' })
        selectorPort = $FirstPort; slotPorts = [ordered]@{ A = $FirstPort + 1; B = $FirstPort + 2 }
        healthPath = '/warmup.ashx'; healthText = 'ready'; warmupPaths = @('/Default.aspx'); preserve = @('Web.config', 'App_Data')
        minFreeMemoryMB = 512; minFreeDiskGB = 1; warmupTimeoutSeconds = 30; watchMinutes = 0.5; watchIntervalSeconds = 3
    } | ConvertTo-Json)
$config = Import-AbConfig $configPath
Initialize-AbRoot $config
foreach ($slot in 'A', 'B') {
    $path = Get-AbPath $config "Slot$slot"
    Copy-Item -Path "$PSScriptRoot\app\*" -Destination $path -Recurse
    $null = Add-AbSlotRules $config (Join-Path $path 'Web.config') "$PSScriptRoot\..\config\slot-rules.template.xml" (Get-AbSeal $config)
}
try {
    if ($useIis) {
        $null = [Reflection.Assembly]::Load('Microsoft.Web.Administration, Version=7.9.0.0, Culture=neutral, PublicKeyToken=31bf3856ad364e35')
        $hostConfig = Join-Path $Root 'applicationHost.config'
        Copy-Item -LiteralPath (Join-Path $env:ProgramFiles 'IIS Express\config\templates\PersonalWebServer\applicationHost.config') -Destination $hostConfig
        $iis = Open-AbIis $hostConfig
        try { Install-AbSlotSites $iis $config @{ A = (Get-AbPath $config SlotA); B = (Get-AbPath $config SlotB) } } finally { $iis.Dispose() }
        foreach ($slot in 'A', 'B') { Start-LabProcess $iisExpress "/config:`"$hostConfig`"", "/site:Lab-$slot", '/systray:false', '/trace:none' }
    } else {
        foreach ($slot in 'A', 'B') { Start-LabProcess 'node' "`"$PSScriptRoot\standin-slot.js`"", "`"$(Get-AbPath $config "Slot$slot")`"", $config.slotPorts.$slot }
    }
    if ($useCaddy) {
        $caddyfile = Join-Path (Get-AbPath $config Selector) 'Caddyfile'
        [IO.File]::WriteAllText($caddyfile, (New-AbCaddyfile $config "$PSScriptRoot\..\config\Caddyfile.template"), [Text.UTF8Encoding]::new($false))
        Start-LabProcess $Caddy 'run', '--config', "`"$caddyfile`"", '--adapter', 'caddyfile'
    } else { Start-LabProcess 'node' "`"$PSScriptRoot\standin-selector.js`"", "`"$(Get-AbPath $config State)`"", $config.selectorPort, $config.slotPorts.A, $config.slotPorts.B }
} finally { Save-AbText (Join-Path $Root 'lab-processes.json') (ConvertTo-Json @($processes)) }

$problem = 'starting'
for ($i = 0; $i -lt 60 -and $problem; $i++) {
    Start-Sleep -Milliseconds 500
    $problem = @((Test-AbHealth $config -Slot A), (Test-AbHealth $config -Slot B), (Test-AbHealth $config -ExpectedSlot A)) | Where-Object { $_ } | Select-Object -First 1
}
if ($problem) { throw "The lab did not start: $problem. Run Stop-AbLab.ps1 -Root `"$Root`" to clean up." }
Write-Host "Lab ready. Slots: $(if ($useIis) { 'IIS Express' } else { 'Node.js stand-in' }). Selector: $(if ($useCaddy) { 'Caddy' } else { 'Node.js stand-in' })."
return $configPath
