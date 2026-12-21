# 5. Publish and roll back

[Previous: installation](04-installation.md) · [Next: background jobs and database](06-jobs-and-database.md) · [Português](pt-BR/05-publicar-e-reverter.md)

## Create the package

The package is a ZIP with the content of the site at its root: `bin`, `Views`, `Content`, `Global.asax`, `Web.config` and so on. Use the output of the *publish* step of your build, not the project folder.

```powershell
msbuild MyApp.csproj /p:Configuration=Release /p:DeployOnBuild=true /p:PublishProfile=Folder
Compress-Archive -Path .\publish\* -DestinationPath .\myapp-1.5.0.zip
(Get-FileHash .\myapp-1.5.0.zip).Hash
```

Always build from a commit that is already in the shared repository, and use a release name that leads back to it, such as `1.5.0+3f2a9c1`. When something goes wrong, the first question is "which code is live?".

## Publish

```powershell
.\scripts\Publish-AbRelease.ps1 -ConfigPath C:\AbDeploy\ab.config.json `
    -Package C:\builds\myapp-1.5.0.zip -Release 1.5.0 -Sha256 <hash>
```

| Exit code | Meaning | Where the users are |
| :--- | :--- | :--- |
| 0 | Published and watched | New version |
| 1 | Refused, or failed right after the switch | Previous version |
| 2 | Published, but the watch found failures and undid it | Previous version |

Keep the window open until the watch ends. It runs inside this process: if you close it, the version stays live, but nobody is watching. For the same reason, start it from a scheduled task or from the agent of your build server on the machine itself, not from a remote session that may drop.

## What is replaced and what is kept

| Item | What happens |
| :--- | :--- |
| Files in the package | Copied, and every one is checked by hash |
| Files that are no longer in the package | **Removed from the slot** |
| Items in `preserve` | Kept as they are on the server |
| `Web.config` | Kept. Only the binding redirects are updated, because they depend on the DLLs |
| New keys in `appSettings` | Not created. The names are shown as a warning, never the values |

> **Before the first publication, compare the server with your project.** Old sites usually have files that someone placed directly on the server: an image used in e-mails, a spreadsheet template, a style sheet. They are not in the repository, so the publication would remove them. We found some of these with ours already prepared. Add them to the project or to `preserve`.

When the new version requires a new key, add it to the `Web.config` of the **inactive** slot before publishing, and to the other slot after the switch. Changing the `Web.config` of the live slot restarts the application for everyone.

## Roll back

```powershell
.\scripts\Undo-AbRelease.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

It takes seconds, because the previous version is still running. Run it again to return to the new one.

What the rollback **does not** undo:

- data written by the new version;
- e-mails sent and jobs already processed;
- database changes. See [the rule of two versions](06-jobs-and-database.md#database-changes);
- the version of the job runner. Update it again if needed.

It is not available if the last publication was refused, because the preparation had already replaced the previous version.

## See the state

```powershell
.\scripts\Get-AbStatus.ps1 -ConfigPath C:\AbDeploy\ab.config.json
```

`control\deploy.log` has every step, and `control\history.jsonl` has one line per operation, with date, user and result.

## What can go out during working hours

| Change | How | Does it interrupt people? |
| :--- | :--- | :--- |
| Code, pages, scripts, images, libraries | Publish | No |
| Database change compatible with the live version | Script first, then publish | No, if the script does not lock tables in use |
| New configuration key | Inactive slot, publish, other slot | No |
| Background jobs | [Update the job runner](06-jobs-and-database.md#updating-the-job-runner) | Not the site. Jobs stop for about a minute |
| Incompatible database change | Maintenance window | Yes, and the rollback stops being safe |
| `machineKey`, selector, entry, ARR | Maintenance window | Yes. A new `machineKey` signs everyone out |
| Windows or .NET update, server restart | Maintenance window | Yes. Both slots are on the same machine |

Avoid publishing at the busiest minute of the day or while a large batch of jobs is running: the warm-up competes for processor and memory.

[Next: background jobs and database](06-jobs-and-database.md)
