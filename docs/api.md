# API

Written from the route table in `server/api.ts` by `npm run release:pack`. Every path starts with `/api/v1/`.

Success returns `{"data": …}`. A problem returns `{"error": {"code", "message", "reference", "fields", "retry"}}` with a matching status: 401 for an ended session, 403 for a missing right, 404 for a record that is not in this workspace, 409 when the record changed, 410 for a closed link, 422 for input to correct, 429 for too many requests, 503 when the model report is missing. Reads leave the ledger unchanged. Checkout sends the non-authorizing view identifier in X-Invoice-View so an older tab cannot switch invoices when its cookie changes. Amounts are whole paise.

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `demo/sessions` | anyone | Open a new isolated sample workspace. |
| POST | `demo/advance` | owner | Move the sample clock forward by minutes, or to an instant. |
| POST | `demo/process` | staff | Ask for the same guarded worker pass now. |
| POST | `demo/reset` | owner | Close this workspace and open a fresh one. |
| POST | `demo/role` | staff | Sample only. View the workspace as the owner or the operator. |
| GET | `health` | anyone | App and worker status. |
| GET | `ready` | anyone | Ready for visitors: the database answers and the worker has reported in the last 6 seconds. 503 otherwise. |
| GET | `revision` | staff | A small change marker for open pages. |
| GET | `collections` | staff | Portfolio totals and seven dates. Filter the first 400 results per list by q, day and sort before pagination. |
| GET | `invoices` | staff | Search invoices. Filters: q, status, cursor. |
| GET | `invoices/:id` | staff | One invoice with evidence, reminders and recent history. |
| GET | `invoices/:id/assumptions` | staff | Compare with the buyer median in memory. Nothing is saved. |
| POST | `invoices/:id/reminder-preview` | staff | Exact message and times for review. |
| POST | `invoices/:id/schedules` | staff | Approve a preview. Creates durable reminders. |
| POST | `invoices/:id/cancel` | staff | Cancel upcoming reminders. |
| POST | `invoices/:id/holds` | staff | Pause follow-up, or record a promise or a dispute. |
| POST | `invoices/:id/revoke-links` | owner | Close every active payment link for an invoice. |
| POST | `holds/:id/resolve` | owner | Resolve a hold once, with a decision. |
| POST | `exceptions/:id/resolve` | owner | Apply a verified held capture once, or refer it for outside review. |
| GET | `customers` | staff | Buyers with balances and holds. |
| GET | `customers/:id` | staff | One buyer, open balances and past outcomes. |
| POST | `customers/:id/contact` | staff | Stop reminders, or approve a sample contact. Approval is for the owner. |
| POST | `policy` | owner | Save reminder hours or pause every reminder. |
| GET | `sequence` | staff | Automatic follow-up settings and today's list. |
| POST | `sequence/preview` | owner | What automatic follow-up would do now. Nothing is kept. |
| POST | `sequence` | owner | Turn automatic follow-up on or off, or change it. |
| POST | `templates/check` | staff | Check draft wording for unknown variables. Nothing is saved or sent. |
| POST | `imports/preview` | staff | Multipart CSV preview. Nothing is saved to the ledger. |
| POST | `imports/:id/commit` | staff | Save a preview in one step. Safe to retry with the same key. |
| GET | `imports/:id/issues.csv` | staff | Rows that need attention, safe to open in a spreadsheet. |
| GET | `exports/ledger.csv` | staff | This workspace only. Contacts are left out. |
| GET | `inbox` | staff | Messages the worker wrote inside the sandbox. |
| POST | `inbox/:id/open` | staff | Exchange a delivered action for a short buyer session. |
| GET | `activity` | staff | Business events, newest first. Filters: ref, kind, cursor. |
| POST | `receipts/:id/replay` | staff | Deliver the same payment event again to show it is counted once. |
| GET | `model/report` | staff | The frozen synthetic evaluation. |
| GET | `buyer/invoice` | buyer | One bill for one buyer session. |
| POST | `buyer/intents` | buyer | Start or resume one test payment. |
| POST | `buyer/concerns` | buyer | Report a payment, a promise or a problem, or stop reminders. |
| POST | `simulator/intents/:id/outcomes` | buyer | Ask the test provider for an outcome. The server builds and signs the event. |
