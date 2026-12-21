# Contributing

Issues and pull requests are welcome in English or Portuguese.

- **Reporting a problem:** describe what you did, what you expected and what happened. Include the versions of Windows, IIS and Caddy and the last lines of `control\deploy.log`.
- **Before posting anything:** remove host names, addresses, keys, the content of `control\seal.txt` and connection strings.
- **Changing a script:** run `.\tests\Run-Tests.ps1 -Caddy <path to caddy.exe>` and add a case that fails without your change. The scripts must keep working on Windows PowerShell 5.1.
- **Changing the guide:** update both languages, `docs/` and `docs/pt-BR/`. If you only write one of them, say so in the pull request.

Found a security problem? Do not open a public issue. Use **Security > Report a vulnerability** in this repository.
