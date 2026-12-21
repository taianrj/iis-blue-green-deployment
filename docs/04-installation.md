# 4. Installation

[Previous: prepare your application](03-prepare-your-application.md) · [Next: publish and roll back](05-publish-and-roll-back.md) · [Português](pt-BR/04-instalacao.md)

There are three steps. **The first two do not touch the public site.** You can practice for days before the third one, which needs a maintenance window.

```mermaid
flowchart LR
    S1[1. Slots<br/>no impact] --> S2[2. Selector<br/>no impact] --> T[Practice publishing<br/>and rolling back] --> S3[3. Entry<br/>maintenance window]
    S3 -.->|-Undo| T
```

## Before you start

- Do it first on a staging server with the same Windows version.
- Have a backup of the server and a second way in, in case the site does not come back.
- Install the IIS modules: [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite) and [Application Request Routing 3](https://www.iis.net/downloads/microsoft/application-request-routing). **The installation of a module can restart IIS and affects every site on the server.**
- Enable the warm-up feature: `Install-WindowsFeature Web-AppInit`.
- Measure how much memory the application uses today. You need at least the same amount free.

## Configure

1. Copy the repository to the server, for example to `C:\Tools\iis-blue-green-deployment`.
2. Create `C:\AbDeploy` and copy [`config/ab.config.sample.json`](../config/ab.config.sample.json) there as `ab.config.json`.
3. Fill it in:

| Field | Meaning |
| :--- | :--- |
| `root` | Folder of the whole structure |
| `appName` | Short name. It becomes the prefix of the pools, sites and service |
| `hostName` | Public domain, without `https://` |
| `siteName` | Exact name of the current site in IIS Manager |
| `selectorPort`, `slotPorts` | Three free local ports |
| `runtimeVersion` | `v4.0` for ASP.NET Framework, empty for ASP.NET Core |
| `healthPath`, `healthText` | Health page and a word that must be in the answer |
| `warmupPaths` | Pages to open before the switch, without sign-in |
| `publicUrl` | Address checked from the outside, through DNS, certificate and CDN |
| `preserve` | Items of the slot that belong to the server and are never replaced |
| `minFreeMemoryMB`, `minFreeDiskGB` | Below this, the publication is refused |
| `watchMinutes` | How long to watch after the switch |
| `entryRecycleTime` | Time when the entry recycles, in the server's time zone |
| `jobs` | Folder and health address of the job runner. Remove it if you do not have one |

4. Copy `caddy.exe` to `C:\AbDeploy\selector`, after checking the published checksum.
5. Run the check. It changes nothing:

```powershell
.\scripts\Test-AbPrerequisites.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

## Step 1: slots

```powershell
.\scripts\Install-AbSlots.ps1 -ConfigPath C:\AbDeploy\ab.config.json -SourcePath C:\inetpub\MyApp -WhatIf
.\scripts\Install-AbSlots.ps1 -ConfigPath C:\AbDeploy\ab.config.json -SourcePath C:\inetpub\MyApp
```

It copies the current application to both slots, adds the rules to each `Web.config` and creates the pools `MyApp-A` and `MyApp-B`.

Each pool is a new Windows identity. **Give both the access that the current pool has** outside the site: uploads, logs, certificates, and the database if you use integrated security. This is the most forgotten part.

## Step 2: selector

```powershell
.\scripts\Install-AbSelector.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

Now practice. Publish the current version, publish again, roll back, and publish something broken on purpose. Users are still on the original site and will not notice.

Watch the memory with both slots warm, at the busiest time of the day.

## Step 3: entry

In a maintenance window, with the last version already in the active slot:

```powershell
.\scripts\Enable-AbEntry.ps1 -ConfigPath C:\AbDeploy\ab.config.json -ConfigureArr
```

`-ConfigureArr` changes two settings that are valid for **every site of the server**: it enables the proxy and turns off *Reverse rewrite host in response headers*. If another site already uses ARR, find out whether it depends on them before continuing. The previous values are shown on the screen.

Then check, before closing the window:

- sign-in, sign-out and the return from an external provider;
- upload and download of a large file;
- an address with accents or encoded characters;
- the visitor's address in the application log;
- a page that takes long to answer.

**To go back**, run the same script with `-Undo`. The site gets its original folder and pool again. Remember that this folder still has the version from the day of the installation.

## Permissions of whoever publishes

Publishing does not require IIS administration rights. The account needs to change files in the slots, `state`, `control` and `staging`. Create an account only for that and see [security](07-security.md).

[Next: publish and roll back](05-publish-and-roll-back.md)
