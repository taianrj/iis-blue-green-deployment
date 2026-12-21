# 2. Local lab

[Previous: how it works](01-how-it-works.md) · [Next: prepare your application](03-prepare-your-application.md) · [Português](pt-BR/02-laboratorio-local.md)

The lab runs the same scripts used on the server, on your computer. It does not need administrator rights and does not touch IIS. Everything lives in one temporary folder.

## What you need

- Windows 10 or 11 with Windows PowerShell 5.1, which is already installed.
- **IIS Express**, which comes with Visual Studio.
- **Caddy for Windows**, from the [official releases](https://github.com/caddyserver/caddy/releases). Download the `windows_amd64.zip` file, compare the checksum with the published one and extract `caddy.exe`.

If one of them is missing, a small Node.js program takes its place. The concept is the same, but then you are not testing the real component.

## Start

```powershell
$config = .\lab\Start-AbLab.ps1 -Caddy C:\tools\caddy.exe
.\scripts\Get-AbStatus.ps1 -ConfigPath $config
```

```text
Active      : A
Release     : initial
RollbackTo  : not available
Selector    : OK
SlotA       : OK
SlotB       : OK
```

If PowerShell refuses to run the scripts, allow them in this window only: `Set-ExecutionPolicy -Scope Process Bypass`.

> The slots only answer to whoever knows the seal, so opening the lab address in the browser returns 404. That is on purpose: on the server, only the entry gets in.

## Exercise 1: publish

```powershell
.\lab\New-LabPackage.ps1 -Version 2 -Output $env:TEMP\lab-2.zip
.\scripts\Publish-AbRelease.ps1 -ConfigPath $config -Package $env:TEMP\lab-2.zip -Release 2
```

Read the messages. Slot B is prepared, checked, warmed up and only then receives the traffic. In the lab the watch lasts 30 seconds instead of 10 minutes.

## Exercise 2: roll back

```powershell
.\scripts\Undo-AbRelease.ps1 -ConfigPath $config
.\scripts\Undo-AbRelease.ps1 -ConfigPath $config
```

The first command goes back to the initial version. The second returns to version 2. Nothing is copied: both are running.

## Exercise 3: publish a version that does not start

```powershell
.\lab\New-LabPackage.ps1 -Version 3 -Output $env:TEMP\lab-3.zip -Broken
.\scripts\Publish-AbRelease.ps1 -ConfigPath $config -Package $env:TEMP\lab-3.zip -Release 3
.\scripts\Get-AbStatus.ps1 -ConfigPath $config
```

The publication is refused and version 2 stays live. Notice `RollbackTo: not available`: the slot that kept the previous version now has the broken one.

## Exercise 4: publish a version that fails later

```powershell
.\lab\New-LabPackage.ps1 -Version 4 -Output $env:TEMP\lab-4.zip -BreaksAfter 8
.\scripts\Publish-AbRelease.ps1 -ConfigPath $config -Package $env:TEMP\lab-4.zip -Release 4
```

It passes the initial checks and starts failing during the watch. After two failures in a row the traffic goes back by itself.

## Finish

```powershell
.\lab\Stop-AbLab.ps1
```

It stops only the processes that the lab started and deletes the folder.

[Next: prepare your application](03-prepare-your-application.md)
