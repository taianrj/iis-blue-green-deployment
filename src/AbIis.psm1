#requires -Version 5.1
# IIS configuration. Every function receives an open ServerManager, so the same code runs on the real server and on a test file.

$script:SlotVariables = 'HTTP_HOST', 'REMOTE_ADDR', 'HTTPS', 'SERVER_PORT', 'SERVER_PORT_SECURE'
$script:EntryVariables = 'HTTP_X_AB_SEAL', 'HTTP_X_AB_CLIENT'

function Open-AbIis {
    param([string]$ConfigPath)
    if ($ConfigPath) { return [Microsoft.Web.Administration.ServerManager]::new($false, $ConfigPath) }
    $dll = Join-Path $env:SystemRoot 'System32\inetsrv\Microsoft.Web.Administration.dll'
    if (![IO.File]::Exists($dll)) { throw 'IIS is not installed on this machine.' }
    Add-Type -Path $dll
    return [Microsoft.Web.Administration.ServerManager]::new()
}

function Add-AbAllowedVariables {
    # URL Rewrite only writes the server variables that are on this list.
    param($Iis, [string]$SiteName, [string[]]$Names)
    $collection = $Iis.GetApplicationHostConfiguration().GetSection('system.webServer/rewrite/allowedServerVariables', $SiteName).GetCollection()
    $known = @($collection | ForEach-Object { [string]$_['name'] })
    foreach ($name in $Names | Where-Object { $_ -notin $known }) {
        $element = $collection.CreateElement('add')
        $element['name'] = [string]$name
        $null = $collection.Add($element)
    }
}

function Set-AbSlotSite {
    <# .SYNOPSIS Creates or adjusts the pool and the site of one slot. They only answer on this machine. #>
    param($Iis, $Config, [ValidateSet('A', 'B')][string]$Slot, [string]$Path)
    $name = "$($Config.appName)-$Slot"
    $pool = $Iis.ApplicationPools[$name]
    if (!$pool) { $pool = $Iis.ApplicationPools.Add($name) }
    $pool.ManagedRuntimeVersion = [string]$Config.runtimeVersion
    $pool.StartMode = 'AlwaysRunning'
    # Without these two lines IIS stops the slot when idle and recycles it every 29 hours, at an hour that changes every day.
    $pool.ProcessModel.IdleTimeout = [TimeSpan]::Zero
    $pool.Recycling.PeriodicRestart.Time = [TimeSpan]::Zero
    $address = $null
    $binding = if ([Net.IPAddress]::TryParse($Config.loopbackHost, [ref]$address)) { "$($Config.loopbackHost):$($Config.slotPorts.$Slot):" } else { "*:$($Config.slotPorts.$Slot):$($Config.loopbackHost)" }
    $site = $Iis.Sites[$name]
    if (!$site) { $site = $Iis.Sites.Add($name, 'http', $binding, $Path) }
    if ($site.Bindings.Count -ne 1 -or $site.Bindings[0].BindingInformation -ne $binding) { throw "Site $name already exists with other bindings. Check it before continuing." }
    $site.ServerAutoStart = $true
    $site.Applications['/'].ApplicationPoolName = $name
    $site.Applications['/'].VirtualDirectories['/'].PhysicalPath = $Path
    $site.Applications['/'].SetAttributeValue('preloadEnabled', $true)
}

function Install-AbSlotSites {
    <# .SYNOPSIS Creates both slots. IIS only accepts settings for a site after it is saved, so there are two commits. #>
    param($Iis, $Config, [hashtable]$Paths)
    foreach ($slot in 'A', 'B') { Set-AbSlotSite $Iis $Config $slot $Paths[$slot] }
    $Iis.CommitChanges()
    foreach ($slot in 'A', 'B') { Add-AbAllowedVariables $Iis "$($Config.appName)-$slot" $script:SlotVariables }
    $Iis.CommitChanges()
}

function Set-AbEntrySite {
    <#
    .SYNOPSIS Turns the existing public site into the fixed entry and returns what is needed to undo it.
    .DESCRIPTION The site keeps its bindings and certificate. Only the folder and the pool change. Moving the HTTPS binding to another site can cause 404 or certificate errors during the change.
    #>
    param($Iis, $Config, [string]$EntryPath)
    $site = $Iis.Sites[$Config.siteName]
    if (!$site) { throw "Site not found: $($Config.siteName)" }
    if ($site.Applications.Count -ne 1) { throw 'The public site has child applications. Plan where they will live before continuing.' }
    $root = $site.Applications['/']
    $poolName = "$($Config.appName)-Entry"
    if ($root.ApplicationPoolName -eq $poolName) { return $null }
    $before = [ordered]@{ siteName = $Config.siteName; pool = $root.ApplicationPoolName; path = $root.VirtualDirectories['/'].PhysicalPath }
    $pool = $Iis.ApplicationPools[$poolName]
    if (!$pool) { $pool = $Iis.ApplicationPools.Add($poolName) }
    $pool.ManagedRuntimeVersion = ''
    $pool.Recycling.PeriodicRestart.Time = [TimeSpan]::Zero
    $pool.Recycling.PeriodicRestart.Schedule.Clear()
    $null = $pool.Recycling.PeriodicRestart.Schedule.Add([TimeSpan]::Parse($Config.entryRecycleTime))
    $root.ApplicationPoolName = $poolName
    $root.VirtualDirectories['/'].PhysicalPath = $EntryPath
    Add-AbAllowedVariables $Iis $Config.siteName $script:EntryVariables
    return $before
}

function Undo-AbEntrySite {
    param($Iis, $Before)
    $root = $Iis.Sites[$Before.siteName].Applications['/']
    $root.ApplicationPoolName = $Before.pool
    $root.VirtualDirectories['/'].PhysicalPath = $Before.path
}

function New-AbEntryWebConfig {
    param($Config, [string]$Template, [string]$Seal)
    $text = [IO.File]::ReadAllText($Template)
    $values = @{ HOST = $Config.hostName; HOST_REGEX = [regex]::Escape($Config.hostName); SELECTOR_PORT = $Config.selectorPort; SEAL = $Seal }
    foreach ($name in $values.Keys) { $text = $text.Replace("@@$name@@", [string]$values[$name]) }
    $null = [xml]$text
    return $text
}

function Add-AbSlotRules {
    <#
    .SYNOPSIS Adds the A/B rules and the warm-up page to the Web.config of a slot, before the rules of the application.
    .DESCRIPTION Returns $false when they were already there.
    #>
    param($Config, [string]$WebConfig, [string]$Template, [string]$Seal)
    $text = [IO.File]::ReadAllText($Template)
    $values = @{ HOST = $Config.hostName; SEAL = $Seal; WARMUP_REGEX = [regex]::Escape($Config.healthPath.TrimStart('/').Split('?')[0]) }
    foreach ($name in $values.Keys) { $text = $text.Replace("@@$name@@", [string]$values[$name]) }
    $xml = Read-AbXml $WebConfig
    if ($xml.SelectSingleNode("//rewrite/rules/rule[@name='AbDenyDirectAccess']")) { return $false }
    $server = $xml.SelectSingleNode('/configuration/system.webServer')
    if (!$server) { $server = $xml.DocumentElement.AppendChild($xml.CreateElement('system.webServer')) }
    $rewrite = $server.SelectSingleNode('rewrite')
    if (!$rewrite) { $rewrite = $server.AppendChild($xml.CreateElement('rewrite')) }
    $rules = $rewrite.SelectSingleNode('rules')
    if (!$rules) { $rules = $rewrite.AppendChild($xml.CreateElement('rules')) }
    $fragment = $xml.CreateDocumentFragment()
    $fragment.InnerXml = $text
    $first = $rules.SelectSingleNode('rule')
    if ($first) { $null = $rules.InsertBefore($fragment, $first) } else { $null = $rules.AppendChild($fragment) }
    if (!$server.SelectSingleNode('applicationInitialization')) {
        $initialization = $server.AppendChild($xml.CreateElement('applicationInitialization'))
        $initialization.SetAttribute('doAppInitAfterRestart', 'true')
        $page = $initialization.AppendChild($xml.CreateElement('add'))
        $page.SetAttribute('initializationPage', $Config.healthPath)
    }
    $xml.Save($WebConfig)
    return $true
}

Export-ModuleMember -Function Open-AbIis, Install-AbSlotSites, Set-AbEntrySite, Undo-AbEntrySite, New-AbEntryWebConfig, Add-AbSlotRules
