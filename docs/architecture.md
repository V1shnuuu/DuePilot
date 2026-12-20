# Architecture

Two processes share one SQLite file. The web app answers people. The worker delivers reminders. Either can stop without losing saved work.

```mermaid
flowchart LR
 staff[Supplier staff] --> web[Web app and API]
 buyer[Buyer, one bill] --> web
 web --> db[(SQLite ledger)]
 worker[Reminder worker] --> db
 sim[Payment simulator, signs events] --> web
 train[Training, offline] --> files[Frozen weights and report] --> web
```

## Rules the code keeps

- **Money is whole paise.** Amounts are parsed from text, never from decimals.
- **A balance is derived.** It is the invoice total less its allocations. Nothing stores it. A database trigger refuses an allocation larger than the remainder.
- **Dates are IST calendar days.** An invoice is overdue from midnight after its due day.
- **One command, one write transaction.** Access is read again inside it, because a role can change while a form is open.
- **Retry handling.** Import and schedule commands carry a request key. A matching retry returns the first result. A pending payment can resume only with the same link, method and amount. An omitted amount means the full balance. A blank amount or an unrecognised field fails validation.
- **Approval is not permission to send.** A reminder stores the amount and the revisions that were approved. The worker compares them with the ledger at delivery. It then writes the message and the job's result together.
- **Only a verified event settles.** The simulator signs each event. The event ID and the settlement ID are both unique, so neither a repeat nor a second event for the same money counts twice. A mismatch goes to review without changing the balance. A repeat of the same conflicting notification cannot create another exception or reopen a resolved one. The collection list computes the balance at each receipt from allocations in posting order.
- **The estimate only orders.** It is stored when the invoice is issued, uses facts known then, and cannot lift a hold.
- **History is append-only.** Triggers refuse changes to the trail and to allocations.

## Delivery, step by step

1. The worker claims a due job with a lease, in its own transaction.
2. The worker checks balance, invoice revision, permission, holds, pending payment, office hours, buyer cooldown and the pause switch. The two early dates are alternatives. Both approval and delivery enforce a single early reminder per invoice, including older queued work.
3. If all pass, it writes one message and closes the job. Otherwise it records why, and cancels, defers or asks for review.
4. If the process dies, the lease expires and another pass picks the job up. A unique index allows one delivery per job.

## Data

```mermaid
erDiagram
 tenant ||--o{ membership : has
 tenant ||--o{ customer : has
 customer ||--o{ invoice : owes
 invoice ||--o{ allocation : "is paid by"
 invoice ||--o| forecast : "estimated at issue"
 invoice ||--o{ hold : "waits on"
 invoice ||--o{ job : "is reminded by"
 job ||--o| delivery : produces
 invoice ||--o{ access : "is opened by"
 access ||--o{ payer : "is exchanged for"
 access ||--o{ intent : starts
 intent ||--o{ notification : "receives events"
 tenant ||--o{ exception : "reviews"
 tenant ||--o{ audit : records
```

`draft`, `batch` and `commands` hold previews, imports and retry results. `policy` holds office hours. `pulse` is the worker's heartbeat. Every business table starts with the workspace key `t`, so references may repeat across workspaces and never meet. The full definition is in `database/001.sql`.

## Who can do what

| Action | Owner | Operator | Buyer |
|---|---|---|---|
| See the workspace, import, review and approve reminders | Yes | Yes | No |
| Pause follow-up, record a promise or a dispute | Yes | Yes | No |
| Stop reminders for a buyer | Yes | Yes | For themselves |
| Allow reminders again | Yes | No | No |
| Resolve a dispute or a held payment, close payment links | Yes | No | No |
| Change office hours, pause everything, move the clock, reset | Yes | No | No |
| See one bill, pay it, promise, dispute | No | No | Yes |

The sample lets a visitor switch between owner and operator. A real product would tie roles to accounts.

## Sessions and links

Staff and buyer sessions are random values in `HttpOnly`, `SameSite=Strict` cookies. The database stores only their hashes. A buyer page is opened by exchanging a delivered action for a short session, so no secret appears in an address, a log or an export. A change to the balance or a dispute closes the link. Each checkout tab sends its own opaque view identifier alongside the buyer cookie. Opening a different invoice changes that cookie. A tab with the old identifier then gets a closed-link response. A completed payment permits only receipt access for that session.

## Choices and their cost

| Choice | Why | Cost |
|---|---|---|
| SQLite through Node's own driver | Nothing to install, and real transactions | One machine only |
| Two-second change check instead of sockets | Simple, and it survives restarts | A short delay |
| Logistic regression with eight inputs | Each reason can be traced, and it runs in TypeScript | Little gain over a simple rate |
| Inference in TypeScript, training in Python | No Python to run the demo | Parity must be tested, and is |
| Simulated clock | A week can be shown in a minute | A real product needs a real clock |
