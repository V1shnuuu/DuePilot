# Deployment recipe

**Not done.** Nothing has been hosted, because nobody authorised it. This is what hosting the sandbox would take.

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
