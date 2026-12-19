# Portal fields, ready to copy

Nothing here has been submitted. The team leader pastes and confirms each field. Character counts are in `output/pack.json` after `npm run release:pack`. Compare them with the limits shown in the live form.

## Track and problem

- Track: **Fintech & Digital Payments**
- Problem: smart collections for small businesses. Predict which customers are likely to pay late, automate follow-ups, and offer easy digital payment options.
- Choose the matching track and statement in the portal and check them against the live wording.

## Title

DuePilot

## Title with one line

DuePilot: know whom to follow up with before an invoice goes late

## Short description

DuePilot helps small suppliers decide which open invoices need attention first. It orders them by each buyer's payment history, schedules the reminders an operator approves, and cancels the rest once a payment is confirmed. The demo uses fictional records, an internal inbox and simulated payments.

## Round 1: the idea

Small distributors often chase invoices in due-date order. They spend time on buyers who always pay and miss the ones who usually do not, while late payments tie up working capital. The person we have in mind is an owner or accounts operator with a spreadsheet, some payment history and little time.

DuePilot imports those invoices, estimates which are more likely to be paid late from earlier payment behaviour, and shows the records behind the estimate. The operator reads the exact reminder before approving it. The buyer opens one bill, then pays, promises a date or reports a problem. A confirmed payment updates the balance and stops further reminders. Buyers with too little history are marked as such, and no score decides who is contacted.

We test the ordering on held-out synthetic data against sorting by due date and against a simple late-payment rate. Synthetic results are not customer outcomes. A two-cycle pilot with businesses that agree to take part would measure staff time, payment delays, complaints and mistaken reminders.

## What did you build?

A working local sandbox for one fictional supplier, with eight open invoices worth ₹1,42,000.

- CSV import that checks every row, names each mistake and cannot add a file twice.
- A review list ordered by a model trained on synthetic payment histories, with reasons, the source invoices and a comparison with due-date order.
- Reminder review with the exact message and times, moved to office hours.
- A separate worker that checks balance, permission, disputes and timing again before each delivery to an internal inbox.
- A buyer page for one bill, with simulated UPI and checkout, part payment, and ways to promise, dispute or opt out.
- A ledger where a confirmed test event counts once, even if it repeats, and cancels upcoming reminders.
- A model evidence page with the cases where the model does worse.

On synthetic test data, five daily picks by the model were later paid late 75.8% of the time, against 61.4% for due-date order and 74.2% for payment history alone. The gain over payment history alone is not statistically clear. No real business, message or payment was involved.

## Built with

Next.js, React, TypeScript, SQLite, scikit-learn (training only) and Playwright.

## Links

| Field | Value | State |
|---|---|---|
| Prototype URL | | Pending. The app runs locally and has not been hosted. |
| Demo video URL | | Pending. A silent captioned recording exists locally and has not been uploaded. |
| Repository URL | | Pending. Nothing has been pushed. |

## Files to attach

| Field | File |
|---|---|
| Idea document | `submission/idea.pdf` |
| Presentation | `submission/slides.pdf` |
| One combined attachment | `submission/idea-and-presentation.pdf` |
| College ID cards | Supplied privately by the team. See `leader-checklist.md`. |
