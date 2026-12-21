#requires -Version 5.1
<#
.SYNOPSIS Publishes a ZIP with the build of the application, without taking the site down.
.DESCRIPTION Exit code 0: published. 1: refused or failed, and users remain on the previous version. 2: published and then undone by the watch.
.EXAMPLE .\scripts\Publish-AbRelease.ps1 -ConfigPath C:\AbDeploy\ab.config.json -Package C:\builds\myapp-1.4.0.zip -Release 1.4.0
#>
param(
    [Parameter(Mandatory = $true)][string]$ConfigPath,
    [Parameter(Mandatory = $true)][string]$Package,
    [Parameter(Mandatory = $true)][string]$Release,
    [string]$Sha256,
    [switch]$NoWatch
)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1" -Force
try { $result = Publish-AbRelease (Import-AbConfig $ConfigPath) -Package $Package -Release $Release -Sha256 $Sha256 -NoWatch:$NoWatch }
catch { Write-Host $_.Exception.Message -ForegroundColor Red; exit 1 }
$result | Format-List
if ($result.Result -ne 'Published') { exit 2 }
