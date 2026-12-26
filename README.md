# DuePilot

DuePilot helps a small supplier decide which open invoices need attention first. It uses payment history to rank eligible invoices, schedules reminders with operator approval and stops the remaining reminders when a bill is paid.

This is a sandbox. The business and every buyer are fictional, messages go to an internal inbox, and payments are simulated. There is no live mode.

**Try it:** https://duepilot.fly.dev. Choose **Open sample business**. No sign-up, and each visitor gets a separate workspace. The [3-minute demo video](https://youtu.be/mxuY0GHUWfI) shows the whole journey.

![The collections page](submission/images/01-queue-baseline-1440.png)

Open **Invoices → [Receivables report](docs/receivables.md)** to review aging, buyer exposure, promises and payments, model collections, download records or print a customer statement.

## Run it

You need Node 26.14 or later in the 26 series. No account, key or cloud service is needed.

```powershell
npm.cmd ci
npm.cmd run demo
```

On macOS or Linux, use `npm` instead of `npm.cmd`.

The first start builds the app. Then open <http://127.0.0.1:3000> and choose **Open sample business**. One command runs the web app and the separate reminder worker. Ctrl+C stops both. Saved records stay in `.data/duepilot.sqlite`. To start again, choose **Reset sample business** in **Settings**.

Use another port with `$env:PORT = '3100'`.

## Two-minute tour

1. Choose **Fri 18 Dec**. Ashwood has a payment history. Cove has none, and the app says so.
2. Open Ashwood, read the reasons, then **View five invoices**.
3. Choose **Review reminder**, check both times, select **Approve 2 reminders** once and choose **Done**.
4. **Advance 30 min** in the sidebar. The worker delivers one message.
5. Open **Inbox**, then **Review test invoice**. Start and confirm a test payment as the buyer.
6. Return to **Collections**. The balance is ₹42,800 lower, at ₹99,200, and the later reminder is cancelled.

`submission/rehearsal.md` lists every expected figure, including a part payment and a dispute.

## Automatic follow-up

Off by default. In **Settings**, choose when to remind and the amount above which you are asked first, then **Review and turn on** to see the list before anything changes. It runs once on each working day of the sample clock and uses the same checks, wording and delivery as a manual approval. A buyer you have never approved a reminder for waits for you, and so does anything that changed since you approved it. A large jump of the clock plans once, at the new time. One day schedules at most 200 reminders.

## Commands

| Command | What it does |
|---|---|
| `npm.cmd run demo` | Build if needed, then start the app and the worker |
| `npm.cmd run dev` | The same with live reload |
| `npm.cmd run prepare:demo` | Create the database and the fictional records. Safe to repeat |
| `npm.cmd run verify` | Run the core checks, including Chromium. Writes `submission/test-results.md` |
| `npm.cmd run verify:fresh` | Install and run a clean copy in a temporary folder |
| `npm.cmd run load` | Time the app with 400 buyers and about 8,000 invoices |
| `npm.cmd run record` | Film the walkthrough from a fresh database |
| `npm.cmd run release:pack` | Fill measured figures, make the PDFs and check every claim |
| `npm.cmd run model` | Train and evaluate again from the fixed seed |

Install Chromium with `npx.cmd playwright install chromium`. To refresh the evidence, run `verify`, `verify:fresh`, `load`, `record` and `release:pack` in that order. The final step updates the test report with the packaging results.

Use Python 3.13 for training, the model tests, PDF checks and the recording.

```powershell
py -3.13 -m venv .venv
.venv\Scripts\python.exe -m pip install -r model-requirements.txt
```

The app itself does not need Python. The trained weights are in `artifacts/`.

## What was measured

<!-- measured-ranking -->
On 113 synthetic test days with more than five candidates, the model selected five invoices per day. Of those picks, 75.8% went late. Due-date order reached 61.4%, and a simple late-payment rate 74.2%. The gain over the simple rate is inconclusive. Due-date order wins when buyer habits reverse. See [model evidence](submission/model-card.md).
<!-- /measured-ranking -->

None of this shows that a real business would be paid sooner.

## Where things are

| Path | Contents |
|---|---|
| `app/`, `components/` | Pages and interface. The style guide is at `/specimens` |
| `domain/` | Money, dates, reminder rules and the estimate. No input or output |
| `server/` | Ledger, commands, payments, imports and API |
| `worker/` | The reminder worker |
| `model/`, `artifacts/` | Training, and its frozen results |
| `tests/` | Checks, and the cases they cover |
| `docs/` | Architecture, API and deployment |
| `submission/` | Concept, slides, scripts and evidence |

## Back up and restore

All records are in the `.data` folder. A newer version upgrades the database when it starts, and an older version cannot open it afterwards, so copy the folder before updating. Stop the app, then copy that folder. To restore, stop the app, put the copy back in its place and start again.

## Limits

- Hosted on one Fly.io machine in Singapore. Not connected to any bank, UPI, email or messaging service.
- Phone layouts were checked in browser emulation, not on a physical phone.
- Accessibility was checked with axe and by keyboard. Nobody has tested it with a screen reader.
- The Tamil message is an unreviewed draft and cannot be scheduled.
- SQLite suits one machine, so the host runs exactly one. `docs/deployment.md` explains the setup, and `docs/deployment-rescue.md` explains why the earlier Vercel address failed.
