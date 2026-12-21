# 8. Troubleshooting

[Previous: security](07-security.md) · [Next: checklists](09-checklists.md) · [Português](pt-BR/08-solucao-de-problemas.md)

Start with the state and the log. Most answers are there.

```powershell
.\scripts\Get-AbStatus.ps1 -ConfigPath C:\AbDeploy\ab.config.json
Get-Content C:\AbDeploy\control\deploy.log -Tail 30
```

## Messages of the scripts

| Message | What it means | What to do |
| :--- | :--- | :--- |
| `Slot B did not become healthy` | The new version did not start or its health page failed | Users were not affected. See the event log and the error log of the application in the slot. Frequent causes: missing key in `Web.config`, permission of the pool, database not updated |
| `Traffic is back on A` | It failed after the switch and went back | Same investigation. Compare the slot opened directly with the path through the selector |
| `CRITICAL … the return … was not confirmed` | The new version failed and the old one did not answer either | Check the server itself: memory, processor, database, selector service |
| `There is no previous version ready` | The last publication replaced it | Publish the package of the previous version again |
| `The state file says A, but the selector is routing to B` | Someone changed the `active-B` file by hand | Confirm which one is really live and correct `control\state.json` |
| `Another publication is in progress` | There is a publication or a watch running | Wait. If the process died, Windows has already released the lock |
| `Access to the path … is denied` | The account cannot change a file in the slot | Check files at the root, such as `Global.asax`, and not only the folders |

## Every request answers 500.50 or 500.19

**500.50** in a slot or in the entry usually means that a server variable is not on the *allowed* list of URL Rewrite. The installation adds them. In IIS Manager, see **URL Rewrite > View Server Variables** of the site.

**500.19** is an invalid or unreadable `Web.config`: a missing module (URL Rewrite) or a pool without read access. Restoring the same text of a file with different permissions is enough to cause it.

## The slot answers 404 when opened directly

That is expected. Without the seal, access is denied. Use `Get-AbStatus.ps1`.

## The site answers 502.3 or 504

The entry could not get an answer. If it is immediate, the selector or the slot is stopped. If it takes long, the request exceeded the ARR limit, which is 2 minutes by default. `Enable-AbEntry.ps1` sets 10. Consider turning very long requests into background jobs.

## After sign-in, the browser goes to the wrong address

ARR has an option, on by default, called *Reverse rewrite host in response headers*. It replaces the host in the `Location` header with the public one. When the application redirects to an **external** sign-in, the address becomes that of your own site, and the page does not exist. `Enable-AbEntry.ps1 -ConfigureArr` turns it off. The same option can change the domain of cookies.

The health page keeps answering 200 all this time. That is why the final check includes a real sign-in.

## The application sees HTTP, or the address 127.0.0.1

The rule `AbRestoreOriginalRequest` did not run. Check that it comes before the rules of the application and that the variables are allowed. If it only happens on `/`, it is the default document: see [addresses and redirects](03-prepare-your-application.md#addresses-and-redirects).

## Everyone was signed out on the switch

The `machineKey` is not the same in both slots, is automatic, or `validation` and `decryption` are different.

## The first access is slow after hours without use

- Check that the pool has `startMode=AlwaysRunning`, idle time-out 0 and preload enabled, and that the *Application Initialization* feature is installed.
- By default, IIS recycles each pool every 29 hours. As 29 is not a multiple of 24, the time changes every day and one day falls in the middle of the working hours. The installation turns it off in the slots and sets a fixed time for the entry.
- If your application has a rule that denies local access, it may also be refusing the warm-up of IIS.

## Files disappeared after publishing

They were on the server, but not in the package. Get them back from the other slot, which still has the previous version, **before publishing again**. Then add them to the project or to `preserve`.

## Jobs run twice or do not run

Twice: more than one pool is consuming the queue. None: the variable with the name of the pool is missing or different. See [background jobs](06-jobs-and-database.md#background-jobs).

## PowerShell surprises that cost us time

| What | Effect |
| :--- | :--- |
| `[IO.File]::Exists` answers `False` when access is denied | You think that the file does not exist. List the folder with `-ErrorAction Stop` to tell them apart |
| `Get-ChildItem -Filter *.pub` also returns `.publish` | Because of short 8.3 names. Compare `Extension` |
| `"$url?x=1"` | PowerShell reads a variable called `url?x`. Write `"$($url)?x=1"` |
| `[IO.File]::Replace($a, $b, $null)` | In 5.1, `$null` becomes `''` and it fails. Use `[NullString]::Value` |
| Values that went through `Where-Object` | They may be rejected by the IIS API with *type mismatch*. Convert: `[string]$name` |

[Next: checklists](09-checklists.md)
