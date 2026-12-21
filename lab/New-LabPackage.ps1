#requires -Version 5.1
<#
.SYNOPSIS Creates a ZIP of the lab application, healthy or with a defect on purpose.
.PARAMETER Broken The health page always answers 500. The publication must be refused before the switch.
.PARAMETER BreaksAfter The health page answers N times and then fails. The traffic must go back by itself.
.EXAMPLE .\lab\New-LabPackage.ps1 -Version 2 -Output $env:TEMP\lab-2.zip
#>
param([Parameter(Mandatory = $true)][string]$Version, [Parameter(Mandatory = $true)][string]$Output, [switch]$Broken, [int]$BreaksAfter = 0)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$folder = Join-Path ([IO.Path]::GetTempPath()) ('ab-package-' + [guid]::NewGuid().ToString('N'))
try {
    Copy-Item -LiteralPath "$PSScriptRoot\app" -Destination $folder -Recurse
    [IO.File]::WriteAllText("$folder\version.txt", $Version)
    if ($Broken) { [IO.File]::WriteAllText("$folder\broken.txt", 'x') }
    if ($BreaksAfter) { [IO.File]::WriteAllText("$folder\breaks-after.txt", [string]$BreaksAfter) }
    if ([IO.File]::Exists($Output)) { [IO.File]::Delete($Output) }
    [IO.Compression.ZipFile]::CreateFromDirectory($folder, [IO.Path]::GetFullPath($Output))
} finally { if (Test-Path -LiteralPath $folder) { Remove-Item -LiteralPath $folder -Recurse -Force } }
Get-Item -LiteralPath $Output
