# Recording and live walkthrough

`walkthrough.mp4` is a silent recording of the real app with burned-in captions. It was made by `npm run record` from a fresh database. `captions.vtt` holds the same captions with the same timing. The script stops if an amount on screen is wrong.

The video is not in Git because of its size. Re-record it whenever the interface changes.

## Live version, about ninety seconds

| Time | Show | Say |
|---|---|---|
| 0 to 12 s | Collections | This distributor has ₹1,42,000 open. Friday alone accounts for ₹63,800. Which buyer needs a conversation before then? |
| 12 to 28 s | Friday, Ashwood, then Cove | Ashwood paid three of its last five invoices late. Cove has no history. We show the difference instead of treating missing information as reassurance. |
| 28 to 42 s | Compare ordering, then On hold | Payment history moves Ashwood from third to second. Contact rules are separate. A promise or a dispute stops the message. |
| 42 to 56 s | Review reminder, approve, Advance 30 min, Inbox | I approved the wording and the times. The worker delivered this one inside the sandbox. A second is still planned. |
| 56 to 72 s | Buyer page, Start test payment, Simulate success | The buyer can pay or raise a problem. Nothing leaves this demo. Only a confirmed test event changes the ledger. |
| 72 to 83 s | Collections | Friday is now ₹21,000 and the book ₹99,200. The later reminder is cancelled. The same event cannot count twice. |
| 83 to 90 s | Model evidence | We can measure ranking on synthetic history. The next test is whether it saves time and shortens delays for a real business. |

## Three-minute version

1. **0:00** Collections. The problem is deciding whom to contact before an invoice goes late.
2. **0:18** Open DP-1042. Give two reasons and switch to due-date order. Say "synthetic history, decision support, not a credit score".
3. **0:47** Review and approve the reminder, advance the clock, open the inbox. Say that no real person was contacted.
4. **1:15** Buyer page at phone width. Start the payment, point at the waiting state, then confirm.
5. **1:48** Back to Collections. Amount, receipt, cancelled reminder, then Replay the same event.
6. **2:14** Model evidence. Say plainly that it beats due date, is about level with payment history alone, and loses when habits reverse. Open Cove to show no estimate.
7. **2:43** Describe the pilot and finish on the receipt.

If time runs short, cut talk and keep the receipt.

## Before recording again

1. `npm.cmd run build`, then `npm.cmd run record`.
2. Watch it once at phone size. Every caption should match what is on screen.
3. Check that no browser profile, file path or personal detail is visible.

## If something fails live

- **Worker stopped.** The sidebar says so. Restart `npm.cmd run demo`. Saved reminders are picked up from the database.
- **Page will not load.** Open `walkthrough.mp4` and say that it is a recording.
- **Wrong state.** Settings, Reset sample business, gives a fresh copy in about a second.
