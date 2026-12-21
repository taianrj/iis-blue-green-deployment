#requires -Version 5.1
# Core of the A/B deployment: state, probes, switch, publish, rollback and watch.
# It does not depend on IIS, so it can be tested on any Windows machine.

$script:DefaultConfig = [ordered]@{
    siteName             = ''
    loopbackHost         = '127.0.0.1'
    selectorPort         = 18080
    slotPorts            = [pscustomobject]@{ A = 18081; B = 18082 }
    runtimeVersion       = 'v4.0'
    healthPath           = '/'
    healthText           = ''
    warmupPaths          = @()
    publicUrl            = ''
    preserve             = @('Web.config', 'App_Data')
    minFreeMemoryMB      = 1024
    minFreeDiskGB        = 2
    warmupTimeoutSeconds = 240
    watchMinutes         = 10
    watchIntervalSeconds = 15
    entryRecycleTime     = '04:30:00'
    jobs                 = $null
}

function Import-AbConfig {
    <# .SYNOPSIS Reads ab.config.json, fills in the defaults and refuses values that would break the setup. #>
    param([Parameter(Mandatory = $true)][string]$Path)
    $config = Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($name in $script:DefaultConfig.Keys) {
        if (!$config.PSObject.Properties[$name]) { $config | Add-Member -NotePropertyName $name -NotePropertyValue $script:DefaultConfig[$name] }
    }
    foreach ($name in 'root', 'appName', 'hostName') {
        if (!$config.PSObject.Properties[$name] -or [string]::IsNullOrWhiteSpace($config.$name)) { throw "ab.config.json: '$name' is required." }
    }
    if (![IO.Path]::IsPathRooted($config.root) -or $config.root.Contains('"')) { throw "ab.config.json: 'root' must be a full path." }
    if ($config.appName -notmatch '^[A-Za-z0-9_-]{1,40}$') { throw "ab.config.json: 'appName' accepts letters, digits, '-' and '_'." }
    if ($config.hostName -notmatch '^[A-Za-z0-9.-]+$') { throw "ab.config.json: 'hostName' must be a host name, without protocol or port." }
    $ports = @($config.selectorPort, $config.slotPorts.A, $config.slotPorts.B)
    if (@($ports | Select-Object -Unique).Count -ne 3 -or ($ports | Where-Object { $_ -lt 1024 -or $_ -gt 65535 })) { throw 'ab.config.json: use three different ports between 1024 and 65535.' }
    foreach ($path in @($config.healthPath) + @($config.warmupPaths)) { if ($path -and !$path.StartsWith('/')) { throw "ab.config.json: '$path' must start with '/'." } }
    $config.root = $config.root.TrimEnd('\')
    return $config
}

function Get-AbPath {
    param($Config, [ValidateSet('SlotA', 'SlotB', 'State', 'Marker', 'StateFile', 'History', 'Lock', 'Staging', 'Entry', 'Selector', 'Seal', 'Log')][string]$Name)
    $relative = @{
        SlotA = 'slots\A'; SlotB = 'slots\B'; State = 'state'; Marker = 'state\active-B'; StateFile = 'control\state.json'; History = 'control\history.jsonl'
        Lock = 'control\deploy.lock'; Staging = 'staging'; Entry = 'entry'; Selector = 'selector'; Seal = 'control\seal.txt'; Log = 'control\deploy.log'
    }
    return Join-Path $Config.root $relative[$Name]
}

function Write-AbLog {
    param($Config, [string]$Message)
    $line = '{0} {1}' -f [datetime]::UtcNow.ToString('o'), $Message
    Write-Host $line
    [IO.File]::AppendAllText((Get-AbPath $Config Log), $line + [Environment]::NewLine, [Text.UTF8Encoding]::new($false))
}

function Save-AbText {
    # A reader never sees a half-written file. [NullString] matters: PowerShell 5.1 turns $null into '' and File.Replace fails.
    param([string]$Path, [string]$Text)
    $temporary = "$Path.$([guid]::NewGuid().ToString('N')).tmp"
    [IO.File]::WriteAllText($temporary, $Text, [Text.UTF8Encoding]::new($false))
    if ([IO.File]::Exists($Path)) { [IO.File]::Replace($temporary, $Path, [NullString]::Value) } else { [IO.File]::Move($temporary, $Path) }
}

function Initialize-AbRoot {
    <# .SYNOPSIS Creates the folder structure, the seal and the first state. Running it again changes nothing. #>
    param($Config)
    foreach ($name in 'SlotA', 'SlotB', 'State', 'Staging', 'Entry', 'Selector') { $null = [IO.Directory]::CreateDirectory((Get-AbPath $Config $name)) }
    $null = [IO.Directory]::CreateDirectory((Join-Path $Config.root 'control'))
    $seal = Get-AbPath $Config Seal
    if (![IO.File]::Exists($seal)) {
        $bytes = New-Object byte[] 16
        $random = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $random.GetBytes($bytes) } finally { $random.Dispose() }
        Save-AbText $seal ([BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant())
    }
    if (![IO.File]::Exists((Get-AbPath $Config StateFile))) { Save-AbState $Config ([pscustomobject]@{ active = 'A'; release = 'initial'; previous = $null }) }
}

function Get-AbSeal { param($Config) return [IO.File]::ReadAllText((Get-AbPath $Config Seal)).Trim() }

function Get-AbState {
    <# .SYNOPSIS Returns the state and refuses to continue if the file and the real route disagree. #>
    param($Config)
    $state = [IO.File]::ReadAllText((Get-AbPath $Config StateFile)) | ConvertFrom-Json
    # Listing the folder fails when access is denied. File.Exists would just answer $false and point to the wrong slot.
    $marker = Split-Path (Get-AbPath $Config Marker) -Leaf
    $route = if (@(Get-ChildItem -LiteralPath (Get-AbPath $Config State) -Force -ErrorAction Stop | Where-Object { $_.Name -eq $marker }).Count) { 'B' } else { 'A' }
    if ($state.active -ne $route) { throw "The state file says $($state.active), but the selector is routing to $route. Check the server before publishing." }
    return $state
}

function Save-AbState {
    param($Config, $State)
    Save-AbText (Get-AbPath $Config StateFile) ($State | ConvertTo-Json -Depth 5)
}

function Add-AbHistory {
    param($Config, [string]$Action, [string]$Release, [string]$From, [string]$To, [string]$Result)
    $line = [ordered]@{ utc = [datetime]::UtcNow.ToString('o'); user = [Environment]::UserName; action = $Action; release = $Release; from = $From; to = $To; result = $Result } | ConvertTo-Json -Compress
    [IO.File]::AppendAllText((Get-AbPath $Config History), $line + [Environment]::NewLine, [Text.UTF8Encoding]::new($false))
}

function Invoke-AbProbe {
    <# .SYNOPSIS One GET, without following redirects and without using a proxy. Never throws because of the HTTP status. #>
    param([string]$Url, [hashtable]$Headers = @{}, [int]$TimeoutSec = 30)
    $request = [Net.WebRequest]::CreateHttp($Url)
    $request.Timeout = $TimeoutSec * 1000
    $request.ReadWriteTimeout = $TimeoutSec * 1000
    $request.AllowAutoRedirect = $false
    $request.Proxy = $null
    $request.UserAgent = 'AbDeploy-Probe'
    foreach ($name in $Headers.Keys) { $request.Headers[$name] = [string]$Headers[$name] }
    $response = $null
    try {
        try { $response = $request.GetResponse() }
        catch [Net.WebException] {
            $response = $_.Exception.Response
            if (!$response) { return [pscustomobject]@{ Status = 0; Body = ''; Slot = ''; Error = $_.Exception.Message } }
        }
        $reader = [IO.StreamReader]::new($response.GetResponseStream())
        try { $body = $reader.ReadToEnd() } finally { $reader.Dispose() }
        return [pscustomobject]@{ Status = [int]$response.StatusCode; Body = $body; Slot = [string]$response.Headers['X-Ab-Slot']; Error = '' }
    } finally { if ($response) { $response.Dispose() } }
}

function Test-AbHealth {
    <# .SYNOPSIS Returns '' when healthy or the reason when not. Without -Slot it goes through the selector. #>
    param($Config, [string]$Slot, [string]$ExpectedSlot, [string]$Path = $Config.healthPath, [int]$TimeoutSec = 30)
    $port = if ($Slot) { $Config.slotPorts.$Slot } else { $Config.selectorPort }
    $result = Invoke-AbProbe "http://$($Config.loopbackHost):$port$Path" @{ 'X-Ab-Seal' = (Get-AbSeal $Config); 'X-Ab-Client' = '127.0.0.1' } $TimeoutSec
    if ($result.Status -eq 0) { return "no answer from port ${port}: $($result.Error)" }
    if ($result.Status -ne 200) { return "HTTP $($result.Status) from $Path on port $port" }
    if ($Path -eq $Config.healthPath -and $Config.healthText -and !$result.Body.Contains($Config.healthText)) { return "$Path answered 200, but without the expected text" }
    if ($ExpectedSlot -and $result.Slot -cne $ExpectedSlot) { return "slot $($result.Slot) answered instead of $ExpectedSlot" }
    return ''
}

function Test-AbPublicUrl {
    <# .SYNOPSIS Checks the real address, including DNS, certificate and CDN, and that internal headers do not leak. #>
    param($Config)
    if (!$Config.publicUrl) { return '' }
    $separator = if ($Config.publicUrl.Contains('?')) { '&' } else { '?' }
    $result = Invoke-AbProbe "$($Config.publicUrl)${separator}ab-check=$([guid]::NewGuid().ToString('N'))"
    if ($result.Status -ne 200) { return "public address answered HTTP $($result.Status) $($result.Error)".Trim() }
    if ($result.Slot) { return 'public address exposes the X-Ab-Slot header' }
    return ''
}

function Wait-AbHealthy {
    param($Config, [string]$Slot)
    $limit = [datetime]::UtcNow.AddSeconds($Config.warmupTimeoutSeconds)
    $good = 0
    while ($good -lt 2) {
        $problem = Test-AbHealth $Config -Slot $Slot -TimeoutSec ([Math]::Max(5, [Math]::Min(120, $Config.warmupTimeoutSeconds)))
        if ($problem) { $good = 0 } else { $good++; continue }
        if ([datetime]::UtcNow -ge $limit) { throw "Slot $Slot did not become healthy in $($Config.warmupTimeoutSeconds) s: $problem" }
        Start-Sleep -Seconds 1
    }
    foreach ($path in @($Config.warmupPaths | Where-Object { $_ })) {
        $problem = Test-AbHealth $Config -Slot $Slot -Path $path -TimeoutSec 120
        if ($problem) { throw "Slot ${Slot}: $problem" }
    }
}

function Set-AbRoute {
    # The selector looks for this file on every request. Requests already in progress finish on the slot where they started.
    param($Config, [ValidateSet('A', 'B')][string]$Slot)
    $marker = Get-AbPath $Config Marker
    if ($Slot -eq 'B') { [IO.File]::WriteAllText($marker, 'B') } else { [IO.File]::Delete($marker) }
}

function Confirm-AbRoute {
    param($Config, [string]$Slot, [int]$Times = 5)
    for ($i = 0; $i -lt $Times; $i++) {
        $problem = Test-AbHealth $Config -ExpectedSlot $Slot
        if (!$problem -and $i -eq 0) { $problem = Test-AbPublicUrl $Config }
        if ($problem) { return $problem }
        Start-Sleep -Milliseconds 300
    }
    return ''
}

function Switch-AbSlot {
    <# .SYNOPSIS Moves the traffic and goes back by itself if the new slot is not confirmed. #>
    param($Config, [string]$From, [string]$To)
    Set-AbRoute $Config $To
    $problem = Confirm-AbRoute $Config $To
    if (!$problem) { return }
    Set-AbRoute $Config $From
    $return = Confirm-AbRoute $Config $From
    if ($return) { throw "CRITICAL. Slot $To failed ($problem) and the return to $From was not confirmed ($return)." }
    throw "Slot $To failed after the switch ($problem). Traffic is back on $From."
}

function Enter-AbLock {
    param($Config)
    try { return [IO.File]::Open((Get-AbPath $Config Lock), 'OpenOrCreate', 'ReadWrite', 'None') }
    catch [IO.IOException] { throw 'Another publication is in progress.' }
}

function Assert-AbResources {
    param($Config)
    $memory = [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
    if ($memory -lt $Config.minFreeMemoryMB) { throw "Only $memory MB of free memory. Two versions need to run at the same time ($($Config.minFreeMemoryMB) MB required)." }
    $disk = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($Config.root)).AvailableFreeSpace / 1GB
    if ($disk -lt $Config.minFreeDiskGB) { throw ('Only {0:N1} GB of free disk space.' -f $disk) }
}

function Test-AbPreserved {
    param($Config, [string]$RelativePath)
    foreach ($item in @($Config.preserve) + 'app_offline.htm') {
        $item = $item.Replace('/', '\').Trim('\')
        if ($RelativePath -eq $item -or $RelativePath.StartsWith($item + '\', [StringComparison]::OrdinalIgnoreCase)) { return $true }
    }
    return $false
}

function Expand-AbPackage {
    <# .SYNOPSIS Extracts the ZIP to an empty folder and refuses entries that try to leave it. #>
    param([string]$Package, [string]$Destination)
    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $null = [IO.Directory]::CreateDirectory($Destination)
    $base = [IO.Path]::GetFullPath($Destination).TrimEnd('\') + '\'
    $zip = [IO.Compression.ZipFile]::OpenRead($Package)
    try {
        foreach ($entry in $zip.Entries) {
            $name = $entry.FullName.Replace('/', '\')
            if ($name.EndsWith('\')) { continue }
            if ([IO.Path]::IsPathRooted($name) -or $name.Contains(':') -or $name.Split('\') -contains '..') { throw "Package refused. Invalid path: $($entry.FullName)" }
            $target = [IO.Path]::GetFullPath((Join-Path $base $name))
            if (!$target.StartsWith($base, [StringComparison]::OrdinalIgnoreCase)) { throw "Package refused. Invalid path: $($entry.FullName)" }
            $null = [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $target, $false)
        }
    } finally { $zip.Dispose() }
}

function Get-AbFiles {
    param([string]$Folder)
    $base = [IO.Path]::GetFullPath($Folder).TrimEnd('\') + '\'
    foreach ($file in Get-ChildItem -LiteralPath $Folder -Recurse -File -Force) { [pscustomobject]@{ Name = $file.FullName.Substring($base.Length); FullName = $file.FullName; Length = $file.Length } }
}

function Invoke-AbRetry {
    # A DLL or a native library may stay locked for a few seconds after the application goes offline.
    param([scriptblock]$Action, [int]$Times = 60)
    for ($i = 1; ; $i++) {
        try { return & $Action }
        catch {
            $cause = $_.Exception.GetBaseException()
            if ($i -ge $Times -or ($cause -isnot [IO.IOException] -and $cause -isnot [UnauthorizedAccessException])) { throw }
            Start-Sleep -Milliseconds 500
        }
    }
}

function Sync-AbFolder {
    <# .SYNOPSIS Makes the slot equal to the package, keeping only the preserved items, and checks every file by hash. #>
    param($Config, [string]$Source, [string]$Destination)
    $wanted = @{}
    $changed = 0
    foreach ($file in Get-AbFiles $Source) {
        if (Test-AbPreserved $Config $file.Name) { continue }
        $wanted[$file.Name] = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
        $target = Join-Path $Destination $file.Name
        if ([IO.File]::Exists($target) -and (Get-Item -LiteralPath $target -Force).Length -eq $file.Length -and (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -eq $wanted[$file.Name]) { continue }
        $null = [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
        Invoke-AbRetry { [IO.File]::Copy($file.FullName, $target, $true) }
        $changed++
    }
    $removed = 0
    foreach ($file in @(Get-AbFiles $Destination)) {
        if ($wanted.ContainsKey($file.Name) -or (Test-AbPreserved $Config $file.Name)) { continue }
        Invoke-AbRetry { [IO.File]::Delete($file.FullName) }
        $removed++
    }
    foreach ($name in $wanted.Keys) {
        if ((Get-FileHash -LiteralPath (Join-Path $Destination $name) -Algorithm SHA256).Hash -ne $wanted[$name]) { throw "File different after the copy: $name" }
    }
    return [pscustomobject]@{ Files = $wanted.Count; Changed = $changed; Removed = $removed }
}

function Read-AbXml {
    param([string]$Path)
    $xml = [xml]::new()
    $xml.PreserveWhitespace = $true
    $xml.XmlResolver = $null
    $xml.Load($Path)
    return $xml
}

function Update-AbWebConfig {
    <#
    .SYNOPSIS Web.config belongs to the server and is never replaced, but two parts of it depend on the build.
    .DESCRIPTION The binding redirects are copied from the package, because they must match the DLLs. New appSettings keys are only reported, by name.
    #>
    param([string]$PackageConfig, [string]$SlotConfig)
    if (![IO.File]::Exists($PackageConfig) -or ![IO.File]::Exists($SlotConfig)) { return @() }
    $new = Read-AbXml $PackageConfig
    $current = Read-AbXml $SlotConfig
    $query = "/configuration/runtime/*[local-name()='assemblyBinding']"
    $wanted = $new.SelectSingleNode($query)
    $existing = $current.SelectSingleNode($query)
    if ($wanted -and (!$existing -or ($existing.OuterXml -replace '\s+', ' ') -ne ($wanted.OuterXml -replace '\s+', ' '))) {
        $runtime = $current.SelectSingleNode('/configuration/runtime')
        if (!$runtime) { $runtime = $current.DocumentElement.AppendChild($current.CreateElement('runtime')) }
        $imported = $current.ImportNode($wanted, $true)
        if ($existing) { $null = $runtime.ReplaceChild($imported, $existing) } else { $null = $runtime.AppendChild($imported) }
        $current.Save($SlotConfig)
    }
    $known = @($current.SelectNodes('/configuration/appSettings/add') | ForEach-Object { $_.GetAttribute('key') })
    return @($new.SelectNodes('/configuration/appSettings/add') | ForEach-Object { $_.GetAttribute('key') } | Where-Object { $_ -notin $known })
}

function Publish-AbRelease {
    <# .SYNOPSIS Prepares the inactive slot, warms it up, moves the traffic and watches the result. #>
    param($Config, [Parameter(Mandatory = $true)][string]$Package, [Parameter(Mandatory = $true)][string]$Release, [string]$Sha256, [switch]$NoWatch)
    if (![IO.File]::Exists($Package)) { throw "Package not found: $Package" }
    $lock = Enter-AbLock $Config
    $staging = Join-Path (Get-AbPath $Config Staging) ([guid]::NewGuid().ToString('N'))
    try {
        $state = Get-AbState $Config
        $from = $state.active
        $to = if ($from -eq 'A') { 'B' } else { 'A' }
        if ($Sha256 -and (Get-FileHash -LiteralPath $Package -Algorithm SHA256).Hash -ne $Sha256) { throw 'The package does not match the informed SHA-256.' }
        Assert-AbResources $Config
        Write-AbLog $Config "Publishing '$Release': $from is live, $to will be prepared."
        Expand-AbPackage $Package $staging

        # From here on the old version in the inactive slot is being replaced. Rolling back is not possible until this publication ends well.
        Save-AbState $Config ([pscustomobject]@{ active = $from; release = $state.release; previous = $null })
        $slotPath = Get-AbPath $Config "Slot$to"
        $offline = Join-Path $slotPath 'app_offline.htm'
        try {
            [IO.File]::WriteAllText($offline, '<!doctype html><title>Offline</title>This slot is being prepared.')
            $sync = Sync-AbFolder $Config $staging $slotPath
            Write-AbLog $Config "Slot ${to}: $($sync.Files) files checked, $($sync.Changed) copied, $($sync.Removed) removed."
            $missing = @(Update-AbWebConfig (Join-Path $staging 'Web.config') (Join-Path $slotPath 'Web.config'))
            if ($missing.Count) { Write-AbLog $Config "WARNING. Keys missing from the Web.config of slot ${to}: $($missing -join ', ')." }
            Invoke-AbRetry { [IO.File]::Delete($offline) }
            Wait-AbHealthy $Config $to
            Write-AbLog $Config "Slot $to is warm and healthy."
            Switch-AbSlot $Config $from $to
        } catch {
            Add-AbHistory $Config 'publish' $Release $from $to "refused: $($_.Exception.Message)"
            Write-AbLog $Config "NOT PUBLISHED. $($_.Exception.Message) Users remain on $from."
            throw
        }
        $current = [pscustomobject]@{ active = $to; release = $Release; previous = [pscustomobject]@{ slot = $from; release = $state.release } }
        Save-AbState $Config $current
        Add-AbHistory $Config 'publish' $Release $from $to 'published'
        Write-AbLog $Config "PUBLISHED. '$Release' is live on $to. '$($state.release)' is ready on $from."
        $result = 'Published'
        if (!$NoWatch -and !(Watch-AbRelease $Config $current)) { $result = 'RolledBack' }
        return [pscustomobject]@{ Result = $result; Release = $Release; From = $from; To = $to }
    } finally {
        if (Test-Path -LiteralPath $staging) { Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue }
        $lock.Dispose()
    }
}

function Invoke-AbReturn {
    param($Config, $State, [string]$Action)
    if (!$State.previous) { throw 'There is no previous version ready. It is replaced when a new publication starts.' }
    $to = $State.previous.slot
    $problem = Test-AbHealth $Config -Slot $to -TimeoutSec 120
    if ($problem) { throw "The previous version is not healthy: $problem" }
    Switch-AbSlot $Config $State.active $to
    Save-AbState $Config ([pscustomobject]@{ active = $to; release = $State.previous.release; previous = [pscustomobject]@{ slot = $State.active; release = $State.release } })
    Add-AbHistory $Config $Action $State.previous.release $State.active $to 'returned'
    Write-AbLog $Config "RETURNED. '$($State.previous.release)' is live on $to."
}

function Undo-AbRelease {
    <# .SYNOPSIS Sends the traffic back to the previous version, which is still warm in the other slot. #>
    param($Config)
    $lock = Enter-AbLock $Config
    try { Invoke-AbReturn $Config (Get-AbState $Config) 'rollback' } finally { $lock.Dispose() }
}

function Watch-AbRelease {
    <# .SYNOPSIS Watches the new version. Two failures in a row send the traffic back. Returns $false in that case. #>
    param($Config, $State)
    $limit = [datetime]::UtcNow.AddMinutes($Config.watchMinutes)
    $failures = 0
    Write-AbLog $Config "Watching for $($Config.watchMinutes) minute(s)."
    while ([datetime]::UtcNow -lt $limit) {
        Start-Sleep -Seconds $Config.watchIntervalSeconds
        # The local route decides. An internet or CDN failure must not undo a healthy version.
        $problem = Test-AbHealth $Config -ExpectedSlot $State.active
        if (!$problem) { $failures = 0; continue }
        $failures++
        Write-AbLog $Config "Watch: failure $failures. $problem"
        if ($failures -ge 2) { Invoke-AbReturn $Config $State 'automatic-rollback'; return $false }
    }
    Write-AbLog $Config 'Watch finished without failures.'
    return $true
}

function Update-AbJobRunner {
    <#
    .SYNOPSIS Gives the job runner the same version that is live on the site, with a backup and automatic return.
    .PARAMETER IsIdle Block that answers $true when no job is running. The queue is different in each system, so this check is yours.
    #>
    param($Config, [Parameter(Mandatory = $true)][scriptblock]$IsIdle)
    if (!$Config.jobs -or !$Config.jobs.path -or !$Config.jobs.healthUrl) { throw "Fill in 'jobs.path' and 'jobs.healthUrl' in ab.config.json." }
    $runner = $Config.jobs.path
    if (![IO.File]::Exists((Join-Path $runner 'Web.config'))) { throw "The job runner was not found in $runner." }
    $lock = Enter-AbLock $Config
    try {
        $state = Get-AbState $Config
        $source = Get-AbPath $Config "Slot$($state.active)"
        if (!(& $IsIdle)) { throw 'There are jobs running. Try again when the queue is idle.' }
        $backup = Join-Path $Config.root 'control\jobs-backup'
        if (Test-Path -LiteralPath $backup) { Remove-Item -LiteralPath $backup -Recurse -Force }
        Copy-Item -LiteralPath $runner -Destination $backup -Recurse
        $offline = Join-Path $runner 'app_offline.htm'
        $wait = {
            $limit = [datetime]::UtcNow.AddSeconds($Config.warmupTimeoutSeconds)
            while ((Invoke-AbProbe $Config.jobs.healthUrl -TimeoutSec 120).Status -ne 200) {
                if ([datetime]::UtcNow -ge $limit) { throw 'The job runner did not become healthy.' }
                Start-Sleep -Seconds 1
            }
        }
        try {
            [IO.File]::WriteAllText($offline, 'Updating.')
            $null = Sync-AbFolder $Config $source $runner
            $null = Update-AbWebConfig (Join-Path $source 'Web.config') (Join-Path $runner 'Web.config')
            Invoke-AbRetry { [IO.File]::Delete($offline) }
            & $wait
        } catch {
            $problem = $_.Exception.Message
            [IO.File]::WriteAllText($offline, 'Restoring.')
            $null = Sync-AbFolder $Config $backup $runner
            Invoke-AbRetry { [IO.File]::Copy((Join-Path $backup 'Web.config'), (Join-Path $runner 'Web.config'), $true) }
            Invoke-AbRetry { [IO.File]::Delete($offline) }
            & $wait
            Add-AbHistory $Config 'jobs' $state.release '' '' "restored: $problem"
            throw "The job runner kept the previous version. $problem"
        }
        Add-AbHistory $Config 'jobs' $state.release '' '' 'updated'
        Write-AbLog $Config "Job runner updated to '$($state.release)'."
    } finally { $lock.Dispose() }
}

function Get-AbStatus {
    <# .SYNOPSIS Read-only summary of the route, the slots and the last operations. #>
    param($Config)
    $state = Get-AbState $Config
    $history = Get-AbPath $Config History
    [pscustomobject]@{
        Active       = $state.active
        Release      = $state.release
        RollbackTo   = if ($state.previous) { "$($state.previous.release) (slot $($state.previous.slot))" } else { 'not available' }
        Selector     = if ($p = Test-AbHealth $Config -ExpectedSlot $state.active -TimeoutSec 10) { $p } else { 'OK' }
        SlotA        = if ($p = Test-AbHealth $Config -Slot A -TimeoutSec 10) { $p } else { 'OK' }
        SlotB        = if ($p = Test-AbHealth $Config -Slot B -TimeoutSec 10) { $p } else { 'OK' }
        Public       = if (!$Config.publicUrl) { 'not configured' } elseif ($p = Test-AbPublicUrl $Config) { $p } else { 'OK' }
        LastActions  = if ([IO.File]::Exists($history)) { @(Get-Content -LiteralPath $history -Encoding UTF8 -Tail 5 | ForEach-Object { $h = $_ | ConvertFrom-Json; "$($h.utc) $($h.action) $($h.release) $($h.from)->$($h.to) $($h.result)" }) } else { @() }
    }
}

function New-AbCaddyfile {
    <# .SYNOPSIS Fills in the Caddyfile template with the ports and the state folder. #>
    param($Config, [string]$Template)
    $text = [IO.File]::ReadAllText($Template)
    $values = @{ SELECTOR_PORT = $Config.selectorPort; LOOPBACK = $Config.loopbackHost; PORT_A = $Config.slotPorts.A; PORT_B = $Config.slotPorts.B; STATE_DIR = (Get-AbPath $Config State).Replace('\', '/') }
    foreach ($name in $values.Keys) { $text = $text.Replace("@@$name@@", [string]$values[$name]) }
    return $text
}

Export-ModuleMember -Function Import-AbConfig, Get-AbPath, Get-AbSeal, Get-AbState, Initialize-AbRoot, Invoke-AbProbe, Test-AbHealth, Test-AbPublicUrl, Publish-AbRelease, Undo-AbRelease, Update-AbJobRunner, Get-AbStatus, New-AbCaddyfile, Save-AbText, Write-AbLog, Sync-AbFolder, Expand-AbPackage, Read-AbXml, Update-AbWebConfig
