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
6. `npm run demo`. It starts both processes and restarts the worker if it stops.

## Before sharing an address

- [ ] Add `Secure` to the cookies, in `server/api.ts`. They omit it so that the local HTTP demo works.
- [ ] Confirm that the proxy sets `x-forwarded-for` itself and discards values sent by visitors. The limit on new workspaces depends on it.
- [ ] Confirm that the proxy forwards the original `Host`. Changes from another origin are refused by comparing the two.
- [ ] `/api/v1/health` reports the worker as running.
- [ ] Two private windows open two separate workspaces.
- [ ] Finish a payment, restart the host, and check that ₹99,200 is still there.
- [ ] Decide how long sample workspaces are kept, and delete old ones.

## Before real use

This build must not hold real customers' data. That needs accounts and role management, consent records, encrypted backups, a retention policy, an authorised messaging channel, a licensed payment provider with its own signed events and tests, monitoring, and an independent security review.
