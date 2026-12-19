# DuePilot

DuePilot helps a small supplier decide which open invoices need attention first. It orders them by each buyer's payment history, sends the reminders an operator approves, and cancels the rest once a payment is confirmed.

This is a sandbox. The business and every buyer are fictional, messages go to an internal inbox, and payments are simulated. There is no live mode.

![The collections page](submission/images/01-queue-baseline-1440.png)

## Run it

You need Node 26.14 or later in the 26 series. No account, key or cloud service is needed.

```powershell
npm.cmd ci
npm.cmd run demo
```

On macOS or Linux, use `npm` instead of `npm.cmd`.

The first start builds the app, which takes under a minute. Then open <http://127.0.0.1:3000> and choose **Open sample business**. One command runs the web app and the separate reminder worker. Ctrl+C stops both. Saved records stay in `.data/duepilot.sqlite`. Delete nothing to start again: use **Settings, Reset sample business**.

Use another port with `$env:PORT = '3100'`.

## Two-minute tour

1. Choose **Fri 18 Dec**. Ashwood has a payment history. Cove has none, and the app says so.
2. Open Ashwood, read the reasons, then **View five invoices**.
3. **Review reminder**, then approve both times.
4. **Advance 30 min** in the sidebar. The worker delivers one message.
5. Open **Inbox**, then **Review test invoice**. Start and confirm a test payment as the buyer.
6. Return to **Collections**. The balance is ₹42,800 lower, at ₹99,200, and the later reminder is cancelled.

`submission/rehearsal.md` lists every expected figure, including a part payment and a dispute.

## Commands

| Command | What it does |
|---|---|
| `npm.cmd run demo` | Build if needed, then start the app and the worker |
| `npm.cmd run dev` | The same with live reload |
| `npm.cmd run prepare:demo` | Create the database and the fictional records. Safe to repeat |
| `npm.cmd run verify` | Every check, side by side. Writes `submission/test-results.md` |
| `npm.cmd run verify:fresh` | Install and run a clean copy in a temporary folder |
| `npm.cmd run load` | Time the app with 400 buyers and about 8,000 invoices |
| `npm.cmd run record` | Film the walkthrough from a fresh database |
| `npm.cmd run release:pack` | Fill measured figures, make the PDFs and check every claim |
| `npm.cmd run model` | Train and evaluate again from the fixed seed |

`verify` needs Chromium for the browser checks: `npx.cmd playwright install chromium`.

Training, its tests, the PDFs and the recording also need Python 3.13:

```powershell
py -3.13 -m venv .venv
.venv\Scripts\python.exe -m pip install -r model-requirements.txt
```

The app itself does not need Python. The trained weights are in `artifacts/`.

## What was measured

On synthetic test data, five daily picks by the model were later paid late 75.8% of the time. Due-date order reached 61.4%, and a simple late-payment rate 74.2%. The gain over the simple rate is not statistically clear, and the model loses to due date when buyers' habits reverse. See `submission/model-card.md`.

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

## Limits

- Not hosted, and not connected to any bank, UPI, email or messaging service.
- Phone layouts were checked in browser emulation, not on a physical phone.
- Accessibility was checked with axe and by keyboard. Nobody has tested it with a screen reader.
- The Tamil message is an unreviewed draft and cannot be scheduled.
- SQLite suits one machine. `docs/deployment.md` says what hosting would need.
