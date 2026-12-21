# 7. Security

[Previous: background jobs and database](06-jobs-and-database.md) · [Next: troubleshooting](08-troubleshooting.md) · [Português](pt-BR/07-seguranca.md)

Whoever publishes a file chooses the code that runs on your server. Treat publishing as administrative access.

## What the structure already does

- The slots and the selector listen only on `127.0.0.1`. Nobody reaches them from the network.
- The slots only accept requests with the **seal**, a random value that the entry adds. Another program on the same machine cannot pretend to be a visitor from another address.
- The entry always overwrites the seal and the client address, so a visitor cannot send them.
- The entry folder has only one file. There is no application, DLL or connection string to download.
- Common sensitive files at the root (`.config`, `.json`, `.bak`, `.zip`, `.pfx`) answer 404 before reaching the application.
- The package cannot write outside the slot, and every file is checked after the copy.
- The selector runs with an account of its own, without password or administrative rights.

## What depends on you

**Protect the root folder.** `Install-AbSlots.ps1` removes the inherited permissions and leaves only administrators, the system and each pool in its own slot. Do not share this folder on the network.

**Keep secrets out of the package.** Passwords and keys belong to the `Web.config` of the server or, better, to a folder outside the slots. If a password has ever been in the repository, change it: deleting the file does not delete the history.

**Look for old files.** Before the first copy, check whether the site has forgotten credentials, backups of `Web.config` or exports. Copying the site to two slots copies the problem twice.

**Separate who publishes from who administers.** The daily account only needs to change the slots, `state`, `control` and `staging`.

**Test with the real permissions.** Our tests ran with a personal administrator account and passed. The first publication on the server, with the restricted account, was refused, because the account could not change `Global.asax`. Nobody was affected, but it could have been noticed earlier.

## Publishing remotely

These scripts run on the server. When several people publish, do not give everyone remote access. Three ways, from the simplest to the most controlled:

| Way | How it works | Attention |
| :--- | :--- | :--- |
| Build agent on the server | GitHub Actions, Azure DevOps or TeamCity runs the script | Whoever changes the pipeline can publish. Require approval. Never use a self-hosted agent in a public repository |
| [JEA](https://learn.microsoft.com/powershell/scripting/security/remoting/jea/overview) | A remote session that only accepts the commands you allow | Do not accept a free path as a parameter |
| Signed queue | People drop a signed package in a folder, and a scheduled task with a limited account checks and publishes | More work, but it records who approved, and nobody needs to sign in to the server |

In the signed queue, the server keeps only the **public** keys. Include in what is signed the operation, the date and the version that was live, and refuse old or repeated requests. Without this, someone could reuse a valid package to bring back an old version.

## After installing, check from the outside

```powershell
curl.exe -I https://www.example.com/Web.config
curl.exe -I https://www.example.com/bin/MyApp.dll
curl.exe -I https://www.example.com/
```

The first two must answer 404. In the third, `X-Ab-Slot` and `X-Powered-By` must not have a value. They may appear empty, because URL Rewrite clears the content but not always the name.

To also hide the MVC version, add `MvcHandler.DisableMvcResponseHeader = true;` to `Application_Start`.

[Next: troubleshooting](08-troubleshooting.md)
