# Deployment rescue

Date: 26 December 2026. Branch: `fix/hosting`.

## What was wrong

The submitted address, https://dueops.vercel.app/, is served by Vercel.

Checked on 26 Dec 2026:

| Request | Result |
|---|---|
| `GET /` | 200. The landing page loads. |
| `GET /api/v1/health` | 500 `{"error":{"code":"failed",…}}` |
| `POST /api/v1/demo/sessions` (Open sample business) | 500 |

So a visitor sees the landing page, but every button that needs the database fails.

## Root cause

This was reproduced locally. It is not confirmed from Vercel logs, because those were not available.

`server/db.ts` creates the database at `.data/duepilot.sqlite` beside the app. On Vercel, the app folder is read-only and is thrown away between requests. Creating the folder fails, so every database call fails.

To reproduce it, run the same build read-only, without the launcher:

```
docker run --read-only --tmpfs /tmp -e DUEPILOT_DB= duepilot:test \
  node node_modules/next/dist/bin/next start
```

This gives the same results as the live site: home 200, health 500, open sample 500.

Even if the folder could be written, Vercel still does not fit this app:

1. **No worker.** Reminders, the clock and follow-ups come from `worker/main.ts`, a separate process that must stay running. Vercel only runs code while a request is being answered.
2. **No lasting disk.** Even a writable `/tmp` would lose every workspace when the instance changes.
3. **Node version not confirmed.** This project needs Node 26.14 or later in the 26 series (`package.json` engines) for `node:sqlite`. I did not check which Node version Vercel uses.

## Options considered

| Option | Verdict |
|---|---|
| Point the database at `/tmp` on Vercel | Rejected. It would clear the 500, but records would vanish and reminders would never send. That would fake a working site. |
| Swap SQLite for an in-memory database | Rejected for the same reason. The rescue rules also forbid it. |
| Move to a hosted database (Postgres) | Rejected for now. It means rewriting the data layer four days before the deadline. |
| **One container with the app, the worker and a lasting disk** | **Chosen.** No product code changes. This is how the app was designed to run (`npm run demo`). |

## The fix

| File | Change |
|---|---|
| `Dockerfile` | Node 26.14.0, pinned by digest. Builds the app, then runs `scripts/run.mjs demo` (app plus worker, restarting the worker if it stops). The database lives on `/data`. Sandbox settings are fixed in the image. No database file, secret or workspace is inside the image. |
| `scripts/container-start.sh` | Hosts mount their disk owned by root. The script gives `/data` to the `node` user, then runs everything as `node`. |
| `.dockerignore` | Keeps `.git`, `.data`, `*.sqlite*`, `.env*`, logs, videos and the submission files out of the image. |
| `fly.toml` | One always-on machine (`shared-cpu-1x`, 512 MB) with a volume at `/data` and a check on `/api/v1/ready`. `DUEPILOT_PROXY_HOPS=2`, because Fly's docs say the rightmost `x-forwarded-for` entry is the app's own IP. |
| `.env.example` | The settings a host needs. All are sandbox values. |
| `server/api.ts` | New `GET /api/v1/ready`: 200 only when the database answers and the worker has reported in the last 6 seconds, otherwise 503. `health` is unchanged and still returns 200 with the worker's state. |
| `tests/api.test.ts` | Regression test: ready is 503 with no worker report or a stale one, and 200 with a fresh one. |
| `scripts/accept.cjs` | Acceptance scenarios A, B, C and E against any address, plus an optional Docker restart. |
| `playwright.config.ts` | `DUEPILOT_EXTERNAL=1` runs the browser suite against an app that is already running, such as the container. |

The live-settings guard is unchanged. `PAYMENTS=simulator`, `DELIVERY=inbox` and `LIVE_MODE=false` are set in the image and in `fly.toml`.

## Evidence

Where it ran: **container** means the final image under Docker 29.10.1 on this PC. **host** means the repository run directly with Node.

| Where | Check | Result |
|---|---|---|
| container | Ready after start | About 2 s. `ready` 200, worker running. Docker reports the container healthy. |
| container | Disk owned by root at start | Fixed at start. `/data` becomes `node:node`, mode 700. Every process runs as `node`. |
| container | Memory when idle | 94.86 MiB with no limit. 116 MiB and 0.09% CPU when capped at 512 MB and 1 CPU. |
| container | Browser suite against the final image, capped at 512 MB and 1 CPU (`DUEPILOT_EXTERNAL=1 npx playwright test`) | 79 passed |
| container | Acceptance D, imports | Covered by the browser suite's import tests (clean, mixed and fixed files). `accept.cjs` does not repeat them. |
| container | Acceptance A, full payment | ₹1,42,000 → ₹99,200, week ₹66,450, Friday ₹21,000, Ashwood ₹0. A replayed event is counted once. |
| container | Acceptance B, ₹18,000 part payment | ₹1,24,000, week ₹91,250, Friday ₹45,800, Ashwood ₹24,800. The old link is closed (410). The new reminder needs review. |
| container | Acceptance C, quantity dispute | No delivery. Balance stays ₹1,42,000. |
| container | Acceptance E, isolation | A second visitor gets their own workspace. Another browser cannot use a buyer link. No session gives 401. `/.env`, `/.data/duepilot.sqlite` and the SQL files give 404. |
| container | Acceptance E, restart | Ready again in 1 s. Same database file (same inode). Payment, delivery and cancellation all kept. |
| container | Acceptance script, capped at 512 MB and 1 CPU | 34 passed, 0 failed (`node scripts/accept.cjs <url> <container>`). This includes no `NaN` or `undefined` on Collections after a restart. |
| container | Acceptance script at a quarter of a CPU, polling `ready` every second | 28 passed, 0 failed (restart not included). `ready` answered 200 on all 17 polls. |
| host | Cookies behind HTTPS | `Secure; HttpOnly; SameSite=Strict` |
| host | Change from another origin | 403 |
| host | `npm run verify` on this branch, after the ready test was added | All steps PASS. 415 tests, 110 acceptance checks (9 not run, as listed in `submission/test-results.md`), 259 variations, 10 benchmarks. |
| host | `tests/api.test.ts` with the ready test | 41 passed, 0 failed |

## Hosted on Fly.io

Deployed 26 Dec 2026 to **https://duepilot.fly.dev/**.

- One machine (`shared-cpu-1x`, 512 MB) in Singapore (`sin`). Mumbai is not offered on this account.
- One 1 GB volume at `/data`, shared IPv4. Deployed with `--ha=false`.

| Check on https://duepilot.fly.dev | Result |
|---|---|
| `/`, `/api/v1/health`, `/api/v1/ready` | 200. Worker running. |
| Open sample business | 200 |
| Fly health check on `/api/v1/ready` | passing |
| Machines and volumes | 1 machine, 1 volume attached, `/data` owned by `node` |
| `node scripts/accept.cjs https://duepilot.fly.dev` (A, B, C, E without restart) | 28 passed, 0 failed |
| Cookies | `Secure; HttpOnly; SameSite=Strict` |
| Change from another origin | 403 |
| HTTP | 301 to HTTPS |
| Restart (`fly machine restart`) | Ready again in about 1 s. Same session works, its sandbox clock is kept, and the database file is the same (same inode). |

## Not yet done

- **Hosting cost.** Billed to the owner's Fly.io account. Fly's Free plan covers $5 of usage a month, and only once a card is on file. One 512 MB machine (listed at $3.69 a month) plus a 1 GB volume ($0.15 a month) comes to about $3.84 a month, inside that $5. Prices are from Fly's pricing page as read on 26 Dec 2026.
- **Proxy hop count.** `DUEPILOT_PROXY_HOPS=2` follows Fly's request-header docs. It is not yet checked on a live app: two different networks should get separate limits.
- **No load test.** None was run against any public address.
- **Release steps not rerun.** `verify:fresh`, `load`, `record` and `release:pack` were not rerun on this branch.

## Risk

- **One machine, one disk.** Running two machines would split the data. `fly.toml` keeps one machine always running. Never scale it up.
- **Data loss.** A lost volume loses the sample workspaces. They are fictional and can be recreated, so this is accepted.
- **Disk filling up.** Old sample workspaces are not deleted automatically yet. A 1 GB disk holds far more than judging will create.

## Rollback

The Vercel project and https://dueops.vercel.app/ are not touched. Nothing here changes the submission.

- **If the container fails:** destroy the Fly app (`fly apps destroy <name>`). The submitted link stays exactly as it is now.
- **If the container works:** the owner decides whether to put the new address in the submission. Keep the Vercel project until then.
