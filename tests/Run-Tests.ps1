#requires -Version 5.1
<#
.SYNOPSIS Runs every test. It starts a private lab in the temporary folder and removes it at the end.
.PARAMETER Caddy Path of caddy.exe. Without it, a Node.js stand-in takes its place.
.PARAMETER StandIns Uses only the Node.js stand-ins, even if IIS Express and Caddy are installed.
.EXAMPLE .\tests\Run-Tests.ps1 -Caddy C:\tools\caddy.exe
#>
param([string]$Caddy = $env:AB_CADDY, [switch]$StandIns, [int]$FirstPort = (Get-Random -Minimum 20000 -Maximum 40000))
$ErrorActionPreference = 'Stop'
$repository = Split-Path $PSScriptRoot -Parent
Import-Module "$repository\src\AbDeploy.psm1", "$repository\src\AbIis.psm1" -Force
$root = Join-Path ([IO.Path]::GetTempPath()) ('ab-tests-' + [guid]::NewGuid().ToString('N'))
$packages = "$root-packages"
$script:passed = 0
$script:jobs = @()
$script:readyFiles = @()
function Assert([bool]$Condition, [string]$Message) { if (!$Condition) { throw "FAILED: $Message" } }
function Refuses([scriptblock]$Action, [string]$Pattern, [string]$Message) {
    $text = ''
    try { $null = & $Action 6>$null } catch { $text = $_.Exception.Message }
    if ($text -notmatch $Pattern) { throw "FAILED: $Message. Got: '$text'" }
}
function Pass([string]$Name) { $script:passed++; Write-Host "PASS $Name" -ForegroundColor Green }
function New-Package([string]$Version, [hashtable]$Options = @{}) { (& "$repository\lab\New-LabPackage.ps1" -Version $Version -Output "$packages\$Version.zip" @Options).FullName }
function Get-Page([string]$Path = '/warmup.ashx', [int]$Port = $config.selectorPort) {
    Invoke-AbProbe "http://$($config.loopbackHost):$Port$Path" @{ 'X-Ab-Seal' = (Get-AbSeal $config); 'X-Ab-Client' = '203.0.113.9' } 60
}
function Start-Client([string]$Path, [string]$StopFile) {
    # A separate process keeps asking for the page, as a user would, until the file appears.
    # It creates the ready file right before the first request, so the test does not depend on the speed of the machine.
    $ready = "$packages\ready-$([guid]::NewGuid().ToString('N'))"
    $job = Start-Job -ArgumentList "$repository\src\AbDeploy.psm1", "http://$($config.loopbackHost):$($config.selectorPort)$Path", (Get-AbSeal $config), $StopFile, $ready {
        param($module, $url, $seal, $stop, $ready)
        Import-Module $module
        [IO.File]::WriteAllText($ready, '')
        do { $r = Invoke-AbProbe $url @{ 'X-Ab-Seal' = $seal; 'X-Ab-Client' = '203.0.113.9' } 60; "$($r.Status) $($r.Slot) $($r.Body)"; if ($stop) { Start-Sleep -Milliseconds 25 } } while ($stop -and ![IO.File]::Exists($stop))
    }
    $script:jobs += $job
    $script:readyFiles += $ready
    return $job
}

try {
    $null = [IO.Directory]::CreateDirectory($packages)

    if (Get-Command node -ErrorAction SilentlyContinue) {
        & node "$repository\demo\demo.js" | Out-Null
        Assert ($LASTEXITCODE -eq 0) 'demo.js failed.'
        Pass 'The demo in Node.js works.'
    }

    $sample = [IO.File]::ReadAllText("$repository\config\ab.config.sample.json")
    $null = Import-AbConfig "$repository\config\ab.config.sample.json"
    foreach ($case in @('"B": 18082', '"B": 18081', 'three different ports'), @('"MyApp",', '"My App!",', 'appName'), @('www.example.com",', 'https://www.example.com",', 'hostName'), @('"/warmup"', '"warmup"', "must start with '/'")) {
        $position = $sample.IndexOf($case[0])
        [IO.File]::WriteAllText("$packages\bad.json", $sample.Remove($position, $case[0].Length).Insert($position, $case[1]))
        Refuses { Import-AbConfig "$packages\bad.json" } $case[2] "Accepted an invalid configuration ($($case[1]))"
    }
    Pass 'Invalid configurations are refused.'

    $configPath = & "$repository\lab\Start-AbLab.ps1" -Root $root -Caddy $Caddy -FirstPort $FirstPort -StandIns:$StandIns
    $config = Import-AbConfig $configPath
    $realIis = [IO.File]::Exists("$root\applicationHost.config")
    $status = Get-AbStatus $config
    Assert ($status.Active -eq 'A' -and $status.Selector -eq 'OK' -and $status.SlotA -eq 'OK' -and $status.SlotB -eq 'OK' -and $status.RollbackTo -eq 'not available') 'Unexpected initial state.'
    Refuses { Undo-AbRelease $config } 'no previous version' 'Rolled back without a previous version'
    Pass 'Initial state: A is live, both slots are healthy and there is nothing to roll back to.'

    Assert ((Invoke-AbProbe "http://$($config.loopbackHost):$($config.slotPorts.A)/warmup.ashx").Status -eq 404) 'A slot answered without the seal.'
    if ($realIis) {
        $page = (Get-Page '/').Body
        Assert ($page.Contains('https://www.example.com<') -and $page.Contains('<dd>True</dd>') -and $page.Contains('203.0.113.9')) 'The application did not see the original host, protocol and client address.'
    }
    Pass 'Direct access is denied and the application sees the original request.'

    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $stream = [IO.File]::Create("$packages\evil.zip")
    $zip = [IO.Compression.ZipArchive]::new($stream, 'Create')
    $writer = [IO.StreamWriter]::new($zip.CreateEntry('../../evil.txt').Open()); $writer.Write('x'); $writer.Dispose(); $zip.Dispose(); $stream.Dispose()
    Refuses { Publish-AbRelease $config -Package "$packages\evil.zip" -Release evil -NoWatch } 'Invalid path' 'Accepted a package that writes outside the folder'
    $v2 = New-Package 2
    Refuses { Publish-AbRelease $config -Package $v2 -Release 2 -Sha256 ('0' * 64) -NoWatch } 'does not match' 'Accepted a package with a different hash'
    $lock = [IO.File]::Open((Get-AbPath $config Lock), 'OpenOrCreate', 'ReadWrite', 'None')
    try { Refuses { Publish-AbRelease $config -Package $v2 -Release 2 -NoWatch } 'in progress' 'Accepted two publications at the same time' } finally { $lock.Dispose() }
    Assert ((Get-Page).Body -eq 'ready 1') 'A refused package changed the live version.'
    Pass 'Malicious package, wrong hash and simultaneous publication are refused.'

    # Things that belong to the server and leftovers of the old version, all in the slot that will be prepared
    $slotB = Get-AbPath $config SlotB
    $null = [IO.Directory]::CreateDirectory("$slotB\App_Data")
    [IO.File]::WriteAllText("$slotB\App_Data\keep.txt", 'server')
    [IO.File]::WriteAllText("$slotB\old-page.aspx", 'old')
    $xml = Read-AbXml "$slotB\Web.config"
    $xml.SelectSingleNode('/configuration/appSettings/add').SetAttribute('value', 'server value')
    $xml.Save("$slotB\Web.config")
    $newConfig = [IO.File]::ReadAllText("$repository\lab\app\Web.config").Replace('</appSettings>', '<add key="NewKey" value="do-not-log" /></appSettings><runtime><assemblyBinding xmlns="urn:schemas-microsoft-com:asm.v1"><dependentAssembly><assemblyIdentity name="Example" publicKeyToken="30ad4fe6b2a6aeed" culture="neutral" /><bindingRedirect oldVersion="0.0.0.0-13.0.0.0" newVersion="13.0.0.0" /></dependentAssembly></assemblyBinding></runtime>')
    $zip = [IO.Compression.ZipFile]::Open($v2, 'Update')
    $zip.GetEntry('Web.config').Delete()
    $writer = [IO.StreamWriter]::new($zip.CreateEntry('Web.config').Open()); $writer.Write($newConfig); $writer.Dispose(); $zip.Dispose()

    $stop = "$packages\stop"
    $clients = @(1..3 | ForEach-Object { Start-Client '/warmup.ashx' $stop })
    $slow = Start-Client '/slow.ashx?seconds=12' ''
    $limit = [datetime]::UtcNow.AddSeconds(120)
    while (@($script:readyFiles | Where-Object { ![IO.File]::Exists($_) }).Count) {
        Assert ([datetime]::UtcNow -lt $limit) 'The simulated visitors did not start.'
        Start-Sleep -Milliseconds 200
    }
    Start-Sleep -Seconds 2
    $result = Publish-AbRelease $config -Package $v2 -Release 2 -NoWatch
    Start-Sleep -Seconds 1
    [IO.File]::WriteAllText($stop, '')
    $answers = @($clients | Wait-Job -Timeout 60 | Receive-Job)
    $slowAnswer = [string](Wait-Job $slow -Timeout 60 | Receive-Job)
    $clients + $slow | Remove-Job -Force
    Assert ($result.Result -eq 'Published' -and $result.To -eq 'B' -and (Get-Page).Body -eq 'ready 2') 'Version 2 was not published.'
    $failures = @($answers | Where-Object { $_ -notmatch '^200 (A ready 1|B ready 2)$' })
    Assert ($answers.Count -gt 50 -and !$failures.Count) "$($failures.Count) of $($answers.Count) requests failed during the switch: $($failures | Select-Object -First 1)"
    Assert (@($answers -match 'ready 1').Count -and @($answers -match 'ready 2').Count) 'The clients did not cross the switch.'
    Assert ($slowAnswer -eq '200 A finished on version 1') "The long request did not finish on the old slot: $slowAnswer"
    Pass "Switch with $($answers.Count) requests, no failure, and a long request finished on the old version."

    $slotConfig = [IO.File]::ReadAllText("$slotB\Web.config")
    Assert ($slotConfig.Contains('server value') -and $slotConfig.Contains('AbDenyDirectAccess') -and [IO.File]::Exists("$slotB\App_Data\keep.txt")) 'Something that belongs to the server was replaced.'
    Assert ($slotConfig.Contains('newVersion="13.0.0.0"') -and !$slotConfig.Contains('NewKey')) 'Binding redirects or keys were not handled as expected.'
    Assert (![IO.File]::Exists("$slotB\old-page.aspx")) 'A file removed from the project is still in the slot.'
    $log = [IO.File]::ReadAllText((Get-AbPath $config Log))
    Assert ($log.Contains('Keys missing from the Web.config of slot B: NewKey') -and !$log.Contains('do-not-log')) 'The missing key was not reported, or its value was logged.'
    Pass 'Web.config and App_Data are kept, binding redirects follow the build and old files are removed.'

    Undo-AbRelease $config
    Assert ((Get-Page).Body -eq 'ready 1' -and (Get-Page).Slot -eq 'A') 'The rollback did not return to version 1.'
    Undo-AbRelease $config
    Assert ((Get-Page).Body -eq 'ready 2' -and (Get-Page).Slot -eq 'B') 'The second rollback did not return to version 2.'
    Pass 'Rollback goes to the previous version and back again.'

    Refuses { Publish-AbRelease $config -Package (New-Package 3 @{ Broken = $true }) -Release 3 -NoWatch } 'did not become healthy' 'Published a broken version'
    Assert ((Get-Page).Body -eq 'ready 2' -and (Get-AbStatus $config).RollbackTo -eq 'not available') 'The broken version reached the users, or a rollback that no longer exists was offered.'
    Pass 'A version that does not start is refused before the switch.'

    Refuses { Publish-AbRelease $config -Package (New-Package 4 @{ BreaksAfter = 4 }) -Release 4 -NoWatch } 'Traffic is back on B' 'Kept a version that failed right after the switch'
    Assert ((Get-Page).Body -eq 'ready 2') 'The traffic did not return after the failure.'
    Pass 'A version that fails right after the switch goes back by itself.'

    $result = Publish-AbRelease $config -Package (New-Package 5 @{ BreaksAfter = 8 }) -Release 5
    Assert ($result.Result -eq 'RolledBack' -and (Get-Page).Body -eq 'ready 2' -and (Get-AbState $config).active -eq 'B') 'The watch did not undo the defective version.'
    Pass 'A version that fails minutes later is undone by the watch.'

    $result = Publish-AbRelease $config -Package (New-Package 6) -Release 6
    Assert ($result.Result -eq 'Published' -and (Get-Page).Body -eq 'ready 6') 'A healthy version did not pass the watch.'
    [IO.File]::WriteAllText((Get-AbPath $config Marker), 'B')
    try { Refuses { Get-AbState $config } 'selector is routing to B' 'Did not notice that the route was changed by hand' } finally { [IO.File]::Delete((Get-AbPath $config Marker)) }
    Pass 'A healthy version passes the watch, and a route changed by hand is noticed.'

    if (Get-Command node -ErrorAction SilentlyContinue) {
        $runner = "$packages\jobs"
        Copy-Item -LiteralPath "$repository\lab\app" -Destination $runner -Recurse
        $runnerProcess = Start-Process node -ArgumentList "`"$repository\lab\standin-slot.js`"", "`"$runner`"", ($FirstPort + 5) -WindowStyle Hidden -PassThru
        try {
            $config.jobs = [pscustomobject]@{ path = $runner; healthUrl = "http://127.0.0.1:$($FirstPort + 5)/warmup.ashx" }
            Refuses { Update-AbJobRunner $config { $false } } 'jobs running' 'Updated the runner with a job in progress'
            Update-AbJobRunner $config { $true }
            Assert ((Invoke-AbProbe $config.jobs.healthUrl).Body -eq 'ready 6') 'The job runner did not receive the live version.'
            $live = Get-AbPath $config "Slot$((Get-AbState $config).active)"
            [IO.File]::WriteAllText("$runner\version.txt", 'old')
            [IO.File]::WriteAllText("$live\broken.txt", 'x')
            $config.warmupTimeoutSeconds = 3
            try { Refuses { Update-AbJobRunner $config { $true } } 'kept the previous version' 'Kept a broken job runner' } finally { [IO.File]::Delete("$live\broken.txt"); $config.warmupTimeoutSeconds = 30 }
            Assert ((Invoke-AbProbe $config.jobs.healthUrl).Body -eq 'ready old') 'The job runner was not restored.'
        } finally { $runnerProcess | Stop-Process -Force; $runnerProcess.WaitForExit(5000) | Out-Null }
        Pass 'The job runner follows the live version, waits for the queue and is restored after a failure.'
    }

    $entry = New-AbEntryWebConfig $config "$repository\config\entry.web.config.template" (Get-AbSeal $config)
    Assert ($entry.Contains("http://127.0.0.1:$($config.selectorPort)/") -and $entry.Contains('^www\.example\.com(:443)?$') -and !$entry.Contains('@@')) 'The entry Web.config is incomplete.'
    Assert (!(Add-AbSlotRules $config "$slotB\Web.config" "$repository\config\slot-rules.template.xml" (Get-AbSeal $config))) 'The rules of the slot were added twice.'
    if ($realIis) {
        $hostConfig = "$packages\applicationHost.config"
        Copy-Item -LiteralPath "$root\applicationHost.config" -Destination $hostConfig
        $iis = Open-AbIis $hostConfig
        $null = $iis.ApplicationPools.Add('Original'); $site = $iis.Sites.Add('Lab', 'http', "*:$($FirstPort + 9):", 'C:\original'); $site.Applications['/'].ApplicationPoolName = 'Original'
        $iis.CommitChanges(); $iis.Dispose()
        $iis = Open-AbIis $hostConfig
        foreach ($slot in 'A', 'B') {
            $pool = $iis.ApplicationPools["Lab-$slot"]
            Assert ($pool.StartMode -eq 'AlwaysRunning' -and $pool.ProcessModel.IdleTimeout -eq [TimeSpan]::Zero -and $pool.Recycling.PeriodicRestart.Time -eq [TimeSpan]::Zero) "Pool Lab-$slot can stop or recycle by itself."
        }
        $before = Set-AbEntrySite $iis $config 'C:\entry'
        $iis.CommitChanges(); $iis.Dispose()
        $iis = Open-AbIis $hostConfig
        $rootApp = $iis.Sites['Lab'].Applications['/']
        Assert ($rootApp.ApplicationPoolName -eq 'Lab-Entry' -and $rootApp.VirtualDirectories['/'].PhysicalPath -eq 'C:\entry' -and $iis.ApplicationPools['Lab-Entry'].ManagedRuntimeVersion -eq '') 'The entry was not configured.'
        Assert (($iis.ApplicationPools['Lab-Entry'].Recycling.PeriodicRestart.Schedule | ForEach-Object { $_.Time.ToString() }) -eq '04:30:00') 'The entry does not recycle at the fixed time.'
        Assert ($null -eq (Set-AbEntrySite $iis $config 'C:\entry')) 'The entry was configured twice.'
        Undo-AbEntrySite $iis ($before | ConvertTo-Json | ConvertFrom-Json)
        $iis.CommitChanges(); $iis.Dispose()
        $iis = Open-AbIis $hostConfig
        $rootApp = $iis.Sites['Lab'].Applications['/']
        Assert ($rootApp.ApplicationPoolName -eq 'Original' -and $rootApp.VirtualDirectories['/'].PhysicalPath -eq 'C:\original') 'Undo did not restore the original site.'
        $iis.Dispose()
        Pass 'The IIS settings of the slots and of the entry are applied and undone.'
    }
    Write-Host "`n$($script:passed) groups passed."
} catch {
    # Shows the reason on the summary page of GitHub Actions, without having to open the log.
    if ($env:GITHUB_ACTIONS) { Write-Host "::error title=Tests::$($_.Exception.Message -replace '\r?\n', ' ')" }
    throw
} finally {
    if ($script:jobs) { $script:jobs | Remove-Job -Force -ErrorAction SilentlyContinue }
    if ([IO.File]::Exists("$root\lab-processes.json")) { & "$repository\lab\Stop-AbLab.ps1" -Root $root | Out-Null }
    if (Test-Path -LiteralPath $packages) { Remove-Item -LiteralPath $packages -Recurse -Force }
}
