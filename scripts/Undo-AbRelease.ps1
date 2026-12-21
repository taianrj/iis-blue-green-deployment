#requires -Version 5.1
<#
.SYNOPSIS Sends the users back to the previous version, which is still running in the other slot. Run it again to return.
.EXAMPLE .\scripts\Undo-AbRelease.ps1 -ConfigPath C:\AbDeploy\ab.config.json
#>
param([Parameter(Mandatory = $true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1" -Force
try { Undo-AbRelease (Import-AbConfig $ConfigPath) } catch { Write-Host $_.Exception.Message -ForegroundColor Red; exit 1 }
