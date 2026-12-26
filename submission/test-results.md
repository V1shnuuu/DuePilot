# Test results

Written by `npm run verify` from the logs of one run. Finished 2026-12-26T08:15:13.355Z. Node v26.14.0 on win32. Nothing in this file is typed by hand.

| Check | Result | Seconds |
|---|---|---|
| install | passed | 1 |
| unit | passed | 4.1 |
| model | passed | 10.7 |
| build | passed | 29.7 |
| types | passed | 4.3 |
| lint | passed | 48.8 |
| browser | passed | 41.9 |

| Set | Passed | Failed | Skipped | Not run |
|---|---|---|---|---|
| Test functions | 415 | 0 | 0 | 0 |
| Acceptance cases DP-001 to DP-119 | 118 | 0 | 0 | 1 |
| Worked variations A to D | 259 | 0 | 0 | 0 |
| Benchmarks E1 to E10 | 10 | 0 | 0 | 0 |

A case passes when a named automated check for it passed. That check covers the stated outcome, not every possible reading of the case. Screen reader speech, physical phones and a hosted deployment were not tested.

## Acceptance cases

| Case | Result | Evidence |
|---|---|---|
| DP-001 Blank local database | passed | unit: each visitor gets an isolated workspace; browser: the whole judge journey reconciles at every step |
| DP-002 Rerun seed accidentally | passed | unit: reset opens a fresh copy, closes old links and leaves neighbours alone; unit: preparing twice keeps one template |
| DP-003 Optional live flag | passed | unit: live configuration is refused |
| DP-004 Durable restart | passed | unit: two worker processes and a restart deliver once |
| DP-005 Conflicting dependencies | passed | npm ci dry run against the lockfile, plus the build |
| DP-006 Scoped duplicate identifier | passed | unit: tenants share references but never records |
| DP-007 Invalid customer reference | passed | unit: another workspace and a missing record look the same; unit: tenants share references but never records |
| DP-008 Canonical amount | passed | unit: exact amount parsing; browser: a long reference, a long name and paise stay whole from list to receipt |
| DP-009 Tiny positive amount | passed | unit: exact amount parsing |
| DP-010 Negative invoice | passed | unit: row errors leave the good rows intact; unit: exact amount parsing |
| DP-011 Huge numeric overflow | passed | unit: exact amount parsing |
| DP-012 Scientific notation | passed | unit: row errors leave the good rows intact; unit: exact amount parsing |
| DP-013 Decimal rounding prohibited | passed | unit: row errors leave the good rows intact; unit: exact amount parsing |
| DP-014 Issue date after due date | passed | unit: row errors leave the good rows intact |
| DP-015 Leap-year difference | passed | unit: row errors leave the good rows intact; unit: only real calendar days |
| DP-016 Due day still current | passed | unit: overdue begins at local midnight |
| DP-017 Cross midnight | passed | unit: overdue begins at local midnight |
| DP-018 Cash allocation invariant | passed | unit: opening sheet from stored records |
| DP-019 Clean sample | passed | unit: clean file, mixed file and a retried commit; browser: preview changes, retries and the two canonical CSV files reconcile |
| DP-020 BOM and quoted fields | passed | unit: byte-order mark, quoted commas and CRLF |
| DP-021 Conflicting headers | passed | unit: duplicate headers are refused and a wrong header can be mapped; browser: unknown headers can be matched without duplicates, also in large text |
| DP-022 Malformed quote | passed | unit: malformed quotes name the line |
| DP-023 Unsupported currency | passed | unit: row errors leave the good rows intact |
| DP-024 Oversized file | passed | unit: file and row limits explain the remedy |
| DP-025 Too many rows | passed | unit: file and row limits explain the remedy |
| DP-026 Blank optional contact | passed | unit: an invoice without a contact cannot be scheduled |
| DP-027 Repeat exact row | passed | unit: clean file, mixed file and a retried commit |
| DP-028 Same ref, changed amount | passed | unit: clean file, mixed file and a retried commit |
| DP-029 Preview then stale commit | passed | unit: a ledger change makes an older preview stale; browser: preview changes, retries and the two canonical CSV files reconcile |
| DP-030 Repeat commit after timeout | passed | unit: clean file, mixed file and a retried commit; browser: a lost import reply is checked with the same key and adds one batch |
| DP-031 Partial review choices | passed | unit: row errors leave the good rows intact; browser: rejected rows are named, reachable by keyboard and need a choice; browser: preview changes, retries and the two canonical CSV files reconcile |
| DP-032 Export untrusted cells | passed | unit: ledger export is scoped and safe; unit: exports neutralise spreadsheet formulas |
| DP-033 Demo fresh workspace | passed | unit: each visitor gets an isolated workspace; unit: session creation is rate limited within each minute; unit: settings, jobs and database stay inside the private folder |
| DP-034 Operator policy boundaries | passed | unit: owner rules are checked at the moment of the change; browser: an operator sees who can decide, and cannot move the clock |
| DP-035 Owner approval | passed | unit: a saved policy is durable and invalidates older approvals; browser: rules save once, unknown wording is refused, model details are honest |
| DP-036 Expired session | passed | unit: an expired session reveals nothing and keeps the records; browser: an ended session explains itself and shows no records |
| DP-037 Buyer workspace isolation | passed | unit: a buyer sees one bill, and only a confirmed event settles it; browser: an older checkout tab cannot act on a newly opened bill |
| DP-038 Role downgrade while editing | passed | unit: owner rules are checked at the moment of the change |
| DP-039 Mature label positive | passed | unit: labels follow the IST due boundary |
| DP-040 Mature label negative | passed | unit: labels follow the IST due boundary; unit: overdue begins at local midnight |
| DP-041 Censored outcome | passed | model: a future payment changes the label only; immature outcomes have no label |
| DP-042 Partial by due date | passed | unit: labels follow the IST due boundary |
| DP-043 Future information ignored | passed | unit: a later payment changes the label but never the features; unit: moving an older payment across the cutoff changes only the permitted inputs; model: snapshots match a slow reconstruction |
| DP-044 New customer | passed | unit: two outcomes abstain, three are supported; browser: a first invoice opens by keyboard and invents no risk |
| DP-045 Minimum history edge | passed | unit: two outcomes abstain, three are supported |
| DP-046 Current invoice excluded | passed | unit: a later payment changes the label but never the features; model: snapshots match a slow reconstruction |
| DP-047 Train-only preprocessing | passed | model: later outliers never change training rows |
| DP-048 Chronological holdout | passed | model: windows are ordered and respect maturation |
| DP-049 No protected feature | passed | unit: names and aliases never reach the model |
| DP-050 Artifact parity | passed | unit: TypeScript inference matches the Python export before rounding |
| DP-051 Malformed artifact | passed | unit: a damaged or missing artifact disables ranking without a crash; browser: without a model, due dates order the list and no metric is shown as zero |
| DP-052 Baseline wins on stress seed | passed | model: the report matches the frozen artifact and keeps the losing scenario |
| DP-053 Single-class window | passed | model: benchmark with known answers |
| DP-054 Equal rank ties | passed | unit: equal records keep a stable order |
| DP-055 Reason units | passed | unit: reasons keep their sign and no percentage is exposed |
| DP-056 Probability display requires calibration | passed | unit: reasons keep their sign and no percentage is exposed |
| DP-057 Label and snapshot audit | passed | unit: the issue-time estimate stays fixed when the clock moves |
| DP-058 Metric scope | passed | unit: opening sheet from stored records; unit: paid, void, disputed, open and part-paid bills each count once, in the right place |
| DP-059 Priority vs probability | passed | unit: a held buyer keeps its estimate but leaves the review list |
| DP-060 Filter combined | passed | unit: search, filters and pages stay in scope; browser: search and day combine, and each can be cleared |
| DP-061 No-match screen | passed | browser: search and day combine, and each can be cleared |
| DP-062 Inspection navigation | passed | unit: search, filters and pages stay in scope; browser: on the second page, closing the panel returns focus and scroll |
| DP-063 Mobile essential fields | passed | browser: evidence works at 320 pixels, also rotated; browser: no page needs sideways scrolling at 320; browser: no page needs sideways scrolling at 390 |
| DP-064 Sort comparison | passed | browser: amounts sort as numbers, survive a refresh and change no record |
| DP-065 No invoices | passed | browser: an empty workspace offers an import, not zero charts |
| DP-066 Rapid confirmation refresh | passed | browser: the whole judge journey reconciles at every step |
| DP-067 Reduced motion | passed | browser: a day filter is explained in text with motion off and keeps the scale |
| DP-068 Zoom reflow | passed | browser: no page needs sideways scrolling at 320; browser: no page needs sideways scrolling at 390; browser: no page needs sideways scrolling at 700 |
| DP-069 Color independence | passed | browser: state is written in words beside every colour |
| DP-070 Accessible error navigation | passed | browser: rejected rows are named, reachable by keyboard and need a choice |
| DP-071 Single announcement | passed | browser: the whole judge journey reconciles at every step |
| DP-072 Consistent surfaces | passed | browser: forced colours and print keep the same information |
| DP-073 Helpful slow response | passed | unit: errors carry a code, a reference and no internals; browser: a slow preview promises nothing, and a lost approval is not repeated |
| DP-074 Conflicting revisions | passed | unit: a stale tab cannot schedule after a dispute; browser: a balance or dispute that changes during preview must be reviewed again |
| DP-075 Polite first nudge | passed | unit: the approved pair lands on the canonical instants; browser: the whole reminder review fits at 320 pixels |
| DP-076 Template no unsupported variable | passed | unit: unknown variables are reported and create nothing; browser: rules save once, unknown wording is refused, model details are honest |
| DP-077 Contact suppression | passed | unit: the worker rechecks at delivery |
| DP-078 Dispute before send | passed | unit: the worker rechecks at delivery |
| DP-079 Paid before send | passed | unit: the worker rechecks at delivery |
| DP-080 Partial changes preview | passed | unit: the worker rechecks at delivery; browser: a balance or dispute that changes during preview must be reviewed again |
| DP-081 Quiet hours | passed | unit: a time outside office hours is refused with the reason; browser: another time keeps office hours and explains weekend moves |
| DP-082 Two simultaneous runs | passed | unit: two worker processes and a restart deliver once; browser: a repeated or uncertain run adds no second message |
| DP-083 Worker retry after failure | passed | unit: a temporary fault leaves one message after retry |
| DP-084 Terminal failure | passed | unit: a permanent fault ends in a readable failed state |
| DP-085 Restarts preserve readiness | passed | unit: two worker processes and a restart deliver once |
| DP-086 Expiry mismatch | passed | unit: a link is created at delivery, so it cannot expire before the reminder |
| DP-087 Self-contained sandbox happy path | passed | unit: a buyer sees one bill, and only a confirmed event settles it; unit: full payment sheet, applied once; browser: the whole judge journey reconciles at every step |
| DP-088 False success redirect | passed | unit: a buyer sees one bill, and only a confirmed event settles it; browser: a pending payment has a reference and no paid badge |
| DP-089 Decline | passed | unit: pending and declined events move no money; browser: a declined test payment changes no balance and can be tried again |
| DP-090 Pending event order | passed | unit: pending and declined events move no money |
| DP-091 Repeat confirmation | passed | unit: replay keeps the receipt and the total; browser: a dropped reply after confirmation still settles once |
| DP-092 Second event same settlement | passed | unit: replay keeps the receipt and the total |
| DP-093 Unknown reference | passed | unit: unmatched events go to review without allocation |
| DP-094 Amount disagreement | passed | unit: unmatched events go to review without allocation |
| DP-095 Currency disagreement | passed | unit: unmatched events go to review without allocation |
| DP-096 Expired link | passed | unit: expired and revoked links stay closed; browser: a link that closes while open cannot start a payment; browser: an older checkout tab cannot act on a newly opened bill |
| DP-097 Revoked link | passed | unit: expired and revoked links stay closed; unit: a receipt stays readable after its link closes; browser: a closed link leads back to the invoice, not to a payment |
| DP-098 Partial settlement | passed | unit: 18,000 partial sheet; browser: ₹18,000 through the checkout page leaves exactly ₹24,800 |
| DP-099 Overpayment review | passed | unit: unmatched events go to review without allocation |
| DP-100 After dispute | passed | unit: a capture during a dispute waits for the owner and applies once |
| DP-101 Invalid webhook authenticity | passed | unit: an unsigned event is refused before parsing |
| DP-102 Restart between intent and event | passed | unit: a pending attempt reconciles after a restart |
| DP-103 Complete timeline | passed | unit: the trail is ordered and cannot be edited; browser: activity filters keep the newest choice and can be cleared; browser: a missing record and another tab’s record look the same |
| DP-104 Redaction in diagnostics | passed | unit: nothing sensitive reaches the logs |
| DP-105 Dispute review role | passed | unit: an operator records a dispute, the owner resolves it, and both stay in the history; unit: resolving a dispute is accepted once and never restarts old reminders; browser: a dispute is resolved once, the note is kept, and nothing is sent |
| DP-106 Data export scope | passed | unit: ledger export is scoped and safe; unit: exports neutralise spreadsheet formulas |
| DP-107 Immutable prior record | passed | unit: the trail is ordered and cannot be edited; unit: a renamed buyer never rewrites a delivered message or a receipt |
| DP-108 Compare across same population | passed | model: the report matches the frozen artifact and keeps the losing scenario; browser: inspect both actual mistakes and compare the same daily budgets |
| DP-109 Missing experiment data | passed | unit: a damaged or missing artifact disables ranking without a crash |
| DP-110 Docs claim parity | passed | scripts/pack.mjs compares every figure in the PDFs with the frozen report |
| DP-111 Cash cycle not claimed | passed | scripts/pack.mjs scans for cash-cycle claims |
| DP-112 Fresh setup | passed | A clean copy installed, built, ran the judge path and kept its records after a restart. |
| DP-113 Hosted gate | passed | Checked by hand on https://duepilot.fly.dev, 26 Dec 2026: a workspace and its sandbox clock survived a machine restart on the same disk. See docs/deployment-rescue.md. |
| DP-114 Round one assets | passed | Local files exist and open. Portal submission is left to the team leader. |
| DP-115 Prototype assets | passed | Only links opened signed out may appear: the Fly.io prototype, the YouTube video and the repository. |
| DP-116 Video proof | passed | scripts/record.mjs filmed this build and checked the amounts on screen |
| DP-117 Mobile receipt QA | passed | browser: a long reference, a long name and paise stay whole from list to receipt |
| DP-118 No award claims | passed | scripts/pack.mjs scans for award claims |
| DP-119 Final handover | not run | Needs the team leader to follow the guide. |

## Worked variations

| Case | Result | Evidence |
|---|---|---|
| A01.4 Interrupted request | passed | browser: a failed opening can be retried and makes one workspace |
| A01.7 Enlarged text | passed | browser: 200 percent text keeps every figure and action readable |
| A01.8 Session isolation | passed | unit: each visitor gets an isolated workspace |
| A02.4 Interrupted request | passed | browser: a late summary cannot replace the chosen day |
| A02.6 Reduced motion | passed | browser: a day filter is explained in text with motion off and keeps the scale |
| A02.7 Enlarged text | passed | browser: 200 percent text keeps every figure and action readable |
| A03.4 Interrupted request | passed | browser: on the Invoices page the newest search wins over a slower one |
| A04.4 Interrupted request | passed | browser: amounts sort as numbers, survive a refresh and change no record |
| A04.5 Rapid interaction | passed | browser: amounts sort as numbers, survive a refresh and change no record |
| A05.3 Narrow phone | passed | browser: evidence works at 320 pixels, also rotated |
| A05.4 Interrupted request | passed | browser: a missing estimate still shows the payment history |
| A06.2 Spoken output | passed | browser: evidence works at 320 pixels, also rotated |
| A06.3 Narrow phone | passed | browser: evidence works at 320 pixels, also rotated |
| A06.4 Interrupted request | passed | browser: older events that fail to load leave the estimate in place |
| A07.4 Interrupted request | passed | unit: comparing assumptions leaves the stored estimate untouched; browser: the what-if never changes the invoice, and a timeout is recoverable |
| A08.1 Keyboard only | passed | browser: a first invoice opens by keyboard and invents no risk |
| A08.4 Interrupted request | passed | browser: a first invoice opens by keyboard and invents no risk |
| A08.8 Authority boundary | passed | unit: an expired session reveals nothing and keeps the records |
| A09.4 Interrupted request | passed | unit: duplicate headers are refused and a wrong header can be mapped; browser: unknown headers can be matched without duplicates, also in large text |
| A09.7 Enlarged text | passed | browser: unknown headers can be matched without duplicates, also in large text |
| A09.8 Authority boundary | passed | browser: an ended session explains itself and shows no records |
| A10.4 Interrupted request | passed | unit: a ledger change makes an older preview stale |
| A10.6 Reduced motion | passed | browser: rejected rows are named, reachable by keyboard and need a choice |
| A10.7 Enlarged text | passed | browser: rejected rows are named, reachable by keyboard and need a choice |
| A11.4 Interrupted request | passed | unit: clean file, mixed file and a retried commit; browser: a lost import reply is checked with the same key and adds one batch |
| A12.4 Interrupted request | passed | browser: a buyer account includes held balances and opens once |
| A12.5 Rapid interaction | passed | browser: a buyer account includes held balances and opens once |
| A13.3 Narrow phone | passed | browser: the whole reminder review fits at 320 pixels |
| A13.4 Interrupted request | passed | unit: a stale tab cannot schedule after a dispute; browser: a balance or dispute that changes during preview must be reviewed again |
| A14.2 Spoken output | passed | browser: another time keeps office hours and explains weekend moves |
| A14.3 Narrow phone | passed | browser: another time keeps office hours and explains weekend moves |
| A14.4 Interrupted request | passed | browser: another time keeps office hours and explains weekend moves |
| A15.4 Interrupted request | passed | unit: a stale tab cannot schedule after a dispute; browser: pausing keeps the money in the totals and the worker skips it |
| A16.1 Keyboard only | passed | browser: View promise opens by keyboard with the balance unchanged |
| A16.4 Interrupted request | passed | browser: older events that fail to load leave the estimate in place |
| A16.8 Authority boundary | passed | unit: an expired session reveals nothing and keeps the records |
| A17.4 Interrupted request | passed | browser: a dispute is resolved once, the note is kept, and nothing is sent |
| A17.7 Enlarged text | passed | browser: 200 percent text keeps every figure and action readable |
| A17.8 Authority boundary | passed | unit: owner rules are checked at the moment of the change; browser: an operator sees who can decide, and cannot move the clock |
| A18.4 Interrupted request | passed | browser: a repeated or uncertain run adds no second message |
| A18.6 Reduced motion | passed | browser: a repeated or uncertain run adds no second message |
| A18.7 Enlarged text | passed | browser: 200 percent text keeps every figure and action readable |
| A19.4 Interrupted request | passed | unit: expired and revoked links stay closed; browser: a closed link leads back to the invoice, not to a payment |
| A20.4 Interrupted request | passed | unit: expired and revoked links stay closed; browser: a link that closes while open cannot start a payment |
| A20.5 Rapid interaction | passed | browser: a link that closes while open cannot start a payment |
| A21.3 Narrow phone | passed | browser: Already paid pauses contact, keeps the balance and survives a lost reply |
| A21.4 Interrupted request | passed | browser: Already paid pauses contact, keeps the balance and survives a lost reply |
| A22.2 Spoken output | passed | browser: a pending payment has a reference and no paid badge |
| A22.3 Narrow phone | passed | browser: a pending payment has a reference and no paid badge |
| A22.4 Interrupted request | passed | browser: a pending payment has a reference and no paid badge |
| A23.4 Interrupted request | passed | browser: ₹18,000 through the checkout page leaves exactly ₹24,800 |
| A24.1 Keyboard only | passed | browser: a dropped reply after confirmation still settles once |
| A24.4 Interrupted request | passed | browser: a dropped reply after confirmation still settles once |
| A24.8 Authority boundary | passed | unit: a buyer sees one bill, and only a confirmed event settles it |
| A25.4 Interrupted request | passed | browser: activity filters keep the newest choice and can be cleared |
| A25.7 Enlarged text | passed | browser: activity filters keep the newest choice and can be cleared |
| A25.8 Authority boundary | passed | unit: an expired session reveals nothing and keeps the records |
| A26.4 Interrupted request | passed | unit: permission changes from a stale tab are refused; browser: stopping reminders beats an older approval and a stale tab |
| A26.6 Reduced motion | passed | browser: stopping reminders beats an older approval and a stale tab |
| A26.7 Enlarged text | passed | browser: stopping reminders beats an older approval and a stale tab |
| A27.4 Interrupted request | passed | browser: without a model, due dates order the list and no metric is shown as zero |
| A28.4 Interrupted request | passed | browser: reset happens once, closes old links and leaves another visitor alone; browser: a reset whose reply is lost can be checked |
| A28.5 Rapid interaction | passed | browser: reset happens once, closes old links and leaves another visitor alone |
| B1.7 Submit ₹42,800.01 as an unexpected provider capture against the original ₹42,800 request. | passed | unit: Submit ₹42,800.01 as an unexpected provider capture against the original ₹42,800 request. |
| B1.8 Send the correct numeric value 4280000 in a currency other than INR for the full attempt. | passed | unit: Send the correct numeric value 4280000 in a currency other than INR for the full attempt. |
| B1.9 Race two separately authorized full attempts for ₹42,800 against one live invoice. | passed | unit: Race two separately authorized full attempts for ₹42,800 against one live invoice. |
| B1.10 After ₹18,000 is confirmed, open the original URL from an older captured reminder. | passed | unit: After ₹18,000 is confirmed, open the original URL from an older captured reminder. |
| B2.2 Authorize ₹6,250 and receive exactly that confirmed capture once. | passed | unit: Authorize ₹6,250 and receive exactly that confirmed capture once. |
| B2.3 Deliver the ₹6,250 capture twice with the identical event identifier before the worker wakes. | passed | unit: Deliver the ₹6,250 capture twice with the identical event identifier before the worker wakes. |
| B2.4 Deliver a new event identifier describing the already recorded ₹6,250 capture. | passed | unit: Deliver a new event identifier describing the already recorded ₹6,250 capture. |
| B2.5 Confirm the first ₹6,250, then use a newly issued link for ₹6,250 with a different capture reference. | passed | unit: Confirm the first ₹6,250, then use a newly issued link for ₹6,250 with a different capture reference. |
| B3.9 Race two separately authorized full attempts for ₹8,750 against one live invoice. | passed | unit: Race two separately authorized full attempts for ₹8,750 against one live invoice. |
| B3.10 After ₹0.01 is confirmed, open the original URL from an older captured reminder. | passed | unit: After ₹0.01 is confirmed, open the original URL from an older captured reminder. |
| B3.11 Lose the response after committing ₹8,750, restart the service and replay the same event. | passed | unit: Lose the response after committing ₹8,750, restart the service and replay the same event. |
| B3.12 Fail the transaction after staging ₹0.01 but before committing its allocation and audit record. | passed | unit: Fail the transaction after staging ₹0.01 but before committing its allocation and audit record. |
| B4.4 Deliver a new event identifier describing the already recorded ₹20,999.99 capture. | passed | unit: Deliver a new event identifier describing the already recorded ₹20,999.99 capture. |
| B4.5 Confirm the first ₹20,999.99, then use a newly issued link for ₹0.01 with a different capture reference. | passed | unit: Confirm the first ₹20,999.99, then use a newly issued link for ₹0.01 with a different capture reference. |
| B4.6 Confirm a single ₹21,000 capture, followed by a delayed failure notice for the same attempt. | passed | unit: Confirm a single ₹21,000 capture, followed by a delayed failure notice for the same attempt. |
| B4.7 Submit ₹21,000.01 as an unexpected provider capture against the original ₹21,000 request. | passed | unit: Submit ₹21,000.01 as an unexpected provider capture against the original ₹21,000 request. |
| B5.1 Open a checkout for ₹1,00,000 and return from the browser with an unverified success message. | passed | unit: Open a checkout for ₹1,00,000 and return from the browser with an unverified success message. |
| B5.2 Authorize ₹9,999.99 and receive exactly that confirmed capture once. | passed | unit: Authorize ₹9,999.99 and receive exactly that confirmed capture once. |
| B5.11 Lose the response after committing ₹1,00,000, restart the service and replay the same event. | passed | unit: Lose the response after committing ₹1,00,000, restart the service and replay the same event. |
| B5.12 Fail the transaction after staging ₹9,999.99 but before committing its allocation and audit record. | passed | unit: Fail the transaction after staging ₹9,999.99 but before committing its allocation and audit record. |
| B6.6 Confirm a single ₹99,999.99 capture, followed by a delayed failure notice for the same attempt. | passed | unit: Confirm a single ₹99,999.99 capture, followed by a delayed failure notice for the same attempt. |
| B6.7 Submit ₹1,00,000 as an unexpected provider capture against the original ₹99,999.99 request. | passed | unit: Submit ₹1,00,000 as an unexpected provider capture against the original ₹99,999.99 request. |
| B6.8 Send the correct numeric value 9999999 in a currency other than INR for the full attempt. | passed | unit: Send the correct numeric value 9999999 in a currency other than INR for the full attempt. |
| B6.9 Race two separately authorized full attempts for ₹99,999.99 against one live invoice. | passed | unit: Race two separately authorized full attempts for ₹99,999.99 against one live invoice. |
| B7.1 Open a checkout for ₹103.49 and return from the browser with an unverified success message. | passed | unit: Open a checkout for ₹103.49 and return from the browser with an unverified success message. |
| B7.2 Authorize ₹33.73 and receive exactly that confirmed capture once. | passed | unit: Authorize ₹33.73 and receive exactly that confirmed capture once. |
| B7.3 Deliver the ₹33.73 capture twice with the identical event identifier before the worker wakes. | passed | unit: Deliver the ₹33.73 capture twice with the identical event identifier before the worker wakes. |
| B7.4 Deliver a new event identifier describing the already recorded ₹33.73 capture. | passed | unit: Deliver a new event identifier describing the already recorded ₹33.73 capture. |
| B8.8 Send the correct numeric value 101 in a currency other than INR for the full attempt. | passed | unit: Send the correct numeric value 101 in a currency other than INR for the full attempt. |
| B8.9 Race two separately authorized full attempts for ₹1.01 against one live invoice. | passed | unit: Race two separately authorized full attempts for ₹1.01 against one live invoice. |
| B8.10 After ₹1 is confirmed, open the original URL from an older captured reminder. | passed | unit: After ₹1 is confirmed, open the original URL from an older captured reminder. |
| B8.11 Lose the response after committing ₹1.01, restart the service and replay the same event. | passed | unit: Lose the response after committing ₹1.01, restart the service and replay the same event. |
| B9.3 Deliver the ₹1,50,000.02 capture twice with the identical event identifier before the worker wakes. | passed | unit: Deliver the ₹1,50,000.02 capture twice with the identical event identifier before the worker wakes. |
| B9.4 Deliver a new event identifier describing the already recorded ₹1,50,000.02 capture. | passed | unit: Deliver a new event identifier describing the already recorded ₹1,50,000.02 capture. |
| B9.5 Confirm the first ₹1,50,000.02, then use a newly issued link for ₹3,49,999.99 with a different capture reference. | passed | unit: Confirm the first ₹1,50,000.02, then use a newly issued link for ₹3,49,999.99 with a different capture reference. |
| B9.6 Confirm a single ₹5,00,000.01 capture, followed by a delayed failure notice for the same attempt. | passed | unit: Confirm a single ₹5,00,000.01 capture, followed by a delayed failure notice for the same attempt. |
| B10.1 Open a checkout for ₹70 and return from the browser with an unverified success message. | passed | unit: Open a checkout for ₹70 and return from the browser with an unverified success message. |
| B10.10 After ₹23 is confirmed, open the original URL from an older captured reminder. | passed | unit: After ₹23 is confirmed, open the original URL from an older captured reminder. |
| B10.11 Lose the response after committing ₹70, restart the service and replay the same event. | passed | unit: Lose the response after committing ₹70, restart the service and replay the same event. |
| B10.12 Fail the transaction after staging ₹23 but before committing its allocation and audit record. | passed | unit: Fail the transaction after staging ₹23 but before committing its allocation and audit record. |
| B11.5 Confirm the first ₹9,87,654.32, then use a newly issued link for ₹2,46,913.57 with a different capture reference. | passed | unit: Confirm the first ₹9,87,654.32, then use a newly issued link for ₹2,46,913.57 with a different capture reference. |
| B11.6 Confirm a single ₹12,34,567.89 capture, followed by a delayed failure notice for the same attempt. | passed | unit: Confirm a single ₹12,34,567.89 capture, followed by a delayed failure notice for the same attempt. |
| B11.7 Submit ₹12,34,567.90 as an unexpected provider capture against the original ₹12,34,567.89 request. | passed | unit: Submit ₹12,34,567.90 as an unexpected provider capture against the original ₹12,34,567.89 request. |
| B11.8 Send the correct numeric value 123456789 in a currency other than INR for the full attempt. | passed | unit: Send the correct numeric value 123456789 in a currency other than INR for the full attempt. |
| B12.1 Open a checkout for ₹10,800 and return from the browser with an unverified success message. | passed | unit: Open a checkout for ₹10,800 and return from the browser with an unverified success message. |
| B12.2 Authorize ₹3,600 and receive exactly that confirmed capture once. | passed | unit: Authorize ₹3,600 and receive exactly that confirmed capture once. |
| B12.3 Deliver the ₹3,600 capture twice with the identical event identifier before the worker wakes. | passed | unit: Deliver the ₹3,600 capture twice with the identical event identifier before the worker wakes. |
| B12.12 Fail the transaction after staging ₹3,600 but before committing its allocation and audit record. | passed | unit: Fail the transaction after staging ₹3,600 but before committing its allocation and audit record. |
| B13.7 Submit ₹3,500 as an unexpected provider capture against the original ₹3,499.99 request. | passed | unit: Submit ₹3,500 as an unexpected provider capture against the original ₹3,499.99 request. |
| B13.8 Send the correct numeric value 349999 in a currency other than INR for the full attempt. | passed | unit: Send the correct numeric value 349999 in a currency other than INR for the full attempt. |
| B13.9 Race two separately authorized full attempts for ₹3,499.99 against one live invoice. | passed | unit: Race two separately authorized full attempts for ₹3,499.99 against one live invoice. |
| B13.10 After ₹3,499 is confirmed, open the original URL from an older captured reminder. | passed | unit: After ₹3,499 is confirmed, open the original URL from an older captured reminder. |
| B14.2 Authorize ₹1,250.25 and receive exactly that confirmed capture once. | passed | unit: Authorize ₹1,250.25 and receive exactly that confirmed capture once. |
| B14.3 Deliver the ₹1,250.25 capture twice with the identical event identifier before the worker wakes. | passed | unit: Deliver the ₹1,250.25 capture twice with the identical event identifier before the worker wakes. |
| B14.4 Deliver a new event identifier describing the already recorded ₹1,250.25 capture. | passed | unit: Deliver a new event identifier describing the already recorded ₹1,250.25 capture. |
| B14.5 Confirm the first ₹1,250.25, then use a newly issued link for ₹1,250.25 with a different capture reference. | passed | unit: Confirm the first ₹1,250.25, then use a newly issued link for ₹1,250.25 with a different capture reference. |
| B15.9 Race two separately authorized full attempts for ₹99,99,999.99 against one live invoice. | passed | unit: Race two separately authorized full attempts for ₹99,99,999.99 against one live invoice. |
| B15.10 After ₹10,00,000 is confirmed, open the original URL from an older captured reminder. | passed | unit: After ₹10,00,000 is confirmed, open the original URL from an older captured reminder. |
| B15.11 Lose the response after committing ₹99,99,999.99, restart the service and replay the same event. | passed | unit: Lose the response after committing ₹99,99,999.99, restart the service and replay the same event. |
| B15.12 Fail the transaction after staging ₹10,00,000 but before committing its allocation and audit record. | passed | unit: Fail the transaction after staging ₹10,00,000 but before committing its allocation and audit record. |
| B16.4 Deliver a new event identifier describing the already recorded ₹0.01 capture. | passed | unit: Deliver a new event identifier describing the already recorded ₹0.01 capture. |
| B16.5 Confirm the first ₹0.01, then use a newly issued link for ₹0.01 with a different capture reference. | passed | unit: Confirm the first ₹0.01, then use a newly issued link for ₹0.01 with a different capture reference. |
| B16.6 Confirm a single ₹0.02 capture, followed by a delayed failure notice for the same attempt. | passed | unit: Confirm a single ₹0.02 capture, followed by a delayed failure notice for the same attempt. |
| B16.7 Submit ₹0.03 as an unexpected provider capture against the original ₹0.02 request. | passed | unit: Submit ₹0.03 as an unexpected provider capture against the original ₹0.02 request. |
| C1.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C1.7 A buyer reports a quantity dispute at 2026-12-14 09:43 IST. | passed | unit: A buyer reports a quantity dispute at 2026-12-14 09:43 IST. |
| C1.8 A partial capture changed the approved amount at 2026-12-14 09:57 IST. | passed | unit: A partial capture changed the approved amount at 2026-12-14 09:57 IST. |
| C1.9 Three distinct notifications already reached this invoice, most recently at 2026-12-11 07:00 IST. | passed | unit: Three distinct notifications already reached this invoice, most recently at 2026-12-11 07:00 IST. |
| C2.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C2.4 A promise covers the whole of 15 December. | passed | unit: A promise covers the whole of 15 December. |
| C2.5 Permission was withdrawn at 2026-12-15 08:59 IST while the previous approval remained visible. | passed | unit: Permission was withdrawn at 2026-12-15 08:59 IST while the previous approval remained visible. |
| C2.6 The worker sees a full confirmed allocation at 2026-12-15 08:58 IST. | passed | unit: The worker sees a full confirmed allocation at 2026-12-15 08:58 IST. |
| C3.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C3.2 A different invoice for this buyer was contacted at 2026-12-14 18:00 IST. | passed | unit: A different invoice for this buyer was contacted at 2026-12-14 18:00 IST. |
| C3.3 The last buyer contact was exactly 2026-12-14 17:59 IST. | passed | unit: The last buyer contact was exactly 2026-12-14 17:59 IST. |
| C4.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C4.8 A partial capture changed the approved amount at 2026-12-17 17:57 IST. | passed | unit: A partial capture changed the approved amount at 2026-12-17 17:57 IST. |
| C4.9 Three distinct notifications already reached this invoice, most recently at 2026-12-14 15:00 IST. | passed | unit: Three distinct notifications already reached this invoice, most recently at 2026-12-14 15:00 IST. |
| C4.10 The recorded address became unavailable at 2026-12-17 17:50 IST. | passed | unit: The recorded address became unavailable at 2026-12-17 17:50 IST. |
| C5.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C5.5 Permission was withdrawn at 2026-12-18 08:58 IST while the previous approval remained visible. | passed | unit: Permission was withdrawn at 2026-12-18 08:58 IST while the previous approval remained visible. |
| C5.6 The worker sees a full confirmed allocation at 2026-12-18 08:57 IST. | passed | unit: The worker sees a full confirmed allocation at 2026-12-18 08:57 IST. |
| C5.7 A buyer reports a quantity dispute at 2026-12-18 08:42 IST. | passed | unit: A buyer reports a quantity dispute at 2026-12-18 08:42 IST. |
| C6.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C6.2 A different invoice for this buyer was contacted at 2026-12-17 10:01 IST. | passed | unit: A different invoice for this buyer was contacted at 2026-12-17 10:01 IST. |
| C6.3 The last buyer contact was exactly 2026-12-17 10:00 IST. | passed | unit: The last buyer contact was exactly 2026-12-17 10:00 IST. |
| C6.4 A promise covers the whole of 19 December. | passed | unit: A promise covers the whole of 19 December. |
| C7.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C7.9 Three distinct notifications already reached this invoice, most recently at 2026-12-17 07:00 IST. | passed | unit: Three distinct notifications already reached this invoice, most recently at 2026-12-17 07:00 IST. |
| C7.10 The recorded address became unavailable at 2026-12-20 09:50 IST. | passed | unit: The recorded address became unavailable at 2026-12-20 09:50 IST. |
| C8.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C8.6 The worker sees a full confirmed allocation at 2026-12-21 08:58 IST. | passed | unit: The worker sees a full confirmed allocation at 2026-12-21 08:58 IST. |
| C8.7 A buyer reports a quantity dispute at 2026-12-21 08:43 IST. | passed | unit: A buyer reports a quantity dispute at 2026-12-21 08:43 IST. |
| C8.8 A partial capture changed the approved amount at 2026-12-21 08:57 IST. | passed | unit: A partial capture changed the approved amount at 2026-12-21 08:57 IST. |
| C9.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C9.3 The last buyer contact was exactly 2026-12-20 00:05 IST. | passed | unit: The last buyer contact was exactly 2026-12-20 00:05 IST. |
| C9.4 A promise covers the whole of 22 December. | passed | unit: A promise covers the whole of 22 December. |
| C9.5 Permission was withdrawn at 2026-12-22 00:04 IST while the previous approval remained visible. | passed | unit: Permission was withdrawn at 2026-12-22 00:04 IST while the previous approval remained visible. |
| C10.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C10.2 A different invoice for this buyer was contacted at 2026-12-21 12:31 IST. | passed | unit: A different invoice for this buyer was contacted at 2026-12-21 12:31 IST. |
| C10.10 The recorded address became unavailable at 2026-12-23 12:20 IST. | passed | unit: The recorded address became unavailable at 2026-12-23 12:20 IST. |
| C11.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C11.7 A buyer reports a quantity dispute at 2026-12-24 15:28 IST. | passed | unit: A buyer reports a quantity dispute at 2026-12-24 15:28 IST. |
| C11.8 A partial capture changed the approved amount at 2026-12-24 15:42 IST. | passed | unit: A partial capture changed the approved amount at 2026-12-24 15:42 IST. |
| C11.9 Three distinct notifications already reached this invoice, most recently at 2026-12-21 12:45 IST. | passed | unit: Three distinct notifications already reached this invoice, most recently at 2026-12-21 12:45 IST. |
| C12.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C12.4 A promise covers the whole of 25 December. | passed | unit: A promise covers the whole of 25 December. |
| C12.5 Permission was withdrawn at 2026-12-25 10:59 IST while the previous approval remained visible. | passed | unit: Permission was withdrawn at 2026-12-25 10:59 IST while the previous approval remained visible. |
| C12.6 The worker sees a full confirmed allocation at 2026-12-25 10:58 IST. | passed | unit: The worker sees a full confirmed allocation at 2026-12-25 10:58 IST. |
| C13.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C13.2 A different invoice for this buyer was contacted at 2026-12-26 09:01 IST. | passed | unit: A different invoice for this buyer was contacted at 2026-12-26 09:01 IST. |
| C13.3 The last buyer contact was exactly 2026-12-26 09:00 IST. | passed | unit: The last buyer contact was exactly 2026-12-26 09:00 IST. |
| C14.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C14.8 A partial capture changed the approved amount at 2026-12-29 09:57 IST. | passed | unit: A partial capture changed the approved amount at 2026-12-29 09:57 IST. |
| C14.9 Three distinct notifications already reached this invoice, most recently at 2026-12-26 07:00 IST. | passed | unit: Three distinct notifications already reached this invoice, most recently at 2026-12-26 07:00 IST. |
| C14.10 The recorded address became unavailable at 2026-12-29 09:50 IST. | passed | unit: The recorded address became unavailable at 2026-12-29 09:50 IST. |
| C15.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C15.5 Permission was withdrawn at 2026-12-30 16:29 IST while the previous approval remained visible. | passed | unit: Permission was withdrawn at 2026-12-30 16:29 IST while the previous approval remained visible. |
| C15.6 The worker sees a full confirmed allocation at 2026-12-30 16:28 IST. | passed | unit: The worker sees a full confirmed allocation at 2026-12-30 16:28 IST. |
| C15.7 A buyer reports a quantity dispute at 2026-12-30 16:13 IST. | passed | unit: A buyer reports a quantity dispute at 2026-12-30 16:13 IST. |
| C16.1 Unmodified approved job | passed | unit: Unmodified approved job |
| C16.2 A different invoice for this buyer was contacted at 2026-12-29 18:00 IST. | passed | unit: A different invoice for this buyer was contacted at 2026-12-29 18:00 IST. |
| C16.3 The last buyer contact was exactly 2026-12-29 17:59 IST. | passed | unit: The last buyer contact was exactly 2026-12-29 17:59 IST. |
| C16.4 A promise covers the whole of 31 December. | passed | unit: A promise covers the whole of 31 December. |
| D1.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D1.5 The oldest prior record is excluded for a coverage gap | passed | unit: The oldest prior record is excluded for a coverage gap |
| D1.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | passed | unit: A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction |
| D2.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D2.2 A timely payment is recorded exactly at the end of an earlier due day | passed | unit: A timely payment is recorded exactly at the end of an earlier due day |
| D2.3 One paisa remained after an earlier due day although paid the following morning | passed | unit: One paisa remained after an earlier due day although paid the following morning |
| D3.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D3.7 An earlier late record and then a timely record mature before the new snapshot | passed | unit: An earlier late record and then a timely record mature before the new snapshot |
| D3.8 Two additional late outcomes mature in the opposite test portfolio | passed | unit: Two additional late outcomes mature in the opposite test portfolio |
| D4.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D4.4 A later settlement on the target invoice arrives after scoring | passed | unit: A later settlement on the target invoice arrives after scoring |
| D4.5 The oldest prior record is excluded for a coverage gap | passed | unit: The oldest prior record is excluded for a coverage gap |
| D5.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D5.2 A timely payment is recorded exactly at the end of an earlier due day | passed | unit: A timely payment is recorded exactly at the end of an earlier due day |
| D6.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D6.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | passed | unit: A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction |
| D6.7 An earlier late record and then a timely record mature before the new snapshot | passed | unit: An earlier late record and then a timely record mature before the new snapshot |
| D7.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D7.3 One paisa remained after an earlier due day although paid the following morning | passed | unit: One paisa remained after an earlier due day although paid the following morning |
| D7.4 A later settlement on the target invoice arrives after scoring | passed | unit: A later settlement on the target invoice arrives after scoring |
| D8.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D8.8 Two additional late outcomes mature in the opposite test portfolio | passed | unit: Two additional late outcomes mature in the opposite test portfolio |
| D9.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D9.5 The oldest prior record is excluded for a coverage gap | passed | unit: The oldest prior record is excluded for a coverage gap |
| D9.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | passed | unit: A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction |
| D10.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D10.2 A timely payment is recorded exactly at the end of an earlier due day | passed | unit: A timely payment is recorded exactly at the end of an earlier due day |
| D10.3 One paisa remained after an earlier due day although paid the following morning | passed | unit: One paisa remained after an earlier due day although paid the following morning |
| D11.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D11.7 An earlier late record and then a timely record mature before the new snapshot | passed | unit: An earlier late record and then a timely record mature before the new snapshot |
| D11.8 Two additional late outcomes mature in the opposite test portfolio | passed | unit: Two additional late outcomes mature in the opposite test portfolio |
| D12.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D12.4 A later settlement on the target invoice arrives after scoring | passed | unit: A later settlement on the target invoice arrives after scoring |
| D12.5 The oldest prior record is excluded for a coverage gap | passed | unit: The oldest prior record is excluded for a coverage gap |
| D13.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D13.2 A timely payment is recorded exactly at the end of an earlier due day | passed | unit: A timely payment is recorded exactly at the end of an earlier due day |
| D14.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D14.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | passed | unit: A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction |
| D14.7 An earlier late record and then a timely record mature before the new snapshot | passed | unit: An earlier late record and then a timely record mature before the new snapshot |
| D15.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D15.3 One paisa remained after an earlier due day although paid the following morning | passed | unit: One paisa remained after an earlier due day although paid the following morning |
| D15.4 A later settlement on the target invoice arrives after scoring | passed | unit: A later settlement on the target invoice arrives after scoring |
| D16.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D16.8 Two additional late outcomes mature in the opposite test portfolio | passed | unit: Two additional late outcomes mature in the opposite test portfolio |
| D17.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D17.5 The oldest prior record is excluded for a coverage gap | passed | unit: The oldest prior record is excluded for a coverage gap |
| D17.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | passed | unit: A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction |
| D18.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D18.2 A timely payment is recorded exactly at the end of an earlier due day | passed | unit: A timely payment is recorded exactly at the end of an earlier due day |
| D18.3 One paisa remained after an earlier due day although paid the following morning | passed | unit: One paisa remained after an earlier due day although paid the following morning |
| D19.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D19.7 An earlier late record and then a timely record mature before the new snapshot | passed | unit: An earlier late record and then a timely record mature before the new snapshot |
| D19.8 Two additional late outcomes mature in the opposite test portfolio | passed | unit: Two additional late outcomes mature in the opposite test portfolio |
| D20.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D20.4 A later settlement on the target invoice arrives after scoring | passed | unit: A later settlement on the target invoice arrives after scoring |
| D20.5 The oldest prior record is excluded for a coverage gap | passed | unit: The oldest prior record is excluded for a coverage gap |
| D21.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D21.2 A timely payment is recorded exactly at the end of an earlier due day | passed | unit: A timely payment is recorded exactly at the end of an earlier due day |
| D22.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D22.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | passed | unit: A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction |
| D22.7 An earlier late record and then a timely record mature before the new snapshot | passed | unit: An earlier late record and then a timely record mature before the new snapshot |
| D23.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D23.3 One paisa remained after an earlier due day although paid the following morning | passed | unit: One paisa remained after an earlier due day although paid the following morning |
| D23.4 A later settlement on the target invoice arrives after scoring | passed | unit: A later settlement on the target invoice arrives after scoring |
| D24.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D24.8 Two additional late outcomes mature in the opposite test portfolio | passed | unit: Two additional late outcomes mature in the opposite test portfolio |
| D25.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D25.5 The oldest prior record is excluded for a coverage gap | passed | unit: The oldest prior record is excluded for a coverage gap |
| D25.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | passed | unit: A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction |
| D26.1 Original observation at invoice issue | passed | unit: Original observation at invoice issue |
| D26.2 A timely payment is recorded exactly at the end of an earlier due day | passed | unit: A timely payment is recorded exactly at the end of an earlier due day |
| D26.3 One paisa remained after an earlier due day although paid the following morning | passed | unit: One paisa remained after an earlier due day although paid the following morning |

## Benchmarks

| Case | Result | Evidence |
|---|---|---|
| E1 A strong ranking with a false positive near the top | passed | model: benchmark with known answers |
| E2 Ties across the review budget | passed | model: benchmark with known answers |
| E3 A cluster close to the decision boundary | passed | model: benchmark with known answers |
| E4 Overconfident errors at both endpoints | passed | model: benchmark with known answers |
| E5 A constant prevalence forecast | passed | model: benchmark with known answers |
| E6 Heavy overprediction with one late invoice | passed | model: benchmark with known answers |
| E7 Underprediction in a difficult cohort | passed | model: benchmark with known answers |
| E8 No late labels in this slice | passed | model: benchmark with known answers |
| E9 Every invoice settled late | passed | model: benchmark with known answers |
| E10 Perfect ordering with imperfect probability estimates | passed | model: benchmark with known answers |
