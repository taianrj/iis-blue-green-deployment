#requires -Version 5.1
<#
.SYNOPSIS Shows which slot is live, whether both are healthy and what the last operations were. It changes nothing.
.EXAMPLE .\scripts\Get-AbStatus.ps1 -ConfigPath C:\AbDeploy\ab.config.json
#>
param([Parameter(Mandatory = $true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1" -Force
Get-AbStatus (Import-AbConfig $ConfigPath)
