# 1. How it works

[Contents](../README.md#step-by-step-guide) · [Next: local lab](02-local-lab.md) · [Português](pt-BR/01-como-funciona.md)

## The problem

When you copy a new build over a running ASP.NET site, IIS restarts the application. During the restart:

- requests wait for the application to load, which can take from a few seconds to more than a minute;
- people using the system may see errors, because files of two versions are mixed during the copy;
- if the new version has a defect, everybody finds out at the same time, and going back means copying everything again.

## The idea

Keep two copies, **A** and **B**. Only one is live. To publish:

1. update the copy that nobody is using;
2. start it and check that it really works;
3. send the new requests to it;
4. keep the old copy running, ready to receive the traffic back.

This is known as *blue/green deployment*. Here the copies are called **slots**.

## The parts

| Part | What it is | Why it exists |
| :--- | :--- | :--- |
| **Entry** | The IIS site that already has your domain and certificate, with an empty folder and one `Web.config` | The certificate and the bindings never change. It also blocks sensitive files and hides internal headers |
| **Selector** | Caddy, listening only on `127.0.0.1` | Chooses the slot on every request. It switches without restarting anything |
| **Slots A and B** | Two IIS sites with their own folder and pool, on local ports | One can be stopped, updated and started without affecting the other |
| **Job runner** | A separate pool that processes background jobs (optional) | If both slots processed the queue, every job would run twice |
| **Control folder** | State, history, log, lock and a secret called *seal* | Records what is live and prevents two publications at the same time |

## The path of a request

```mermaid
sequenceDiagram
    participant V as Visitor
    participant E as Entry (IIS)
    participant S as Selector (Caddy)
    participant A as Slot A
    participant B as Slot B
    V->>E: GET https://www.example.com/orders
    E->>S: http://127.0.0.1:18080/orders<br/>+ seal + client address
    Note over S: Does state/active-B exist? No
    S->>A: same request
    Note over A: Checks the seal and restores<br/>host, HTTPS and client address
    A-->>V: response
    Note over S: A publication creates state/active-B
    V->>E: next request
    E->>S: same path
    S->>B: now slot B answers
```

**The switch is a file.** If `state\active-B` exists, B answers. If not, A does. Caddy looks for the file on every request, so there is no configuration reload and no restart. Requests already in progress finish on the slot where they started.

**The application does not notice the proxy.** Slots receive plain HTTP from the machine itself. Rewrite rules give back the original host, protocol and client address, so redirects, secure cookies and logs keep working. The rules only trust requests that carry the seal, which the entry adds.

## Why not something simpler?

| Alternative | Why we did not stop there |
| :--- | :--- |
| Move the HTTPS binding from one site to another | It is not instantaneous. During the change IIS may answer 404 or present the wrong certificate |
| Change the physical path of the site | It restarts the application at the moment of the switch, which is what we want to avoid |
| Switch directly with ARR server farms | It works, but the selection lives in the global IIS configuration. With the file, whoever publishes does not need IIS administration rights |
| `app_offline.htm` | Good for telling people that the site is down. The goal here is not to be down |

## A publication, step by step

```mermaid
flowchart TD
    P[Package .zip] --> C{Valid package,<br/>enough memory and disk?}
    C -->|no| R1[Refused.<br/>Nothing changed]
    C -->|yes| O[Prepare the inactive slot<br/>and check every file]
    O --> W{Healthy after<br/>starting?}
    W -->|no| R2[Refused.<br/>Users never left the old version]
    W -->|yes| T[Switch]
    T --> V{New slot<br/>confirmed?}
    V -->|no| B1[Traffic goes back<br/>by itself]
    V -->|yes| M{10 minutes of<br/>watching}
    M -->|two failures in a row| B1
    M -->|fine| F([Published])
```

One consequence deserves attention: **the previous version stays in the slot that will receive the next publication.** As soon as a new one starts being prepared, the old one is gone. If that publication is refused, users are fine, but there is no version to roll back to until the next successful one.

[Next: local lab](02-local-lab.md)
