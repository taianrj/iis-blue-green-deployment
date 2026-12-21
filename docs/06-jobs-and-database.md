# 6. Background jobs and database

[Previous: publish and roll back](05-publish-and-roll-back.md) · [Next: security](07-security.md) · [Português](pt-BR/06-tarefas-e-banco.md)

## Background jobs

Both slots are always running, even the one that nobody sees. If both process the queue, scheduled jobs run twice, or run with the code of the old version.

**Leave a single consumer, in its own pool:**

1. Create a third site, such as `MyApp-Jobs`, on another local port, with its own folder and pool.
2. Tell the application which pool may process jobs. In [`JobRunner.cs`](../samples/aspnet-framework/JobRunner.cs), an environment variable of the pool has the name of the only one allowed. **If the variable is missing, nobody processes.** The opposite would make a forgotten setting start a second consumer.
3. The slots keep creating jobs and showing the dashboard. They just do not execute them.

Confirm on the dashboard that there is **one** server registered.

### Updating the job runner

The site and the jobs are updated separately. Between one and the other, a job created by the new version may be executed by the old one, so keep the parameters compatible.

Configure `jobs` in `ab.config.json` and, after the publication is stable:

```powershell
.\scripts\Update-AbJobRunner.ps1 -ConfigPath C:\AbDeploy\ab.config.json `
    -ConnectionString 'Server=.;Database=MyApp;Integrated Security=true'
```

The script refuses to continue if a job is running, makes a backup, copies the live version and restores the previous one if the runner does not start.

What we learned the hard way:

- **Look at the schedule, not only at the queue.** An empty queue at 10:59:50 does not help if there is a job every hour. Our runner takes about a minute to start, so we only begin when the next job is more than 150 seconds away.
- **Check whether the window really exists.** We first asked for 210 free seconds. With jobs every five minutes, that almost never happened, and the update was postponed forever.
- **Wait for the watch to end.** If the site goes back by itself, the jobs must not be left on the refused version.
- **Know what happens to a missed job.** Some schedulers run it later, others skip it.

## Database changes

During the switch, and for as long as you want to be able to roll back, **two versions of the code use the same database**. Every change must be accepted by both.

The technique is called *expand and contract*:

```mermaid
flowchart LR
    X[1. Expand<br/>add without breaking] --> P[2. Publish<br/>the code that uses it] --> F[3. Fill in<br/>in small batches] --> C[4. Contract<br/>in a later publication]
```

| Step | Example | When |
| :--- | :--- | :--- |
| [Expand](../samples/sql/01-expand.sql) | New column that accepts `NULL`, new table, new index | Before publishing |
| Publish | Code that reads and writes the new column and tolerates it empty | |
| [Fill in](../samples/sql/02-backfill.sql) | Copy the old data in batches | After it is stable |
| [Contract](../samples/sql/03-contract.sql) | Remove the old column | When A, B **and the job runner** no longer use it |

Without a maintenance window, never:

- remove or rename a column or table in use;
- add a `NOT NULL` column without a default value;
- change a type in a way that the previous version cannot read;
- change what a value means without changing its name.

**Entity Framework:** disable automatic migrations. With two copies starting, both would try to change the database, and the old one could refuse to start with a model it does not know. Run the scripts by hand or in a separate step of the build.

[Next: security](07-security.md)
