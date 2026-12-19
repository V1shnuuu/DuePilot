# DuePilot

## Know whom to follow up with before an invoice goes late

**Fintech & Digital Payments · Smart collections for small businesses**

![The weekly list](images/01-queue-baseline-1440.png)

A small distributor can have money tied up in dozens of invoices and time to check only a few. A spreadsheet sorted by due date treats every buyer alike. It does not know that one always pays, that another made a promise last week, or that a third paid this morning.

### A morning at Harborline

Harborline is a fictional Chennai supplier with ₹1,42,000 open. Two invoices worth ₹63,800 fall due on Friday. Ashwood paid three of its last five invoices late. Cove is buying for the first time. DuePilot shows the five records behind Ashwood’s place in the list. For Cove it says there is not enough history, and leaves the decision to a person.

### From a spreadsheet to a receipt

The operator imports invoices and sees every mistake before saving. DuePilot orders the week by payment history and gives its reasons. The operator approves the exact reminder. A separate worker checks balance, permission and disputes again before it delivers. The buyer opens one bill, then pays, promises a date or reports a problem. A confirmed payment lowers the balance once and cancels the next reminder.

### What we have measured

On synthetic test data, five daily picks by the model were later paid late 75.8% of the time, against 61.4% for due-date order. A simple late-payment rate reached 74.2%, so most of the gain comes from using history at all. When buyers’ habits reverse, the model does worse than due date. Every list still works without it.

### What we do not know yet

Whether this saves time, or shortens payment delays, for a real business. Interviews and a two-cycle pilot with businesses that agree to take part would measure staff time, payment delays, complaints and mistaken reminders.

**Status.** A working local sandbox with fictional records, an internal inbox and simulated payments. No real message is sent and no money moves.
