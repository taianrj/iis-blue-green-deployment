<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.svg">
    <img alt="IIS Blue-Green Deployment on a Single Windows Server" src="assets/banner-light.svg" width="100%">
  </picture>

  <p>
    <a href="https://taianrj.github.io/iis-blue-green-deployment/"><img src="https://img.shields.io/badge/Interactive_Guide-GitHub_Pages-0969da?style=for-the-badge&logo=githubpages&logoColor=white" alt="Interactive Guide on GitHub Pages"></a>
    <a href="https://github.com/taianrj/iis-blue-green-deployment/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/taianrj/iis-blue-green-deployment/tests.yml?branch=main&style=for-the-badge&label=Tests" alt="Tests"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1a7f37?style=for-the-badge" alt="MIT License"></a>
    <img src="https://img.shields.io/badge/IIS-Windows_Server-59636e?style=for-the-badge" alt="IIS on Windows Server">
  </p>

  <p>
    <strong>English</strong> · <a href="README.pt-BR.md">Português (Brasil)</a> · <a href="https://taianrj.github.io/iis-blue-green-deployment/">Interactive Site &amp; Simulator</a>
  </p>
</div>

# Blue/Green Deployment on a Single IIS Server

Deploy new versions of an ASP.NET application on IIS in the middle of the workday without kicking users off, verify the real build before anyone sees it, and roll back in seconds if anything goes wrong. All on the **same Windows Server**, with **no second machine, no paid load balancer, and no containers**.

## How the architecture works in 30 seconds

Instead of overwriting files over a live IIS site (which restarts the application pool, freezes active requests, and mixes old and new files during the copy), you run **two isolated copies** of the application side by side on the same server: **Slot A** and **Slot B**.

- Your existing public IIS site becomes a thin, fixed **Entry** that keeps your domain, bindings, and TLS certificate untouched.
- A lightweight local proxy (**Caddy**, listening only on `127.0.0.1`) checks a single marker file on every request to decide whether traffic goes to Slot A or Slot B.
- While one slot serves live traffic, the other is updated, hash-verified, and warmed up. Once it proves healthy, flipping a single file moves new requests to it instantly while in-flight requests finish safely on the previous slot.

```mermaid
flowchart LR
    U([Visitors]) -->|HTTPS| E[Fixed Entry<br/>IIS site + TLS certificate]
    E -->|local HTTP| S{Selector<br/>Caddy on 127.0.0.1}
    S -->|live traffic| A[Slot A<br/>version 1.4]
    S -.->|updated & warmed up| B[Slot B<br/>version 1.5]
    A & B --> D[(Database &<br/>shared files)]
    J[Job runner<br/>dedicated pool] --> D
```

> **Origin:** This project grew out of operating a real corporate ASP.NET system in production. Every script here was rewritten from scratch to be clean and generic, and the guide documents the real-world pitfalls (IIS, URL Rewrite, ARR, background jobs, database compatibility, and PowerShell 5.1 quirks) we wish we had known on day one.

---

## Try it in two minutes (zero changes to your machine)

Requires [Node.js 22+](https://nodejs.org). Nothing is installed or modified on your computer:

```powershell
git clone https://github.com/taianrj/iis-blue-green-deployment.git
cd iis-blue-green-deployment
node demo/demo.js
```

Expected output:

```text
Version A is live. Version B is being warmed up.
  A long request started on A and 20 visitors are browsing.
  Traffic moved to B. The long request is still open on A.
  The long request finished on A, where it started.
  Rollback: traffic is on A again.
  B was published with a defect. The check failed and traffic returned to A.
  A new attempt with the same defect was refused before the switch.
OK. 200 requests during the switches, and none of them failed.
```

Ready to try the **real PowerShell scripts**? Jump to the [Local Lab](docs/02-local-lab.md) to run IIS Express and Caddy on your own workstation without administrator rights.

---

## Is this approach right for your team?

| Great fit when | Look for another solution when |
| :--- | :--- |
| You host ASP.NET Framework (or ASP.NET Core) on IIS on a single Windows Server | You need survival against hardware or OS failure (that requires a second server) |
| Overwriting files on deploy makes users wait or lose in-progress work | The server does not have enough free RAM to keep two warm copies running |
| You want zero-downtime deploys without adding cloud or licensing costs | You already run containers, Kubernetes, or PaaS deployment slots |
| You want to warm up and verify the real build in production before switching | Every release requires breaking database changes that the previous version cannot tolerate |

- **What it costs:** RAM and disk space for two copies of the app, plus the discipline of keeping database changes backward-compatible across two versions. IIS, URL Rewrite, ARR, and Caddy add **zero licensing cost** on an existing Windows Server.
- **What it does not promise:** 100% uptime. Deploys stop interrupting users, but a server crash, a Windows reboot, or a destructive database migration will still cause downtime.

---

## Step-by-step guide

Read the chapters in order the first time. Each one is short, practical, and built around a single decision or task:

1. [How it works](docs/01-how-it-works.md): every moving part, the full path of a request, and why simpler shortcuts fall short.
2. [Local lab](docs/02-local-lab.md): publish, roll back, and break versions safely on your own computer.
3. [Prepare your application](docs/03-prepare-your-application.md): authentication keys, sessions, uploads, warm-up, and CDN headers. **Most of the real work happens here.**
4. [Installation](docs/04-installation.md): three isolated steps where only the final one touches the public site.
5. [Publish and roll back](docs/05-publish-and-roll-back.md): the daily workflow, what gets replaced or preserved, and what can safely ship during business hours.
6. [Background jobs and database](docs/06-jobs-and-database.md): running a single job consumer safely and evolving the database with *expand and contract*.
7. [Security](docs/07-security.md): least-privilege publishing, preventing secret leaks, and remote deployment options.
8. [Troubleshooting](docs/08-troubleshooting.md): symptom, root cause, fix, and PowerShell 5.1 gotchas.
9. [Checklists](docs/09-checklists.md): printable lists for readiness, cutover, every release, and monthly maintenance.

---

## What is inside this repository

| Folder | What you will find |
| :--- | :--- |
| [`demo/`](demo/demo.js) | Self-contained demonstration of the whole concept in a single file |
| [`lab/`](lab) | Complete local sandbox using IIS Express and Caddy with a sample web app |
| [`scripts/`](scripts) | Server scripts: prerequisite check, installation, publish, rollback, status, and job runner update |
| [`src/`](src) | Shared PowerShell modules powering the scripts |
| [`config/`](config) | Sample configuration (`ab.config.sample.json`) and IIS / Caddy templates |
| [`samples/`](samples) | Ready-to-adapt code: `WarmupController.cs`, `JobRunner.cs`, and SQL *expand/contract* scripts |
| [`tests/`](tests) | Automated test suite covering the scripts, IIS rules, and live traffic switches |

---

## What was tested, and what was not

The automated test suite publishes, breaks, and rolls back versions using real **IIS Express**, **URL Rewrite**, and **Caddy 2.11.9** while simulated visitors browse continuously during switches, and applies IIS configuration changes to isolated test config files:

```powershell
.\tests\Run-Tests.ps1 -Caddy C:\tools\caddy.exe
```

What the automated suite **does not** test: installing the Windows service, configuring global ARR settings, or modifying a live public IIS site. Always run the installation on a staging server first, review the scripts before executing them, and keep a verified backup.

---

## Contributing and license

Questions, bug reports, improvements, and real-world feedback are welcome in English or Portuguese. See [CONTRIBUTING.md](CONTRIBUTING.md).

Released under the [MIT License](LICENSE). Use at your own risk and test thoroughly before relying on it in production.
