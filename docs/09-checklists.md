# 9. Checklists

[Previous: troubleshooting](08-troubleshooting.md) · [Contents](../README.md#step-by-step-guide) · [Português](pt-BR/09-listas-de-verificacao.md)

## Is the application ready?

- [ ] The `machineKey` is fixed and equal in all copies.
- [ ] Session, wizards and uploads in parts survive a change of slot.
- [ ] Uploaded files live outside the slots.
- [ ] The health page opens the database and fails when something is missing.
- [ ] Only one pool processes background jobs.
- [ ] Automatic migrations are off.
- [ ] Every file on the server exists in the project or is in `preserve`.
- [ ] No forgotten credentials or backups in the site folder.

## Is the server ready?

- [ ] There is free memory for a second copy at the busiest time.
- [ ] `Test-AbPrerequisites.ps1` finished without failures.
- [ ] Both new pools have access to folders, certificates and database.
- [ ] It was tested on a staging server.
- [ ] There is a backup and a second way in.

## Maintenance window of the entry

- [ ] Publishing, breaking and rolling back were practiced with the public site untouched.
- [ ] The active slot has the version that is live today.
- [ ] Other sites that use ARR were checked.
- [ ] After enabling: sign-in, sign-out, external sign-in, upload, download, long page.
- [ ] The visitor's address appears correctly in the log.
- [ ] Sensitive files answer 404 from the outside.
- [ ] The command to undo is written down.

## Every publication

- [ ] The code is in the shared repository, and the package came from that commit.
- [ ] The database is compatible with the live version and with the new one.
- [ ] New configuration keys are already in the inactive slot.
- [ ] There is no large batch of jobs in the next minutes.
- [ ] After the switch, someone checked the feature that changed.
- [ ] The watch finished.
- [ ] The job runner was updated, if there is one.

## Every month

- [ ] Practice a rollback. A rollback never tested is only a hope.
- [ ] Review who can publish.
- [ ] Check disk, log and history.
- [ ] Update Caddy after reading the release notes.
