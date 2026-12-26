# Deployment recipe

**Hosted** at https://duepilot.fly.dev/ since 26 Dec 2026 (one Fly.io machine in Singapore). Why the Vercel address fails, and what was tested, is in [deployment-rescue.md](deployment-rescue.md).

Serverless hosts such as Vercel cannot run this app. They have no worker process and no lasting disk.

## What the host must offer

- Node 26.14 or later in the 26 series.
- One instance that stays running, with two processes: the app and the worker.
- A disk that survives restarts, for the SQLite file. Serverless hosts with a temporary disk will lose records.
- HTTPS in front of the app.

## Steps

1. `npm ci`
2. `npm run build`
3. Set `DUEPILOT_DB` to a path on the lasting disk, outside `public/`.
4. Set `HOST=0.0.0.0` and `PORT` as the host requires.
5. Leave `PAYMENTS=simulator` and `DELIVERY=inbox`. Any other value stops the start on purpose.
6. Set `DUEPILOT_PROXY_HOPS` to the number of proxies in front of the app, usually `1`. Without it the app ignores `x-forwarded-for`, and every visitor shares one limit of 60 new workspaces a minute.
7. `npm run demo`. It starts both processes and restarts the worker if it stops.

## With the container (recommended)

The `Dockerfile` runs the app and the worker together. It keeps the database at `/data/duepilot.sqlite`, so mount a lasting disk at `/data`. Run exactly one copy.

Try it locally:

```
docker build -t duepilot .
docker volume create duepilot-data
docker run -p 3000:3000 -v duepilot-data:/data duepilot
```

`GET /api/v1/ready` returns 200 once the worker has reported in, and 503 before that. Point the host's health check at it.

### Fly.io

`fly.toml` describes one always-on machine with a 1 GB volume. App names are global, so change `app` if `duepilot` is taken.

1. Install flyctl on Windows. In PowerShell, run `iwr https://fly.io/install.ps1 -useb | iex`.
2. Sign up, then add a card in the Fly dashboard. The Free plan's $5 of monthly usage only applies once a card is on file.
3. Run:

```
fly auth login
fly apps create <name>
fly volumes create duepilot_data --size 1 --region sin -a <name>
fly deploy --ha=false -a <name>
```

`--ha=false` stops Fly from creating a spare machine. A spare would get its own empty disk and split the data.

`fly.toml` sets `DUEPILOT_PROXY_HOPS=2`. On Fly, the rightmost `x-forwarded-for` entry is the app's own address, and the visitor comes just before it.

Then work through the checklist below against `https://<name>.fly.dev`.

## Before sharing an address

- [ ] Confirm that the proxy sends `x-forwarded-proto: https`. The app marks its cookies `Secure` only then.
- [ ] Confirm that `DUEPILOT_PROXY_HOPS` matches the host. The limit on new workspaces counts the address that many places from the right of `x-forwarded-for`.
- [ ] Confirm that the proxy forwards the original `Host`. Changes from another origin are refused by comparing the two.
- [ ] `/api/v1/health` reports the worker as running.
- [ ] Two private windows open two separate workspaces.
- [ ] Finish a payment, restart the host, and check that ₹99,200 is still there.
- [ ] Decide how long sample workspaces are kept, and delete old ones.

## Before real use

This build must not hold real customers' data. That needs accounts and role management, consent records, encrypted backups, a retention policy, an authorised messaging channel, a licensed payment provider with its own signed events and tests, monitoring, and an independent security review.
