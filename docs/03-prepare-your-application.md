# 3. Prepare your application

[Previous: local lab](02-local-lab.md) · [Next: installation](04-installation.md) · [Português](pt-BR/03-prepare-sua-aplicacao.md)

The infrastructure is the easy part. What decides whether users notice the switch is how the application handles **two copies at the same time**. Go through this list before installing anything.

## Sign-in must survive the switch

ASP.NET signs the authentication cookie with the `machineKey`. If each slot generates its own, everyone is signed out on every publication.

Generate one key and use it in both slots and in the job runner:

```powershell
.\scripts\New-MachineKey.ps1
```

Put the result inside `<system.web>` in the `Web.config` of the server. It is a secret: whoever has it can forge a sign-in. Do not commit it. The first time you replace an automatic key, users need to sign in once more, so do it outside working hours.

ASP.NET Core uses Data Protection instead: save the keys in a shared folder and set the same `SetApplicationName` in both copies.

## Nothing important only in memory

| If the application keeps in memory | After the switch | What to do |
| :--- | :--- | :--- |
| Session (`InProc`) | The session is empty on the other slot | Use SQL Server or Redis, or store less in the session |
| Steps of a wizard, import or upload in parts | The next step does not find the previous one | Save the progress in the database or in a shared folder |
| Cache | It is empty, or shows old data | Accept the empty cache. Expire it by time or by a shared version number |
| Online users, real-time notifications | Whoever is on A does not receive what was sent on B | Use a shared channel (database, Redis backplane) |

## Files that users send

They must not live inside the slot, because a publication makes the slot equal to the package. Move them to a folder outside, and give both pools access to it.

If you cannot move them now, list the folder in `preserve`. It will not be deleted, but **each slot will have its own copy**: a file sent while A is live does not exist in B.

## A page that proves the application works

The publication only continues if the health page answers 200. A page that always answers 200 approves a broken version. A good one:

- opens the database connection;
- loads what the first visitor would need;
- answers something else if any of it fails, without showing the error text;
- does not send messages, write business data or start jobs.

There is an example in [`samples/aspnet-framework/WarmupController.cs`](../samples/aspnet-framework/WarmupController.cs). Add in `warmupPaths` the most used pages that open without sign-in: compiling the views is usually the slowest part.

## Background jobs

If the application runs Hangfire, Quartz or timers, both slots would run them. Read [background jobs](06-jobs-and-database.md#background-jobs) and separate them **before** the installation.

## The database

Both versions use the same database, during the switch and for as long as you want to be able to roll back. Read [database changes](06-jobs-and-database.md#database-changes).

## Addresses and redirects

- Use relative addresses, or build them from the request. The rules restore the public host and HTTPS.
- In Web Forms with a default document (`Default.aspx`), IIS runs `/` as an internal child request and the restored values are lost. Add a rewrite from `/` to the page, as in [`lab/app/Web.config`](../lab/app/Web.config). We only found this out by testing.
- If you use an external sign-in, check that the redirect really goes to the provider. See [ARR changes the redirects](08-troubleshooting.md#after-sign-in-the-browser-goes-to-the-wrong-address).

## Behind a CDN

The entry sees the address of the CDN, not of the visitor. If the application limits attempts by IP, read the header of the CDN (`CF-Connecting-IP`, `X-Forwarded-For`) **only** when the connection comes from the published addresses of that CDN. Trusting the header from anyone lets an attacker choose their own address.

## ASP.NET Core

It works with the ASP.NET Core Module: set `runtimeVersion` to `""`. Two differences: `app_offline.htm` stops the process, as expected, but use `UseForwardedHeaders` or keep the server variables of the slot rules after testing which one your application respects. This combination is not covered by the tests of this repository.

[Next: installation](04-installation.md)
