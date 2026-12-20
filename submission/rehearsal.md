# Rehearsal sheet

Start from `npm.cmd run demo` and Open sample business. The sample clock reads Monday 14 December 2026, 10:00 IST.

## Opening figures

| Figure | Amount |
|---|---|
| Open, eight invoices | ₹1,42,000 |
| Due in the seven days | ₹1,09,250 |
| Due on Friday | ₹63,800 |
| On hold, four invoices | ₹51,900 |
| Overdue, one invoice | ₹8,750 |

## Check the CSV samples

Use a separate private window and choose **Start with an empty workspace**. In Imports, load `public/samples/clean.csv` and import three invoices. The open balance should be ₹15,001.35.

Choose **Import another file** and load `public/samples/mixed.csv`. EX-001 is unchanged. EX-002 conflicts by one paisa. EX-004 has an impossible date and EX-005 uses an unsupported currency. Leave those rows out and import only EX-006 for ₹2,000. The total becomes ₹17,001.35. A replay adds nothing. Return to the original sample window for the payment walkthrough.

## Full payment

The fictional ledger exports show the [opening book](ledger/opening.csv), [full payment](ledger/full-payment.csv) and [part payment](ledger/part-payment.csv). Each file has 24 invoices. Sum the outstanding column, then filter by the seven due dates, Friday alone or DP-1042. The pack command checks all four totals independently.

| After | Open | Seven days | Friday | Ashwood |
|---|---|---|---|---|
| Opening | ₹1,42,000 | ₹1,09,250 | ₹63,800 | ₹42,800 |
| Payment started | ₹1,42,000 | ₹1,09,250 | ₹63,800 | ₹42,800 |
| Payment confirmed | ₹99,200 | ₹66,450 | ₹21,000 | ₹0 |
| Same event again | ₹99,200 | ₹66,450 | ₹21,000 | ₹0 |

1. Find Ashwood, Reed, Cove and Delta in the list. If the order differs from the script, search DP-1042.
2. Choose Friday. Two invoices. Compare Ashwood's five past invoices with Cove's empty history.
3. Review both times, Monday 14 December at 10:30 and Monday 21 December at 10:30, moved from Saturday. Choose **Approve 2 reminders** once, then **Done**.
4. Advance 30 min. The inbox holds one message. The second reminder is still planned.
5. Open the bill from the message. Start, wait, confirm.
6. Return to Collections and check the table above before moving the clock again.
7. Move past 21 December 10:30. Ashwood still has one delivery and one cancellation. The seven-day figures now cover different days, so do not compare them with this sheet.

## Part payment

Reset first. Deliver the reminder, choose Part of it and enter ₹18,000.

Expect ₹24,800 left on Ashwood, ₹1,24,000 open, ₹91,250 in the seven days and ₹45,800 on Friday. The old link no longer works. A new reminder needs a new review.

## Dispute

Reset first. Schedule the reminder, open Record something else on the invoice and record a quantity problem. Advance 30 min. Nothing is delivered. The balance stays at ₹1,42,000 and the history says why.

## If the demo is interrupted

Check the worker indicator before advancing the clock. If the process stops, restart `npm.cmd run demo` from the same folder and reopen the existing browser window. The inbox and payments persist. If a confirmation reply is lost, use **Check receipt** and check the balance before attempting any further action. For a fresh run choose **Reset sample business** in Settings. Use the local captioned recording as a fallback and identify it as a recording.

## Questions to expect

**Why machine learning?** Against due date it clearly finds more late invoices on synthetic data. Against a simple late-payment rate the gain is not clear. We keep the model because it passed the decision rule we set. The app works without it.

**Is this automated nagging?** Open Palm Gears or the quantity dispute. The product spends most of its effort on not sending.

**What about a new customer?** Open Cove. No estimate, and a manual action.

**Can a payment count twice?** Use Replay the same event. The event and the money movement have separate identities, and both must be new.

**Why is payment simulated?** It proves what happens to the ledger without taking credentials or money. A real provider needs its own agreement and integration tests.

**Why use this beside accounting software?** It reads an export and keeps your references. It is a follow-up routine, not a statutory ledger.

**What is the biggest unknown?** Whether an owner trusts the order enough to change a routine, without more unwanted messages.
