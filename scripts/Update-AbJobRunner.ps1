#requires -Version 5.1
<#
.SYNOPSIS Updates the background job runner to the version that is live on the site.
.PARAMETER IdleQuery SQL that returns 0 when no job is running. The default works with Hangfire on SQL Server.
.EXAMPLE .\scripts\Update-AbJobRunner.ps1 -ConfigPath C:\AbDeploy\ab.config.json -ConnectionString 'Server=.;Database=MyApp;Integrated Security=true'
#>
param(
    [Parameter(Mandatory = $true)][string]$ConfigPath,
    [Parameter(Mandatory = $true)][string]$ConnectionString,
    [string]$IdleQuery = "SELECT COUNT(*) FROM HangFire.Job WITH (READCOMMITTEDLOCK) WHERE StateName = N'Processing'"
)
$ErrorActionPreference = 'Stop'
Import-Module "$PSScriptRoot\..\src\AbDeploy.psm1" -Force
$isIdle = {
    $connection = [Data.SqlClient.SqlConnection]::new($ConnectionString)
    try {
        $connection.Open()
        $command = $connection.CreateCommand()
        $command.CommandText = $IdleQuery
        return [int]$command.ExecuteScalar() -eq 0
    } finally { $connection.Dispose() }
}.GetNewClosure()
try { Update-AbJobRunner (Import-AbConfig $ConfigPath) $isIdle } catch { Write-Host $_.Exception.Message -ForegroundColor Red; exit 1 }
