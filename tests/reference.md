# Worked reference cases

Treat the cases below as replayable examples, each with its own setup. The suffixes retain stable variation identifiers from the two source briefs. Some combinations are omitted deliberately. Do not infer missing requirements from a gap in numbering. For the A series, use the canonical book unless the case requires a separate input, such as two invoices with the same value. Use the B and C series as independent money and calendar fixtures. D checks input transformation. E checks metric computation on known examples, never the actual performance of DuePilot. Record the outcome of each exercised case without duplicating screens or introducing production flags to pass individual tests.

### A · Interaction reviews by task and access condition

Treat each numbered task as a component contract. Each row below it changes the way a person performs the same task. Test the intersection, including the stated outcome. Use native platform behavior where possible. Text alternatives should describe business meaning. Keep account, recipient and invoice context intact when a view changes.

#### A01 · Open sample business

Start from a fresh private window. The main action is “Open sample business”. Verify that the eight open balances total ₹1,42,000. Guard against creation of a second workspace.

| Review condition | Exercise | Required observation |
|---|---|---|
| A01.4 Interrupted request | Introduce a failed session request. Observe what is still editable before invoking “Retry opening sample” or the equivalent recovery action. | Protect the selected demo session. Reconcile with server truth and verify that the eight open balances total ₹1,42,000. |
| A01.7 Enlarged text | At 200 percent text size, use the longest supported translation for “Open sample business”. Expand any wrapping context. | Keep the workspace heading readable and unobscured. Preserve the relationship between labels, figures and their units. |
| A01.8 Session isolation | Open a sample business after clearing the session cookie. | Create a separate workspace without granting access to the former session or its activity. |

#### A02 · Choose a due date

Load the seven-day collection strip. The main action is “16 December”. Verify that the list contains only invoices due on the selected day. Guard against changing the scale of the other six columns.

| Review condition | Exercise | Required observation |
|---|---|---|
| A02.4 Interrupted request | Introduce a late summary response for another date. Observe what is still editable before invoking “Clear day filter” or the equivalent recovery action. | Protect the selected calendar date. Reconcile with server truth and verify that the list contains only invoices due on the selected day. |
| A02.6 Reduced motion | Disable transitions and inspect the filtered list heading immediately after the action. Follow the result without relying on movement. | Text and state alone must explain Reed Steel and the ₹16,500 day total. No animation completion callback may gate the business operation. |
| A02.7 Enlarged text | At 200 percent text size, use the longest supported translation for “16 December”. Expand any wrapping context. | Keep the filtered list heading readable and unobscured. Preserve the relationship between labels, figures and their units. |

#### A03 · Find an invoice

Enter the final digits of a reference. The main action is “Search invoices”. Verify that the most recent query controls the visible results. Guard against clearing the ledger before a search returns.

| Review condition | Exercise | Required observation |
|---|---|---|
| A03.4 Interrupted request | Introduce a slower response from a shorter query. Observe what is still editable before invoking “Clear search” or the equivalent recovery action. | Protect the query and active sort. Reconcile with server truth and verify that the most recent query controls the visible results. |

#### A04 · Compare outstanding amounts

Start with two invoices of equal value. The main action is “Sort by outstanding”. Verify that the count and total stay constant across both orders. Guard against sorting formatted numbers as strings.

| Review condition | Exercise | Required observation |
|---|---|---|
| A04.4 Interrupted request | Introduce a refresh while the sort changes. Observe what is still editable before invoking “Restore default order” or the equivalent recovery action. | Protect the active descending order. Reconcile with server truth and verify that the count and total stay constant across both orders. |
| A04.5 Rapid interaction | Trigger “Sort by outstanding” twice while throttling the response. Change focus before the first result returns. | Prevent accidental duplicate work or stale announcements. In particular, guard against sorting formatted numbers as strings. |

#### A05 · Inspect evidence

Select Ashwood Bearings before processing its reminder. Use “Why this estimate?” to open the evidence. Verify that the five eligible records explain the displayed historical fraction. Guard against showing later outcomes as earlier evidence.

| Review condition | Exercise | Required observation |
|---|---|---|
| A05.3 Narrow phone | At 320 pixels wide, inspect the issue-time cutoff and observed payment pattern. Repeat after rotating the device and scrolling the active surface. | Keep the selected invoice and model version intact. Make “Why this estimate?” reachable without horizontal page movement or a precision tap. |
| A05.4 Interrupted request | Introduce a missing prediction artifact. Observe what is still editable before invoking “View payment history” or the equivalent recovery action. | Protect the selected invoice and model version. Reconcile with server truth and verify that the five eligible records explain the displayed historical fraction. |

#### A06 · Check earlier invoices

Open the source behind the late-history explanation. The main action is “View five invoices”. Verify that every visible outcome refers to a due day before the cutoff. Guard against mixing unrelated buyer histories.

| Review condition | Exercise | Required observation |
|---|---|---|
| A06.2 Spoken output | Hide the screen and locate “View five invoices” by role and accessible name. Listen through the next change. | The reading sequence conveys three late records and two timely records. Avoid announcing the entire surrounding ledger again. |
| A06.3 Narrow phone | At 320 pixels wide, inspect three late records and two timely records. Repeat after rotating the device and scrolling the active surface. | Keep the parent forecast and scroll position intact. Make “View five invoices” reachable without horizontal page movement or a precision tap. |
| A06.4 Interrupted request | Introduce one archived detail that cannot be loaded. Observe what is still editable before invoking “Return to estimate” or the equivalent recovery action. | Protect the parent forecast and scroll position. Reconcile with server truth and verify that every visible outcome refers to a due day before the cutoff. |

#### A07 · Explore sensitivity

Choose a repeat buyer with enough history. The main action is “Compare assumptions”. Verify that returning to the invoice shows exactly the original score. Guard against saving hypothetical inputs to the real invoice.

| Review condition | Exercise | Required observation |
|---|---|---|
| A07.4 Interrupted request | Introduce a comparison service timeout. Observe what is still editable before invoking “Reset comparison” or the equivalent recovery action. | Protect the original stored prediction. Reconcile with server truth and verify that returning to the invoice shows exactly the original score. |

#### A08 · Review a first purchase

Open Cove Labels in the sample shop. The main action is “Review first invoice”. Verify that no automatic decision relies on nonexistent prior invoices. Guard against inventing a precise risk percentage.

| Review condition | Exercise | Required observation |
|---|---|---|
| A08.1 Keyboard only | Reach “Review first invoice” with normal tab order and activate it once using the native key for its role. | Move or retain focus at the history availability message as appropriate. A visible focus ring must survive any scroll adjustment. |
| A08.4 Interrupted request | Introduce an empty customer history response. Observe what is still editable before invoking “Back to buyer” or the equivalent recovery action. | Protect the invoice balance and due date. Reconcile with server truth and verify that no automatic decision relies on nonexistent prior invoices. |
| A08.8 Authority boundary | Repeat with an expired session or revoked capability before activating “Review first invoice”. Recheck from a valid isolated session. | An unauthorized response must disclose no protected details about a limited-history explanation and suggested manual review. The authorized path still proves that no automatic decision relies on nonexistent prior invoices. |

#### A09 · Map a CSV

Select a valid quoted UTF-8 sample file. The main action is “Match columns”. Verify that a corrected mapping enables preview without duplicate columns. Guard against committing rows while mapping is incomplete.

| Review condition | Exercise | Required observation |
|---|---|---|
| A09.4 Interrupted request | Introduce an unsupported date header. Observe what is still editable before invoking “Change mapping” or the equivalent recovery action. | Protect each valid column choice. Reconcile with server truth and verify that a corrected mapping enables preview without duplicate columns. |
| A09.7 Enlarged text | At 200 percent text size, use the longest supported translation for “Match columns”. Expand any wrapping context. | Keep the first unmatched required field readable and unobscured. Preserve the relationship between labels, figures and their units. |
| A09.8 Authority boundary | Repeat with an expired session or revoked capability before activating “Match columns”. Recheck from a valid isolated session. | An unauthorized response must disclose no protected details about a preview of the buyer and amount columns. The authorized path still proves that a corrected mapping enables preview without duplicate columns. |

#### A10 · Resolve rejected rows

Preview a mixed batch containing a bad date. The main action is “Show rejected rows”. Verify that a mixed batch requires explicit exclusion or correction before confirmation. Guard against hiding errors behind color alone.

| Review condition | Exercise | Required observation |
|---|---|---|
| A10.4 Interrupted request | Introduce an expired preview after editing the file. Observe what is still editable before invoking “Preview again” or the equivalent recovery action. | Protect the accepted rows and their totals. Reconcile with server truth and verify that a mixed batch requires explicit exclusion or correction before confirmation. |
| A10.6 Reduced motion | Disable transitions and inspect the first validation explanation immediately after the action. Follow the result without relying on movement. | Text and state alone must explain the original row number and expected date format. No animation completion callback may gate the business operation. |
| A10.7 Enlarged text | At 200 percent text size, use the longest supported translation for “Show rejected rows”. Expand any wrapping context. | Keep the first validation explanation readable and unobscured. Preserve the relationship between labels, figures and their units. |

#### A11 · Commit a batch

Confirm the valid import preview once. The main action is “Import invoices”. Verify that one committed batch exists for the chosen preview. Guard against creating duplicate invoices on retry.

| Review condition | Exercise | Required observation |
|---|---|---|
| A11.4 Interrupted request | Introduce a lost response after database commit. Observe what is still editable before invoking “Check import status” or the equivalent recovery action. | Protect the original idempotency key. Reconcile with server truth and verify that one committed batch exists for the chosen preview. |

#### A12 · Check a buyer account

Group two outstanding invoices under one buyer. The main action is “View customer”. Verify that the total includes held balances and excludes closed invoices. Guard against adding invoice probabilities together.

| Review condition | Exercise | Required observation |
|---|---|---|
| A12.4 Interrupted request | Introduce an unavailable prediction on one row. Observe what is still editable before invoking “Show all invoices” or the equivalent recovery action. | Protect the selected buyer and date range. Reconcile with server truth and verify that the total includes held balances and excludes closed invoices. |
| A12.5 Rapid interaction | Trigger “View customer” twice while throttling the response. Change focus before the first result returns. | Prevent accidental duplicate work or stale announcements. In particular, guard against adding invoice probabilities together. |

#### A13 · Preview a reminder

Open the proposed pre-due job for Ashwood Bearings. The main action is “Review reminder”. Verify that the rendered amount matches the current ledger before approval. Guard against exposing internal risk wording to the buyer.

| Review condition | Exercise | Required observation |
|---|---|---|
| A13.3 Narrow phone | At 320 pixels wide, inspect the sender, destination, due date and exact outstanding amount. Repeat after rotating the device and scrolling the active surface. | Keep the chosen language and scheduled time intact. Make “Review reminder” reachable without horizontal page movement or a precision tap. |
| A13.4 Interrupted request | Introduce a changed balance during preview. Observe what is still editable before invoking “Refresh preview” or the equivalent recovery action. | Protect the chosen language and scheduled time. Reconcile with server truth and verify that the rendered amount matches the current ledger before approval. |

#### A14 · Pick an eligible time

Try a weekend outside business hours. The main action is “Choose another time”. Verify that the effective time satisfies all current policy constraints. Guard against silently rolling the date without explanation.

| Review condition | Exercise | Required observation |
|---|---|---|
| A14.2 Spoken output | Hide the screen and locate “Choose another time” by role and accessible name. Listen through the next change. | The reading sequence conveys the proposed next business opening with timezone. Avoid announcing the entire surrounding ledger again. |
| A14.3 Narrow phone | At 320 pixels wide, inspect the proposed next business opening with timezone. Repeat after rotating the device and scrolling the active surface. | Keep the intended invoice and template intact. Make “Choose another time” reachable without horizontal page movement or a precision tap. |
| A14.4 Interrupted request | Introduce a new customer cooldown. Observe what is still editable before invoking “Find next opening” or the equivalent recovery action. | Protect the intended invoice and template. Reconcile with server truth and verify that the effective time satisfies all current policy constraints. |

#### A15 · Pause a reminder

Inspect an approved unpaid invoice before its slot. The main action is “Pause follow-up”. Verify that the worker skips the held invoice at the original time. Guard against removing outstanding cash from the totals.

| Review condition | Exercise | Required observation |
|---|---|---|
| A15.4 Interrupted request | Introduce a simultaneous update from another owner tab. Observe what is still editable before invoking “Review latest state” or the equivalent recovery action. | Protect the chosen hold reason. Reconcile with server truth and verify that the worker skips the held invoice at the original time. |

#### A16 · Inspect a promise

Select Palm Gears in the held list. The main action is “View promise”. Verify that the balance remains ₹12,500 throughout the promise period. Guard against counting a promise as a payment.

| Review condition | Exercise | Required observation |
|---|---|---|
| A16.1 Keyboard only | Reach “View promise” with normal tab order and activate it once using the native key for its role. | Move or retain focus at the promise details heading as appropriate. A visible focus ring must survive any scroll adjustment. |
| A16.4 Interrupted request | Introduce an offline request for the activity timeline. Observe what is still editable before invoking “Return to held list” or the equivalent recovery action. | Protect the buyer's recorded commitment. Reconcile with server truth and verify that the balance remains ₹12,500 throughout the promise period. |
| A16.8 Authority boundary | Repeat with an expired session or revoked capability before activating “View promise”. Recheck from a valid isolated session. | An unauthorized response must disclose no protected details about the promised date and earliest eligible future contact. The authorized path still proves that the balance remains ₹12,500 throughout the promise period. |

#### A17 · Resolve a dispute

Open the Lake Tools quantity issue as an owner. The main action is “Resolve dispute”. Verify that only one resolution entry is accepted for the current version. Guard against dispatching every missed job at once.

| Review condition | Exercise | Required observation |
|---|---|---|
| A17.4 Interrupted request | Introduce a second owner resolving the same case. Observe what is still editable before invoking “Reload dispute” or the equivalent recovery action. | Protect the entered note until the server acknowledges it. Reconcile with server truth and verify that only one resolution entry is accepted for the current version. |
| A17.7 Enlarged text | At 200 percent text size, use the longest supported translation for “Resolve dispute”. Expand any wrapping context. | Keep the resolution summary readable and unobscured. Preserve the relationship between labels, figures and their units. |
| A17.8 Authority boundary | Repeat with an expired session or revoked capability before activating “Resolve dispute”. Recheck from a valid isolated session. | An unauthorized response must disclose no protected details about the resolution note and recalculated next action. The authorized path still proves that only one resolution entry is accepted for the current version. |

#### A18 · Process due work

Advance the frozen clock to a valid delivery instant. The main action is “Process due reminders”. Verify that a second run at the same instant creates no extra delivery. Guard against sending a real external email.

| Review condition | Exercise | Required observation |
|---|---|---|
| A18.4 Interrupted request | Introduce an uncertain worker acknowledgement. Observe what is still editable before invoking “View activity” or the equivalent recovery action. | Protect the chosen sample clock. Reconcile with server truth and verify that a second run at the same instant creates no extra delivery. |
| A18.6 Reduced motion | Disable transitions and inspect the run summary immediately after the action. Follow the result without relying on movement. | Text and state alone must explain a captured email with one delivery reference. No animation completion callback may gate the business operation. |
| A18.7 Enlarged text | At 200 percent text size, use the longest supported translation for “Process due reminders”. Expand any wrapping context. | Keep the run summary readable and unobscured. Preserve the relationship between labels, figures and their units. |

#### A19 · Read the sandbox email

Open the captured Ashwood Bearings message as a judge. The main action is “Open test inbox”. Verify that the email identifies only the intended buyer and invoice. Guard against including unrelated financial history in the message.

| Review condition | Exercise | Required observation |
|---|---|---|
| A19.4 Interrupted request | Introduce a link revoked after the email was generated. Observe what is still editable before invoking “Review invoice status” or the equivalent recovery action. | Protect the selected delivery record. Reconcile with server truth and verify that the email identifies only the intended buyer and invoice. |

#### A20 · Review a buyer link

Follow the valid mobile test URL. The main action is “Review payment”. Verify that an expired capability cannot start another attempt. Guard against showing the owner navigation or internal notes.

| Review condition | Exercise | Required observation |
|---|---|---|
| A20.4 Interrupted request | Introduce a token that expires while the page is open. Observe what is still editable before invoking “Request a new link” or the equivalent recovery action. | Protect the single invoice capability. Reconcile with server truth and verify that an expired capability cannot start another attempt. |
| A20.5 Rapid interaction | Trigger “Review payment” twice while throttling the response. Change focus before the first result returns. | Prevent accidental duplicate work or stale announcements. In particular, guard against showing the owner navigation or internal notes. |

#### A21 · Report an earlier payment

Open the buyer support choices on an unpaid invoice. The main action is “Already paid”. Verify that a review hold stops contact while the balance stays open. Guard against reducing the ledger based on the claim alone.

| Review condition | Exercise | Required observation |
|---|---|---|
| A21.3 Narrow phone | At 320 pixels wide, inspect a confirmation that the claim awaits reconciliation. Repeat after rotating the device and scrolling the active surface. | Keep the submitted claim reference intact. Make “Already paid” reachable without horizontal page movement or a precision tap. |
| A21.4 Interrupted request | Introduce a timeout after saving the report. Observe what is still editable before invoking “Check report status” or the equivalent recovery action. | Protect the submitted claim reference. Reconcile with server truth and verify that a review hold stops contact while the balance stays open. |

#### A22 · Choose a test payment

Select the simulated UPI option on a phone. The main action is “Start test payment”. Verify that no settled badge appears before authoritative confirmation. Guard against starting two checkouts from one gesture.

| Review condition | Exercise | Required observation |
|---|---|---|
| A22.2 Spoken output | Hide the screen and locate “Start test payment” by role and accessible name. Listen through the next change. | The reading sequence conveys a pending attempt and its unique reference. Avoid announcing the entire surrounding ledger again. |
| A22.3 Narrow phone | At 320 pixels wide, inspect a pending attempt and its unique reference. Repeat after rotating the device and scrolling the active surface. | Keep the active payment attempt intact. Make “Start test payment” reachable without horizontal page movement or a precision tap. |
| A22.4 Interrupted request | Introduce a delayed simulator response. Observe what is still editable before invoking “Check payment status” or the equivalent recovery action. | Protect the active payment attempt. Reconcile with server truth and verify that no settled badge appears before authoritative confirmation. |

#### A23 · Record a partial capture

Apply ₹18,000 against Ashwood Bearings in a separate fixture. The main action is “Confirm test amount”. Verify that the ledger falls by exactly ₹18,000 and contact requires review. Guard against reusing the original full-amount link.

| Review condition | Exercise | Required observation |
|---|---|---|
| A23.4 Interrupted request | Introduce a refresh during receipt generation. Observe what is still editable before invoking “View payment history” or the equivalent recovery action. | Protect the confirmed allocation reference. Reconcile with server truth and verify that the ledger falls by exactly ₹18,000 and contact requires review. |

#### A24 · Confirm a full capture

Use a fresh Ashwood Bearings fixture with a pending payment. The main action is “Simulate successful test payment”. Verify that the business total becomes ₹99,200 exactly once. Guard against moving focus to a different remaining buyer.

| Review condition | Exercise | Required observation |
|---|---|---|
| A24.1 Keyboard only | Reach “Simulate successful test payment” with normal tab order and activate it once using the native key for its role. | Move or retain focus at the receipt heading as appropriate. A visible focus ring must survive any scroll adjustment. |
| A24.4 Interrupted request | Introduce a dropped connection after confirmation. Observe what is still editable before invoking “Check receipt” or the equivalent recovery action. | Protect the verified capture reference. Reconcile with server truth and verify that the business total becomes ₹99,200 exactly once. |
| A24.8 Authority boundary | Repeat with an expired session or revoked capability before activating “Simulate successful test payment”. Recheck from a valid isolated session. | An unauthorized response must disclose no protected details about a ₹42,800 receipt and cancellation of the next reminder. The authorized path still proves that the business total becomes ₹99,200 exactly once. |

#### A25 · Inspect the event trail

Replay a confirmed provider event in isolation. The main action is “View activity”. Verify that the original receipt still references the same capture. Guard against counting a duplicate as additional money.

| Review condition | Exercise | Required observation |
|---|---|---|
| A25.4 Interrupted request | Introduce a log page returning after a newer filter. Observe what is still editable before invoking “Clear activity filters” or the equivalent recovery action. | Protect the selected event filter. Reconcile with server truth and verify that the original receipt still references the same capture. |
| A25.7 Enlarged text | At 200 percent text size, use the longest supported translation for “View activity”. Expand any wrapping context. | Keep the matching activity entry readable and unobscured. Preserve the relationship between labels, figures and their units. |
| A25.8 Authority boundary | Repeat with an expired session or revoked capability before activating “View activity”. Recheck from a valid isolated session. | An unauthorized response must disclose no protected details about one applied allocation and evidence of duplicate handling. The authorized path still proves that the original receipt still references the same capture. |

#### A26 · Change contact permission

Withdraw permission before an approved dispatch. The main action is “Stop reminders”. Verify that the next worker cycle produces no contact for that destination. Guard against allowing an older approval to override the withdrawal.

| Review condition | Exercise | Required observation |
|---|---|---|
| A26.4 Interrupted request | Introduce a stale settings response from another tab. Observe what is still editable before invoking “Reload permissions” or the equivalent recovery action. | Protect the recorded withdrawal time. Reconcile with server truth and verify that the next worker cycle produces no contact for that destination. |
| A26.6 Reduced motion | Disable transitions and inspect the permission result immediately after the action. Follow the result without relying on movement. | Text and state alone must explain the effective permission state and affected pending jobs. No animation completion callback may gate the business operation. |
| A26.7 Enlarged text | At 200 percent text size, use the longest supported translation for “Stop reminders”. Expand any wrapping context. | Keep the permission result readable and unobscured. Preserve the relationship between labels, figures and their units. |

#### A27 · Read the model report

Open the active predictor metadata from Settings. The main action is “Model details”. Verify that unsupported metrics are visibly unavailable and never shown as zero. Guard against implying measured results on real customers.

| Review condition | Exercise | Required observation |
|---|---|---|
| A27.4 Interrupted request | Introduce an unavailable benchmark document. Observe what is still editable before invoking “View model metadata” or the equivalent recovery action. | Protect the version used for the selected snapshot. Reconcile with server truth and verify that unsupported metrics are visibly unavailable and never shown as zero. |

#### A28 · Reset the demonstration

Finish a payment in one of two independent sessions. The main action is “Reset sample business”. Verify that the new totals match the starting snapshot and old links cannot mutate it. Guard against erasing a different session's activity.

| Review condition | Exercise | Required observation |
|---|---|---|
| A28.4 Interrupted request | Introduce a reset request whose response is lost. Observe what is still editable before invoking “Check current workspace” or the equivalent recovery action. | Protect the unrelated visitor's workspace. Reconcile with server truth and verify that the new totals match the starting snapshot and old links cannot mutate it. |
| A28.5 Rapid interaction | Trigger “Reset sample business” twice while throttling the response. Change focus before the first result returns. | Prevent accidental duplicate work or stale announcements. In particular, guard against erasing a different session's activity. |

### B · Settlement arithmetic and event ordering

Use independent ledgers for these cases. Every starting balance belongs to one invoice with zero previous allocations. The other open invoices in that workspace are represented by the stated neighboring balance. They never receive an allocation in this suite. Each row resets to the stated starting condition. A smaller allowed capture is authorized as a partial attempt for exactly that amount. Simulate mismatches separately. Compare persisted amounts in paise before inspecting display strings. Require the same results from a fresh read, a worker pass and a different authorized browser tab.

For each accepted capture assert a unique accounting entry, an audit entry, an obsolete original link and an updated summary. For quarantined events retain evidence and block further automated contact until review. For transient pending events hold new outreach while confirming the status. If a second payment is needed after a partial success, create a fresh link for exactly the residual. Group incoming events by payment reference, independently from the provider delivery identifier.

#### B1 · Check a full-size invoice

Issue ₹42,800 and leave ₹99,200 open elsewhere. The initial book must show ₹1,42,000. The split-payment path uses ₹18,000 followed by ₹24,800. Assert the database identity 4280000 = 1800000 + 2480000 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B1.7 Submit ₹42,800.01 as an unexpected provider capture against the original ₹42,800 request. | Quarantine the discrepancy of one paisa. Maintain ₹1,42,000 pending reconciliation. | Avoid negative outstanding values, silent clipping and automatic credit. Give an authorized owner a review action. |
| B1.8 Send the correct numeric value 4280000 in a currency other than INR for the full attempt. | No allocation is eligible. The invoice stays at ₹42,800. | Flag the currency mismatch without converting the event, exposing raw payloads or mixing currencies in the summary. |
| B1.9 Race two separately authorized full attempts for ₹42,800 against one live invoice. | Apply at most ₹42,800. With two successful captures, ₹99,200 remains on the book and the extra capture requires reconciliation. | Show one settled invoice plus an explicit exception. Never silently discard the second financial event. |
| B1.10 After ₹18,000 is confirmed, open the original URL from an older captured reminder. | Do not create an attempt for ₹42,800. The current valid balance is ₹24,800. | Return a safe superseded state. Require a fresh capability before showing or collecting the new amount. |

#### B2 · Check two equal installments

Issue ₹12,500 and leave ₹77,750 open elsewhere. The initial book must show ₹90,250. The split-payment path uses ₹6,250 followed by ₹6,250. Assert the database identity 1250000 = 625000 + 625000 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B2.2 Authorize ₹6,250 and receive exactly that confirmed capture once. | Record 625000 paise applied. Leave ₹6,250 on the invoice and ₹84,000 in the book. | Replace the stale ₹12,500 request with a review of the remaining balance. Keep the invoice partially paid. |
| B2.3 Deliver the ₹6,250 capture twice with the identical event identifier before the worker wakes. | Persist a single ₹6,250 allocation. The book ends at ₹84,000. | Make the duplicate acknowledgement safe to retry. The buyer sees a single partial receipt. |
| B2.4 Deliver a new event identifier describing the already recorded ₹6,250 capture. | The payment identity still limits the applied sum to ₹6,250. The invoice remains at ₹6,250. | Show the existing receipt reference and retain the second delivery for diagnostics without counting it as another payment. |
| B2.5 Confirm the first ₹6,250, then use a newly issued link for ₹6,250 with a different capture reference. | Two entries sum to ₹12,500. Only ₹77,750 remains outstanding across the business. | Mark paid, retire both links and cancel all queued contact for this reference. Leave other invoices untouched. |

#### B3 · Check the smallest positive allocation

Issue ₹8,750 and leave ₹0 open elsewhere. The initial book must show ₹8,750. The split-payment path uses ₹0.01 followed by ₹8,749.99. Assert the database identity 875000 = 1 + 874999 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B3.9 Race two separately authorized full attempts for ₹8,750 against one live invoice. | Apply at most ₹8,750. With two successful captures, ₹0 remains on the book and the extra capture requires reconciliation. | Show one settled invoice plus an explicit exception. Never silently discard the second financial event. |
| B3.10 After ₹0.01 is confirmed, open the original URL from an older captured reminder. | Do not create an attempt for ₹8,750. The current valid balance is ₹8,749.99. | Return a safe superseded state. Require a fresh capability before showing or collecting the new amount. |
| B3.11 Lose the response after committing ₹8,750, restart the service and replay the same event. | The committed record survives. Recomputed outstanding equals ₹0. | Find the same receipt after restart and verify that no pending reminder can escape through a recovered lease. |
| B3.12 Fail the transaction after staging ₹0.01 but before committing its allocation and audit record. | Rollback restores ₹8,750. A successful replay moves the book to ₹8,749.99 exactly once. | Verify that neither a phantom receipt nor a cancelled job survives the failed transaction. Reconcile the retry through persisted state. |

#### B4 · Check a one-paisa residual

Issue ₹21,000 and leave ₹8,750 open elsewhere. The initial book must show ₹29,750. The split-payment path uses ₹20,999.99 followed by ₹0.01. Assert the database identity 2100000 = 2099999 + 1 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B4.4 Deliver a new event identifier describing the already recorded ₹20,999.99 capture. | The payment identity still limits the applied sum to ₹20,999.99. The invoice remains at ₹0.01. | Show the existing receipt reference and retain the second delivery for diagnostics without counting it as another payment. |
| B4.5 Confirm the first ₹20,999.99, then use a newly issued link for ₹0.01 with a different capture reference. | Two entries sum to ₹21,000. Only ₹8,750 remains outstanding across the business. | Mark paid, retire both links and cancel all queued contact for this reference. Leave other invoices untouched. |
| B4.6 Confirm a single ₹21,000 capture, followed by a delayed failure notice for the same attempt. | Keep the applied total at ₹21,000 and the portfolio at ₹8,750. | Preserve the final receipt. Record the stale failure without reactivating the payment button or reminder. |
| B4.7 Submit ₹21,000.01 as an unexpected provider capture against the original ₹21,000 request. | Quarantine the discrepancy of one paisa. Maintain ₹29,750 pending reconciliation. | Avoid negative outstanding values, silent clipping and automatic credit. Give an authorized owner a review action. |

#### B5 · Check Indian lakh grouping

Issue ₹1,00,000 and leave ₹1,200 open elsewhere. The initial book must show ₹1,01,200. The split-payment path uses ₹9,999.99 followed by ₹90,000.01. Assert the database identity 10000000 = 999999 + 9000001 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B5.1 Open a checkout for ₹1,00,000 and return from the browser with an unverified success message. | Apply zero. Keep ₹1,00,000 open and ₹1,01,200 across the book. | Show a pending check with no receipt. A reload must retrieve the original attempt. |
| B5.2 Authorize ₹9,999.99 and receive exactly that confirmed capture once. | Record 999999 paise applied. Leave ₹90,000.01 on the invoice and ₹91,200.01 in the book. | Replace the stale ₹1,00,000 request with a review of the remaining balance. Keep the invoice partially paid. |
| B5.11 Lose the response after committing ₹1,00,000, restart the service and replay the same event. | The committed record survives. Recomputed outstanding equals ₹1,200. | Find the same receipt after restart and verify that no pending reminder can escape through a recovered lease. |
| B5.12 Fail the transaction after staging ₹9,999.99 but before committing its allocation and audit record. | Rollback restores ₹1,01,200. A successful replay moves the book to ₹91,200.01 exactly once. | Verify that neither a phantom receipt nor a cancelled job survives the failed transaction. Reconcile the retry through persisted state. |

#### B6 · Check a total crossing the lakh boundary

Issue ₹99,999.99 and leave ₹0.01 open elsewhere. The initial book must show ₹1,00,000. The split-payment path uses ₹999.99 followed by ₹99,000. Assert the database identity 9999999 = 99999 + 9900000 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B6.6 Confirm a single ₹99,999.99 capture, followed by a delayed failure notice for the same attempt. | Keep the applied total at ₹99,999.99 and the portfolio at ₹0.01. | Preserve the final receipt. Record the stale failure without reactivating the payment button or reminder. |
| B6.7 Submit ₹1,00,000 as an unexpected provider capture against the original ₹99,999.99 request. | Quarantine the discrepancy of one paisa. Maintain ₹1,00,000 pending reconciliation. | Avoid negative outstanding values, silent clipping and automatic credit. Give an authorized owner a review action. |
| B6.8 Send the correct numeric value 9999999 in a currency other than INR for the full attempt. | No allocation is eligible. The invoice stays at ₹99,999.99. | Flag the currency mismatch without converting the event, exposing raw payloads or mixing currencies in the summary. |
| B6.9 Race two separately authorized full attempts for ₹99,999.99 against one live invoice. | Apply at most ₹99,999.99. With two successful captures, ₹0.01 remains on the book and the extra capture requires reconciliation. | Show one settled invoice plus an explicit exception. Never silently discard the second financial event. |

#### B7 · Check fractional rupee rounding

Issue ₹103.49 and leave ₹211.97 open elsewhere. The initial book must show ₹315.46. The split-payment path uses ₹33.73 followed by ₹69.76. Assert the database identity 10349 = 3373 + 6976 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B7.1 Open a checkout for ₹103.49 and return from the browser with an unverified success message. | Apply zero. Keep ₹103.49 open and ₹315.46 across the book. | Show a pending check with no receipt. A reload must retrieve the original attempt. |
| B7.2 Authorize ₹33.73 and receive exactly that confirmed capture once. | Record 3373 paise applied. Leave ₹69.76 on the invoice and ₹281.73 in the book. | Replace the stale ₹103.49 request with a review of the remaining balance. Keep the invoice partially paid. |
| B7.3 Deliver the ₹33.73 capture twice with the identical event identifier before the worker wakes. | Persist a single ₹33.73 allocation. The book ends at ₹281.73. | Make the duplicate acknowledgement safe to retry. The buyer sees a single partial receipt. |
| B7.4 Deliver a new event identifier describing the already recorded ₹33.73 capture. | The payment identity still limits the applied sum to ₹33.73. The invoice remains at ₹69.76. | Show the existing receipt reference and retain the second delivery for diagnostics without counting it as another payment. |

#### B8 · Check a residual below one rupee

Issue ₹1.01 and leave ₹1 open elsewhere. The initial book must show ₹2.01. The split-payment path uses ₹1 followed by ₹0.01. Assert the database identity 101 = 100 + 1 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B8.8 Send the correct numeric value 101 in a currency other than INR for the full attempt. | No allocation is eligible. The invoice stays at ₹1.01. | Flag the currency mismatch without converting the event, exposing raw payloads or mixing currencies in the summary. |
| B8.9 Race two separately authorized full attempts for ₹1.01 against one live invoice. | Apply at most ₹1.01. With two successful captures, ₹1 remains on the book and the extra capture requires reconciliation. | Show one settled invoice plus an explicit exception. Never silently discard the second financial event. |
| B8.10 After ₹1 is confirmed, open the original URL from an older captured reminder. | Do not create an attempt for ₹1.01. The current valid balance is ₹0.01. | Return a safe superseded state. Require a fresh capability before showing or collecting the new amount. |
| B8.11 Lose the response after committing ₹1.01, restart the service and replay the same event. | The committed record survives. Recomputed outstanding equals ₹1. | Find the same receipt after restart and verify that no pending reminder can escape through a recovered lease. |

#### B9 · Check a large invoice with uneven installments

Issue ₹5,00,000.01 and leave ₹6,620.05 open elsewhere. The initial book must show ₹5,06,620.06. The split-payment path uses ₹1,50,000.02 followed by ₹3,49,999.99. Assert the database identity 50000001 = 15000002 + 34999999 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B9.3 Deliver the ₹1,50,000.02 capture twice with the identical event identifier before the worker wakes. | Persist a single ₹1,50,000.02 allocation. The book ends at ₹3,56,620.04. | Make the duplicate acknowledgement safe to retry. The buyer sees a single partial receipt. |
| B9.4 Deliver a new event identifier describing the already recorded ₹1,50,000.02 capture. | The payment identity still limits the applied sum to ₹1,50,000.02. The invoice remains at ₹3,49,999.99. | Show the existing receipt reference and retain the second delivery for diagnostics without counting it as another payment. |
| B9.5 Confirm the first ₹1,50,000.02, then use a newly issued link for ₹3,49,999.99 with a different capture reference. | Two entries sum to ₹5,00,000.01. Only ₹6,620.05 remains outstanding across the business. | Mark paid, retire both links and cancel all queued contact for this reference. Leave other invoices untouched. |
| B9.6 Confirm a single ₹5,00,000.01 capture, followed by a delayed failure notice for the same attempt. | Keep the applied total at ₹5,00,000.01 and the portfolio at ₹6,620.05. | Preserve the final receipt. Record the stale failure without reactivating the payment button or reminder. |

#### B10 · Check an otherwise empty workspace

Issue ₹70 and leave ₹0 open elsewhere. The initial book must show ₹70. The split-payment path uses ₹23 followed by ₹47. Assert the database identity 7000 = 2300 + 4700 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B10.1 Open a checkout for ₹70 and return from the browser with an unverified success message. | Apply zero. Keep ₹70 open and ₹70 across the book. | Show a pending check with no receipt. A reload must retrieve the original attempt. |
| B10.10 After ₹23 is confirmed, open the original URL from an older captured reminder. | Do not create an attempt for ₹70. The current valid balance is ₹47. | Return a safe superseded state. Require a fresh capability before showing or collecting the new amount. |
| B10.11 Lose the response after committing ₹70, restart the service and replay the same event. | The committed record survives. Recomputed outstanding equals ₹0. | Find the same receipt after restart and verify that no pending reminder can escape through a recovered lease. |
| B10.12 Fail the transaction after staging ₹23 but before committing its allocation and audit record. | Rollback restores ₹70. A successful replay moves the book to ₹47 exactly once. | Verify that neither a phantom receipt nor a cancelled job survives the failed transaction. Reconcile the retry through persisted state. |

#### B11 · Check multi-group display formatting

Issue ₹12,34,567.89 and leave ₹76,543.21 open elsewhere. The initial book must show ₹13,11,111.10. The split-payment path uses ₹9,87,654.32 followed by ₹2,46,913.57. Assert the database identity 123456789 = 98765432 + 24691357 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B11.5 Confirm the first ₹9,87,654.32, then use a newly issued link for ₹2,46,913.57 with a different capture reference. | Two entries sum to ₹12,34,567.89. Only ₹76,543.21 remains outstanding across the business. | Mark paid, retire both links and cancel all queued contact for this reference. Leave other invoices untouched. |
| B11.6 Confirm a single ₹12,34,567.89 capture, followed by a delayed failure notice for the same attempt. | Keep the applied total at ₹12,34,567.89 and the portfolio at ₹76,543.21. | Preserve the final receipt. Record the stale failure without reactivating the payment button or reminder. |
| B11.7 Submit ₹12,34,567.90 as an unexpected provider capture against the original ₹12,34,567.89 request. | Quarantine the discrepancy of one paisa. Maintain ₹13,11,111.10 pending reconciliation. | Avoid negative outstanding values, silent clipping and automatic credit. Give an authorized owner a review action. |
| B11.8 Send the correct numeric value 123456789 in a currency other than INR for the full attempt. | No allocation is eligible. The invoice stays at ₹12,34,567.89. | Flag the currency mismatch without converting the event, exposing raw payloads or mixing currencies in the summary. |

#### B12 · Check an exact third payment

Issue ₹10,800 and leave ₹21,600 open elsewhere. The initial book must show ₹32,400. The split-payment path uses ₹3,600 followed by ₹7,200. Assert the database identity 1080000 = 360000 + 720000 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B12.1 Open a checkout for ₹10,800 and return from the browser with an unverified success message. | Apply zero. Keep ₹10,800 open and ₹32,400 across the book. | Show a pending check with no receipt. A reload must retrieve the original attempt. |
| B12.2 Authorize ₹3,600 and receive exactly that confirmed capture once. | Record 360000 paise applied. Leave ₹7,200 on the invoice and ₹28,800 in the book. | Replace the stale ₹10,800 request with a review of the remaining balance. Keep the invoice partially paid. |
| B12.3 Deliver the ₹3,600 capture twice with the identical event identifier before the worker wakes. | Persist a single ₹3,600 allocation. The book ends at ₹28,800. | Make the duplicate acknowledgement safe to retry. The buyer sees a single partial receipt. |
| B12.12 Fail the transaction after staging ₹3,600 but before committing its allocation and audit record. | Rollback restores ₹32,400. A successful replay moves the book to ₹28,800 exactly once. | Verify that neither a phantom receipt nor a cancelled job survives the failed transaction. Reconcile the retry through persisted state. |

#### B13 · Check a residual formatted with two decimal places

Issue ₹3,499.99 and leave ₹99.01 open elsewhere. The initial book must show ₹3,599. The split-payment path uses ₹3,499 followed by ₹0.99. Assert the database identity 349999 = 349900 + 99 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B13.7 Submit ₹3,500 as an unexpected provider capture against the original ₹3,499.99 request. | Quarantine the discrepancy of one paisa. Maintain ₹3,599 pending reconciliation. | Avoid negative outstanding values, silent clipping and automatic credit. Give an authorized owner a review action. |
| B13.8 Send the correct numeric value 349999 in a currency other than INR for the full attempt. | No allocation is eligible. The invoice stays at ₹3,499.99. | Flag the currency mismatch without converting the event, exposing raw payloads or mixing currencies in the summary. |
| B13.9 Race two separately authorized full attempts for ₹3,499.99 against one live invoice. | Apply at most ₹3,499.99. With two successful captures, ₹99.01 remains on the book and the extra capture requires reconciliation. | Show one settled invoice plus an explicit exception. Never silently discard the second financial event. |
| B13.10 After ₹3,499 is confirmed, open the original URL from an older captured reminder. | Do not create an attempt for ₹3,499.99. The current valid balance is ₹0.99. | Return a safe superseded state. Require a fresh capability before showing or collecting the new amount. |

#### B14 · Check equal installments including paise

Issue ₹2,500.50 and leave ₹7,749.50 open elsewhere. The initial book must show ₹10,250. The split-payment path uses ₹1,250.25 followed by ₹1,250.25. Assert the database identity 250050 = 125025 + 125025 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B14.2 Authorize ₹1,250.25 and receive exactly that confirmed capture once. | Record 125025 paise applied. Leave ₹1,250.25 on the invoice and ₹8,999.75 in the book. | Replace the stale ₹2,500.50 request with a review of the remaining balance. Keep the invoice partially paid. |
| B14.3 Deliver the ₹1,250.25 capture twice with the identical event identifier before the worker wakes. | Persist a single ₹1,250.25 allocation. The book ends at ₹8,999.75. | Make the duplicate acknowledgement safe to retry. The buyer sees a single partial receipt. |
| B14.4 Deliver a new event identifier describing the already recorded ₹1,250.25 capture. | The payment identity still limits the applied sum to ₹1,250.25. The invoice remains at ₹1,250.25. | Show the existing receipt reference and retain the second delivery for diagnostics without counting it as another payment. |
| B14.5 Confirm the first ₹1,250.25, then use a newly issued link for ₹1,250.25 with a different capture reference. | Two entries sum to ₹2,500.50. Only ₹7,749.50 remains outstanding across the business. | Mark paid, retire both links and cancel all queued contact for this reference. Leave other invoices untouched. |

#### B15 · Check a portfolio crossing one crore

Issue ₹99,99,999.99 and leave ₹0.01 open elsewhere. The initial book must show ₹1,00,00,000. The split-payment path uses ₹10,00,000 followed by ₹89,99,999.99. Assert the database identity 999999999 = 100000000 + 899999999 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B15.9 Race two separately authorized full attempts for ₹99,99,999.99 against one live invoice. | Apply at most ₹99,99,999.99. With two successful captures, ₹0.01 remains on the book and the extra capture requires reconciliation. | Show one settled invoice plus an explicit exception. Never silently discard the second financial event. |
| B15.10 After ₹10,00,000 is confirmed, open the original URL from an older captured reminder. | Do not create an attempt for ₹99,99,999.99. The current valid balance is ₹89,99,999.99. | Return a safe superseded state. Require a fresh capability before showing or collecting the new amount. |
| B15.11 Lose the response after committing ₹99,99,999.99, restart the service and replay the same event. | The committed record survives. Recomputed outstanding equals ₹0.01. | Find the same receipt after restart and verify that no pending reminder can escape through a recovered lease. |
| B15.12 Fail the transaction after staging ₹10,00,000 but before committing its allocation and audit record. | Rollback restores ₹1,00,00,000. A successful replay moves the book to ₹90,00,000 exactly once. | Verify that neither a phantom receipt nor a cancelled job survives the failed transaction. Reconcile the retry through persisted state. |

#### B16 · Check two consecutive minimum captures

Issue ₹0.02 and leave ₹0 open elsewhere. The initial book must show ₹0.02. The split-payment path uses ₹0.01 followed by ₹0.01. Assert the database identity 2 = 1 + 1 in paise.

| Independent event trace | Accounting expectation | Visible and operational consequence |
|---|---|---|
| B16.4 Deliver a new event identifier describing the already recorded ₹0.01 capture. | The payment identity still limits the applied sum to ₹0.01. The invoice remains at ₹0.01. | Show the existing receipt reference and retain the second delivery for diagnostics without counting it as another payment. |
| B16.5 Confirm the first ₹0.01, then use a newly issued link for ₹0.01 with a different capture reference. | Two entries sum to ₹0.02. Only ₹0 remains outstanding across the business. | Mark paid, retire both links and cancel all queued contact for this reference. Leave other invoices untouched. |
| B16.6 Confirm a single ₹0.02 capture, followed by a delayed failure notice for the same attempt. | Keep the applied total at ₹0.02 and the portfolio at ₹0. | Preserve the final receipt. Record the stale failure without reactivating the payment button or reminder. |
| B16.7 Submit ₹0.03 as an unexpected provider capture against the original ₹0.02 request. | Quarantine the discrepancy of one paisa. Maintain ₹0.02 pending reconciliation. | Avoid negative outstanding values, silent clipping and automatic credit. Give an authorized owner a review action. |

### C · Calendar and consent decision table

These are frozen-time worker tests. Use December 2026 in Asia/Kolkata, no holiday exceptions, an approved eligible invoice by default, permission granted, a valid destination and a zero contact count. In this table the configured slot time is the stated time, so an explicit 09:00 boundary is legitimate. A retry evaluates at the stated instant. Only one candidate exists unless the row adds a competitor. Treat a contact exactly 48 hours earlier as outside the exclusion window. Record all relevant reasons even if an earlier gate short-circuits delivery. When a row says eligible, the captured demo inbox should gain one entry. A hold never implies the invoice is settled.

Use the invoice date and execution instant to reconstruct the message wording. The displayed local day changes at midnight in India. Check the UTC instant as a separate assertion. If a current slot is ineligible, recompute from the underlying cadence and preserve every hard stop. Never send solely because a temporary hold expired.

#### C1 · Pre-due

Run at 2026-12-14 10:00 IST, equivalent to 2026-12-14 04:30 UTC. Due on 16 December, the invoice is 2 days before due. Use future-tense wording and offer a quiet review link.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C1.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C1.7 A buyer reports a quantity dispute at 2026-12-14 09:43 IST. | Freeze contact and preserve the balance. | An authorized resolution is needed. The ledger continues to show the original due date and factual aging. |
| C1.8 A partial capture changed the approved amount at 2026-12-14 09:57 IST. | Hold for a fresh review of the residual. | The old link and template values cannot be reused. A new approval must still pass calendar checks. |
| C1.9 Three distinct notifications already reached this invoice, most recently at 2026-12-11 07:00 IST. | Suppress under the invoice limit. | The buyer cooldown has elapsed but the lifetime invoice cap remains applicable. Verify the count against delivery records. |

#### C2 · First overdue

Run at 2026-12-15 09:00 IST, equivalent to 2026-12-15 03:30 UTC. Due on 14 December, the invoice is one day overdue. At opening time the previous day has fully closed. Describe a balance still open after yesterday.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C2.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C2.4 A promise covers the whole of 15 December. | Suppress contact through local midnight. Recalculate future eligibility. | The earliest calendar day after that promise starts at 2026-12-16 00:00 IST. Office hours still apply. |
| C2.5 Permission was withdrawn at 2026-12-15 08:59 IST while the previous approval remained visible. | Block delivery and invalidate the stale approval. | Retain the effective withdrawal time. A later clock advance alone cannot restore permission. |
| C2.6 The worker sees a full confirmed allocation at 2026-12-15 08:58 IST. | Cancel remaining jobs for this invoice. | The receipt time precedes this run. No contact is justified even when a worker had already leased the job. |

#### C3 · Final scheduled

Run at 2026-12-16 17:59 IST, equivalent to 2026-12-16 12:29 UTC. Due on 11 December, the invoice is 5 days overdue. One minute of the window remains. Recheck the current instant immediately before handoff.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C3.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C3.2 A different invoice for this buyer was contacted at 2026-12-14 18:00 IST. | No delivery. The 48-hour boundary is 2026-12-16 18:00 IST. | Recheck the calendar and slot validity after the remaining minute. Never bypass the limit by switching invoices. |
| C3.3 The last buyer contact was exactly 2026-12-14 17:59 IST. | Capture one approved reminder. | The cooldown is satisfied at equality. Any remaining block must come from another rule. |

#### C4 · At closing

Run at 2026-12-17 18:00 IST, equivalent to 2026-12-17 12:30 UTC. Due on 16 December, the invoice is one day overdue. The exclusive endpoint has arrived. Roll an eligible overdue slot to the next business opening.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C4.1 Unmodified approved job | Defer until an eligible opening. | Keep the inbox empty. Preserve the decision in the job history with its original planned time. |
| C4.8 A partial capture changed the approved amount at 2026-12-17 17:57 IST. | Hold for a fresh review of the residual. | The old link and template values cannot be reused. A new approval must still pass calendar checks. |
| C4.9 Three distinct notifications already reached this invoice, most recently at 2026-12-14 15:00 IST. | Suppress under the invoice limit. | The buyer cooldown has elapsed but the lifetime invoice cap remains applicable. Verify the count against delivery records. |
| C4.10 The recorded address became unavailable at 2026-12-17 17:50 IST. | Stop the dispatch and show a contact repair action. | Do not infer a new destination from another buyer or silently switch to a different communication channel. |

#### C5 · Before opening

Run at 2026-12-18 08:59 IST, equivalent to 2026-12-18 03:29 UTC. Due on 20 December, the invoice is 2 days before due. One minute remains until opening. Recheck the pre-due slot at nine without losing its original date.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C5.1 Unmodified approved job | Defer until an eligible opening. | Keep the inbox empty. Preserve the decision in the job history with its original planned time. |
| C5.5 Permission was withdrawn at 2026-12-18 08:58 IST while the previous approval remained visible. | Block delivery and invalidate the stale approval. | Retain the effective withdrawal time. A later clock advance alone cannot restore permission. |
| C5.6 The worker sees a full confirmed allocation at 2026-12-18 08:57 IST. | Cancel remaining jobs for this invoice. | The receipt time precedes this run. No contact is justified even when a worker had already leased the job. |
| C5.7 A buyer reports a quantity dispute at 2026-12-18 08:42 IST. | Freeze contact and preserve the balance. | An authorized resolution is needed. The ledger continues to show the original due date and factual aging. |

#### C6 · Saturday overdue

Run at 2026-12-19 10:00 IST, equivalent to 2026-12-19 04:30 UTC. Due on 18 December, the invoice is one day overdue. The slot is on a weekend. Keep it queued for Monday morning if all conditions still hold.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C6.1 Unmodified approved job | Defer until an eligible opening. | Keep the inbox empty. Preserve the decision in the job history with its original planned time. |
| C6.2 A different invoice for this buyer was contacted at 2026-12-17 10:01 IST. | No delivery. The 48-hour boundary is 2026-12-19 10:01 IST. | Recheck the calendar and slot validity after the remaining minute. Never bypass the limit by switching invoices. |
| C6.3 The last buyer contact was exactly 2026-12-17 10:00 IST. | Defer until an eligible opening. | The cooldown is satisfied at equality. Any remaining block must come from another rule. |
| C6.4 A promise covers the whole of 19 December. | Suppress contact through local midnight. Recalculate future eligibility. | The earliest calendar day after that promise starts at 2026-12-20 00:00 IST. Office hours still apply. |

#### C7 · Sunday pre-due

Run at 2026-12-20 10:00 IST, equivalent to 2026-12-20 04:30 UTC. Due on 22 December, the invoice is 2 days before due. Monday remains before the due date. Refresh the message to reflect only one day remaining.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C7.1 Unmodified approved job | Defer until an eligible opening. | Keep the inbox empty. Preserve the decision in the job history with its original planned time. |
| C7.9 Three distinct notifications already reached this invoice, most recently at 2026-12-17 07:00 IST. | Suppress under the invoice limit. | The buyer cooldown has elapsed but the lifetime invoice cap remains applicable. Verify the count against delivery records. |
| C7.10 The recorded address became unavailable at 2026-12-20 09:50 IST. | Stop the dispatch and show a contact repair action. | Do not infer a new destination from another buyer or silently switch to a different communication channel. |

#### C8 · Expired weekend pre-due

Run at 2026-12-21 09:00 IST, equivalent to 2026-12-21 03:30 UTC. Due on 21 December, the invoice is due today. A Saturday pre-due slot arrived on the due date. Expire this slot even though the office is open.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C8.1 Unmodified approved job | Expire the pre-due job. | Keep the inbox empty. Preserve the decision in the job history with its original planned time. |
| C8.6 The worker sees a full confirmed allocation at 2026-12-21 08:58 IST. | Cancel remaining jobs for this invoice. | The receipt time precedes this run. No contact is justified even when a worker had already leased the job. |
| C8.7 A buyer reports a quantity dispute at 2026-12-21 08:43 IST. | Freeze contact and preserve the balance. | An authorized resolution is needed. The ledger continues to show the original due date and factual aging. |
| C8.8 A partial capture changed the approved amount at 2026-12-21 08:57 IST. | Hold for a fresh review of the residual. | The old link and template values cannot be reused. A new approval must still pass calendar checks. |

#### C9 · After local midnight

Run at 2026-12-22 00:05 IST, equivalent to 2026-12-21 18:35 UTC. Due on 21 December, the invoice is one day overdue. The UTC date is still Monday. Use Tuesday for overdue status and wait for the opening hour.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C9.1 Unmodified approved job | Defer until an eligible opening. | Keep the inbox empty. Preserve the decision in the job history with its original planned time. |
| C9.3 The last buyer contact was exactly 2026-12-20 00:05 IST. | Defer until an eligible opening. | The cooldown is satisfied at equality. Any remaining block must come from another rule. |
| C9.4 A promise covers the whole of 22 December. | Suppress contact through local midnight. Recalculate future eligibility. | The earliest calendar day after that promise starts at 2026-12-23 00:00 IST. Office hours still apply. |
| C9.5 Permission was withdrawn at 2026-12-22 00:04 IST while the previous approval remained visible. | Block delivery and invalidate the stale approval. | Retain the effective withdrawal time. A later clock advance alone cannot restore permission. |

#### C10 · Midday final reminder

Run at 2026-12-23 12:30 IST, equivalent to 2026-12-23 07:00 UTC. Due on 18 December, the invoice is 5 days overdue. The fifth overdue day has arrived. A successful contact here exhausts the standard schedule.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C10.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C10.2 A different invoice for this buyer was contacted at 2026-12-21 12:31 IST. | No delivery. The 48-hour boundary is 2026-12-23 12:31 IST. | Recheck the calendar and slot validity after the remaining minute. Never bypass the limit by switching invoices. |
| C10.10 The recorded address became unavailable at 2026-12-23 12:20 IST. | Stop the dispatch and show a contact repair action. | Do not infer a new destination from another buyer or silently switch to a different communication channel. |

#### C11 · Rolled pre-due retry

Run at 2026-12-24 15:45 IST, equivalent to 2026-12-24 10:15 UTC. Due on 25 December, the invoice is one day before due. An approved retry from yesterday remains relevant. Recompute its wording for tomorrow rather than two days ahead.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C11.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C11.7 A buyer reports a quantity dispute at 2026-12-24 15:28 IST. | Freeze contact and preserve the balance. | An authorized resolution is needed. The ledger continues to show the original due date and factual aging. |
| C11.8 A partial capture changed the approved amount at 2026-12-24 15:42 IST. | Hold for a fresh review of the residual. | The old link and template values cannot be reused. A new approval must still pass calendar checks. |
| C11.9 Three distinct notifications already reached this invoice, most recently at 2026-12-21 12:45 IST. | Suppress under the invoice limit. | The buyer cooldown has elapsed but the lifetime invoice cap remains applicable. Verify the count against delivery records. |

#### C12 · Ordinary configured Friday

Run at 2026-12-25 11:00 IST, equivalent to 2026-12-25 05:30 UTC. Due on 20 December, the invoice is 5 days overdue. The test calendar contains no holiday overrides. Do not infer closures from the host machine locale.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C12.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C12.4 A promise covers the whole of 25 December. | Suppress contact through local midnight. Recalculate future eligibility. | The earliest calendar day after that promise starts at 2026-12-26 00:00 IST. Office hours still apply. |
| C12.5 Permission was withdrawn at 2026-12-25 10:59 IST while the previous approval remained visible. | Block delivery and invalidate the stale approval. | Retain the effective withdrawal time. A later clock advance alone cannot restore permission. |
| C12.6 The worker sees a full confirmed allocation at 2026-12-25 10:58 IST. | Cancel remaining jobs for this invoice. | The receipt time precedes this run. No contact is justified even when a worker had already leased the job. |

#### C13 · Monday weekend recovery

Run at 2026-12-28 09:00 IST, equivalent to 2026-12-28 03:30 UTC. Due on 25 December, the invoice is 3 days overdue. The first overdue slot fell on Saturday. Deliver at most one current reminder using the actual three-day delay.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C13.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C13.2 A different invoice for this buyer was contacted at 2026-12-26 09:01 IST. | No delivery. The 48-hour boundary is 2026-12-28 09:01 IST. | Recheck the calendar and slot validity after the remaining minute. Never bypass the limit by switching invoices. |
| C13.3 The last buyer contact was exactly 2026-12-26 09:00 IST. | Capture one approved reminder. | The cooldown is satisfied at equality. Any remaining block must come from another rule. |

#### C14 · Year-end pre-due

Run at 2026-12-29 10:00 IST, equivalent to 2026-12-29 04:30 UTC. Due on 31 December, the invoice is 2 days before due. Keep the due date in December even when the next scheduled overdue job lands in January.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C14.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C14.8 A partial capture changed the approved amount at 2026-12-29 09:57 IST. | Hold for a fresh review of the residual. | The old link and template values cannot be reused. A new approval must still pass calendar checks. |
| C14.9 Three distinct notifications already reached this invoice, most recently at 2026-12-26 07:00 IST. | Suppress under the invoice limit. | The buyer cooldown has elapsed but the lifetime invoice cap remains applicable. Verify the count against delivery records. |
| C14.10 The recorded address became unavailable at 2026-12-29 09:50 IST. | Stop the dispatch and show a contact repair action. | Do not infer a new destination from another buyer or silently switch to a different communication channel. |

#### C15 · Near the end of the month

Run at 2026-12-30 16:30 IST, equivalent to 2026-12-30 11:00 UTC. Due on 29 December, the invoice is one day overdue. Compute one overdue day from local dates. Avoid calculating calendar distance from elapsed hours.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C15.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C15.5 Permission was withdrawn at 2026-12-30 16:29 IST while the previous approval remained visible. | Block delivery and invalidate the stale approval. | Retain the effective withdrawal time. A later clock advance alone cannot restore permission. |
| C15.6 The worker sees a full confirmed allocation at 2026-12-30 16:28 IST. | Cancel remaining jobs for this invoice. | The receipt time precedes this run. No contact is justified even when a worker had already leased the job. |
| C15.7 A buyer reports a quantity dispute at 2026-12-30 16:13 IST. | Freeze contact and preserve the balance. | An authorized resolution is needed. The ledger continues to show the original due date and factual aging. |

#### C16 · Last minute of the year-end window

Run at 2026-12-31 17:59 IST, equivalent to 2026-12-31 12:29 UTC. Due on 26 December, the invoice is 5 days overdue. A retry after close crosses a month and year. Respect the configured business calendar on the next check.

| Change to this fixture | Decision at the stated instant | Diagnostic expectation |
|---|---|---|
| C16.1 Unmodified approved job | Capture one approved reminder. | The captured copy uses the current local date and the latest verified outstanding amount. |
| C16.2 A different invoice for this buyer was contacted at 2026-12-29 18:00 IST. | No delivery. The 48-hour boundary is 2026-12-31 18:00 IST. | Recheck the calendar and slot validity after the remaining minute. Never bypass the limit by switching invoices. |
| C16.3 The last buyer contact was exactly 2026-12-29 17:59 IST. | Capture one approved reminder. | The cooldown is satisfied at equality. Any remaining block must come from another rule. |
| C16.4 A promise covers the whole of 31 December. | Suppress contact through local midnight. Recalculate future eligibility. | The earliest calendar day after that promise starts at 2027-01-01 00:00 IST. Office hours still apply. |

### D · Independent prediction and evaluation checks

Test the history features independently from learned model weights. Use a controlled training prevalence of 0.30 and a support weight of five for these fixtures. The smoothed share is (late count + 1.5) divided by (matured count + 5). In the full build, replace the toy prevalence with the value learned from the training partition and keep the prior version alongside the artifact. The recent window is the most recent three eligible outcomes, or all available when fewer exist. Order by due date and break ties deterministically. These inputs test data preparation. No row dictates the probability a fitted model must predict.

Each sequence is chronological. L means a positive remaining balance after due day, T means a fully settled balance by that boundary. A dash denotes empty history. For each variation start with the original sequence again. Add a new latest outcome only when it is eligible strictly before the feature cutoff. Display the fraction alongside the smoothed input in developer evidence. Limit the user-facing language to defensible counts. Allow a tolerance of 0.000001 against the rounded shares below.

#### D1 · 0 prior outcomes with 0 late

Start with an empty history. Keep the default view in limited-history mode. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D1.1 Original observation at invoice issue | — | Unavailable | None | 0.300000 | Limited history, manual review |
| D1.5 The oldest prior record is excluded for a coverage gap | — | Unavailable | None | 0.300000 | Limited history, manual review |
| D1.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | TT | 0 / 2 | 0 of 2 | 0.214286 | Limited history, manual review |

#### D2 · 1 prior outcome with 0 late

Start with T. Keep the default view in limited-history mode. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D2.1 Original observation at invoice issue | T | 0 / 1 | 0 of 1 | 0.250000 | Limited history, manual review |
| D2.2 A timely payment is recorded exactly at the end of an earlier due day | TT | 0 / 2 | 0 of 2 | 0.214286 | Limited history, manual review |
| D2.3 One paisa remained after an earlier due day although paid the following morning | TL | 1 / 2 | 1 of 2 | 0.357143 | Limited history, manual review |

#### D3 · 1 prior outcome with 1 late

Start with L. Keep the default view in limited-history mode. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D3.1 Original observation at invoice issue | L | 1 / 1 | 1 of 1 | 0.416667 | Limited history, manual review |
| D3.7 An earlier late record and then a timely record mature before the new snapshot | LLT | 2 / 3 | 2 of 3 | 0.437500 | Explain 2 late out of 3 prior invoices |
| D3.8 Two additional late outcomes mature in the opposite test portfolio | LLL | 3 / 3 | 3 of 3 | 0.562500 | Explain 3 late out of 3 prior invoices |

#### D4 · 2 prior outcomes with 0 late

Start with TT. Keep the default view in limited-history mode. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D4.1 Original observation at invoice issue | TT | 0 / 2 | 0 of 2 | 0.214286 | Limited history, manual review |
| D4.4 A later settlement on the target invoice arrives after scoring | TT | 0 / 2 | 0 of 2 | 0.214286 | Limited history, manual review |
| D4.5 The oldest prior record is excluded for a coverage gap | T | 0 / 1 | 0 of 1 | 0.250000 | Limited history, manual review |

#### D5 · 2 prior outcomes with 1 late

Start with LT. Keep the default view in limited-history mode. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D5.1 Original observation at invoice issue | LT | 1 / 2 | 1 of 2 | 0.357143 | Limited history, manual review |
| D5.2 A timely payment is recorded exactly at the end of an earlier due day | LTT | 1 / 3 | 1 of 3 | 0.312500 | Explain 1 late out of 3 prior invoices |

#### D6 · 2 prior outcomes with 2 late

Start with LL. Keep the default view in limited-history mode. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D6.1 Original observation at invoice issue | LL | 2 / 2 | 2 of 2 | 0.500000 | Limited history, manual review |
| D6.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | TTLL | 2 / 4 | 2 of 3 | 0.388889 | Explain 2 late out of 4 prior invoices |
| D6.7 An earlier late record and then a timely record mature before the new snapshot | LLLT | 3 / 4 | 2 of 3 | 0.500000 | Explain 3 late out of 4 prior invoices |

#### D7 · 3 prior outcomes with 0 late

Start with TTT. A supported history exists. Still require a valid model artifact before presenting a forecast. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D7.1 Original observation at invoice issue | TTT | 0 / 3 | 0 of 3 | 0.187500 | Explain 0 late out of 3 prior invoices |
| D7.3 One paisa remained after an earlier due day although paid the following morning | TTTL | 1 / 4 | 1 of 3 | 0.277778 | Explain 1 late out of 4 prior invoices |
| D7.4 A later settlement on the target invoice arrives after scoring | TTT | 0 / 3 | 0 of 3 | 0.187500 | Explain 0 late out of 3 prior invoices |

#### D8 · 3 prior outcomes with 3 late

Start with LLL. A supported history exists. Still require a valid model artifact before presenting a forecast. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D8.1 Original observation at invoice issue | LLL | 3 / 3 | 3 of 3 | 0.562500 | Explain 3 late out of 3 prior invoices |
| D8.8 Two additional late outcomes mature in the opposite test portfolio | LLLLL | 5 / 5 | 3 of 3 | 0.650000 | Explain 5 late out of 5 prior invoices |

#### D9 · 3 prior outcomes with 1 late

Start with LTT. A supported history exists. Still require a valid model artifact before presenting a forecast. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D9.1 Original observation at invoice issue | LTT | 1 / 3 | 1 of 3 | 0.312500 | Explain 1 late out of 3 prior invoices |
| D9.5 The oldest prior record is excluded for a coverage gap | TT | 0 / 2 | 0 of 2 | 0.214286 | Limited history, manual review |
| D9.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | TTLTT | 1 / 5 | 1 of 3 | 0.250000 | Explain 1 late out of 5 prior invoices |

#### D10 · 3 prior outcomes with 1 late

Start with TTL. A supported history exists. Still require a valid model artifact before presenting a forecast. The recent window covers all available observations.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D10.1 Original observation at invoice issue | TTL | 1 / 3 | 1 of 3 | 0.312500 | Explain 1 late out of 3 prior invoices |
| D10.2 A timely payment is recorded exactly at the end of an earlier due day | TTLT | 1 / 4 | 1 of 3 | 0.277778 | Explain 1 late out of 4 prior invoices |
| D10.3 One paisa remained after an earlier due day although paid the following morning | TTLL | 2 / 4 | 2 of 3 | 0.388889 | Explain 2 late out of 4 prior invoices |

#### D11 · 4 prior outcomes with 2 late

Start with LTLT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D11.1 Original observation at invoice issue | LTLT | 2 / 4 | 1 of 3 | 0.388889 | Explain 2 late out of 4 prior invoices |
| D11.7 An earlier late record and then a timely record mature before the new snapshot | LTLTLT | 3 / 6 | 1 of 3 | 0.409091 | Explain 3 late out of 6 prior invoices |
| D11.8 Two additional late outcomes mature in the opposite test portfolio | LTLTLL | 4 / 6 | 2 of 3 | 0.500000 | Explain 4 late out of 6 prior invoices |

#### D12 · 4 prior outcomes with 2 late

Start with TTLL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D12.1 Original observation at invoice issue | TTLL | 2 / 4 | 2 of 3 | 0.388889 | Explain 2 late out of 4 prior invoices |
| D12.4 A later settlement on the target invoice arrives after scoring | TTLL | 2 / 4 | 2 of 3 | 0.388889 | Explain 2 late out of 4 prior invoices |
| D12.5 The oldest prior record is excluded for a coverage gap | TLL | 2 / 3 | 2 of 3 | 0.437500 | Explain 2 late out of 3 prior invoices |

#### D13 · 5 prior outcomes with 3 late

Start with LLTTL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D13.1 Original observation at invoice issue | LLTTL | 3 / 5 | 1 of 3 | 0.450000 | Explain 3 late out of 5 prior invoices |
| D13.2 A timely payment is recorded exactly at the end of an earlier due day | LLTTLT | 3 / 6 | 1 of 3 | 0.409091 | Explain 3 late out of 6 prior invoices |

#### D14 · 5 prior outcomes with 2 late

Start with TTTLL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D14.1 Original observation at invoice issue | TTTLL | 2 / 5 | 2 of 3 | 0.350000 | Explain 2 late out of 5 prior invoices |
| D14.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | TTTTTLL | 2 / 7 | 2 of 3 | 0.291667 | Explain 2 late out of 7 prior invoices |
| D14.7 An earlier late record and then a timely record mature before the new snapshot | TTTLLLT | 3 / 7 | 2 of 3 | 0.375000 | Explain 3 late out of 7 prior invoices |

#### D15 · 6 prior outcomes with 4 late

Start with LLTTLL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D15.1 Original observation at invoice issue | LLTTLL | 4 / 6 | 2 of 3 | 0.500000 | Explain 4 late out of 6 prior invoices |
| D15.3 One paisa remained after an earlier due day although paid the following morning | LLTTLLL | 5 / 7 | 3 of 3 | 0.541667 | Explain 5 late out of 7 prior invoices |
| D15.4 A later settlement on the target invoice arrives after scoring | LLTTLL | 4 / 6 | 2 of 3 | 0.500000 | Explain 4 late out of 6 prior invoices |

#### D16 · 6 prior outcomes with 4 late

Start with LLLLTT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D16.1 Original observation at invoice issue | LLLLTT | 4 / 6 | 1 of 3 | 0.500000 | Explain 4 late out of 6 prior invoices |
| D16.8 Two additional late outcomes mature in the opposite test portfolio | LLLLTTLL | 6 / 8 | 2 of 3 | 0.576923 | Explain 6 late out of 8 prior invoices |

#### D17 · 6 prior outcomes with 4 late

Start with TTLLLL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D17.1 Original observation at invoice issue | TTLLLL | 4 / 6 | 3 of 3 | 0.500000 | Explain 4 late out of 6 prior invoices |
| D17.5 The oldest prior record is excluded for a coverage gap | TLLLL | 4 / 5 | 3 of 3 | 0.550000 | Explain 4 late out of 5 prior invoices |
| D17.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | TTTTLLLL | 4 / 8 | 3 of 3 | 0.423077 | Explain 4 late out of 8 prior invoices |

#### D18 · 7 prior outcomes with 4 late

Start with LTLTLTL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D18.1 Original observation at invoice issue | LTLTLTL | 4 / 7 | 2 of 3 | 0.458333 | Explain 4 late out of 7 prior invoices |
| D18.2 A timely payment is recorded exactly at the end of an earlier due day | LTLTLTLT | 4 / 8 | 1 of 3 | 0.423077 | Explain 4 late out of 8 prior invoices |
| D18.3 One paisa remained after an earlier due day although paid the following morning | LTLTLTLL | 5 / 8 | 2 of 3 | 0.500000 | Explain 5 late out of 8 prior invoices |

#### D19 · 8 prior outcomes with 1 late

Start with TTTTTTTL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D19.1 Original observation at invoice issue | TTTTTTTL | 1 / 8 | 1 of 3 | 0.192308 | Explain 1 late out of 8 prior invoices |
| D19.7 An earlier late record and then a timely record mature before the new snapshot | TTTTTTTLLT | 2 / 10 | 2 of 3 | 0.233333 | Explain 2 late out of 10 prior invoices |
| D19.8 Two additional late outcomes mature in the opposite test portfolio | TTTTTTTLLL | 3 / 10 | 3 of 3 | 0.300000 | Explain 3 late out of 10 prior invoices |

#### D20 · 8 prior outcomes with 7 late

Start with LLLLLLLT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D20.1 Original observation at invoice issue | LLLLLLLT | 7 / 8 | 2 of 3 | 0.653846 | Explain 7 late out of 8 prior invoices |
| D20.4 A later settlement on the target invoice arrives after scoring | LLLLLLLT | 7 / 8 | 2 of 3 | 0.653846 | Explain 7 late out of 8 prior invoices |
| D20.5 The oldest prior record is excluded for a coverage gap | LLLLLLT | 6 / 7 | 2 of 3 | 0.625000 | Explain 6 late out of 7 prior invoices |

#### D21 · 9 prior outcomes with 4 late

Start with TLLTTLLTT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D21.1 Original observation at invoice issue | TLLTTLLTT | 4 / 9 | 1 of 3 | 0.392857 | Explain 4 late out of 9 prior invoices |
| D21.2 A timely payment is recorded exactly at the end of an earlier due day | TLLTTLLTTT | 4 / 10 | 0 of 3 | 0.366667 | Explain 4 late out of 10 prior invoices |

#### D22 · 10 prior outcomes with 4 late

Start with TTTLLLLTTT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D22.1 Original observation at invoice issue | TTTLLLLTTT | 4 / 10 | 0 of 3 | 0.366667 | Explain 4 late out of 10 prior invoices |
| D22.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | TTTTTLLLLTTT | 4 / 12 | 0 of 3 | 0.323529 | Explain 4 late out of 12 prior invoices |
| D22.7 An earlier late record and then a timely record mature before the new snapshot | TTTLLLLTTTLT | 5 / 12 | 1 of 3 | 0.382353 | Explain 5 late out of 12 prior invoices |

#### D23 · 12 prior outcomes with 6 late

Start with LLTTLLTTLLTT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D23.1 Original observation at invoice issue | LLTTLLTTLLTT | 6 / 12 | 1 of 3 | 0.441176 | Explain 6 late out of 12 prior invoices |
| D23.3 One paisa remained after an earlier due day although paid the following morning | LLTTLLTTLLTTL | 7 / 13 | 1 of 3 | 0.472222 | Explain 7 late out of 13 prior invoices |
| D23.4 A later settlement on the target invoice arrives after scoring | LLTTLLTTLLTT | 6 / 12 | 1 of 3 | 0.441176 | Explain 6 late out of 12 prior invoices |

#### D24 · 16 prior outcomes with 8 late

Start with LLLLTTTTLLLLTTTT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D24.1 Original observation at invoice issue | LLLLTTTTLLLLTTTT | 8 / 16 | 0 of 3 | 0.452381 | Explain 8 late out of 16 prior invoices |
| D24.8 Two additional late outcomes mature in the opposite test portfolio | LLLLTTTTLLLLTTTTLL | 10 / 18 | 2 of 3 | 0.500000 | Explain 10 late out of 18 prior invoices |

#### D25 · 20 prior outcomes with 2 late

Start with TTTTTTTTTTTTTTTTTTLL. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D25.1 Original observation at invoice issue | TTTTTTTTTTTTTTTTTTLL | 2 / 20 | 2 of 3 | 0.140000 | Explain 2 late out of 20 prior invoices |
| D25.5 The oldest prior record is excluded for a coverage gap | TTTTTTTTTTTTTTTTTLL | 2 / 19 | 2 of 3 | 0.145833 | Explain 2 late out of 19 prior invoices |
| D25.6 A newly loaded earlier month contributes two timely records before the sequence in a separate reconstruction | TTTTTTTTTTTTTTTTTTTTLL | 2 / 22 | 2 of 3 | 0.129630 | Explain 2 late out of 22 prior invoices |

#### D26 · 24 prior outcomes with 12 late

Start with LLTTLLTTLLTTLLTTLLTTLLTT. A supported history exists. Still require a valid model artifact before presenting a forecast. Check the short window independently of the full history.

| Independent variation | Eligible outcomes | Late share | Recent late count | Smoothed input | Expected presentation |
|---|---|---|---|---|---|
| D26.1 Original observation at invoice issue | LLTTLLTTLLTTLLTTLLTTLLTT | 12 / 24 | 1 of 3 | 0.465517 | Explain 12 late out of 24 prior invoices |
| D26.2 A timely payment is recorded exactly at the end of an earlier due day | LLTTLLTTLLTTLLTTLLTTLLTTT | 12 / 25 | 0 of 3 | 0.450000 | Explain 12 late out of 25 prior invoices |
| D26.3 One paisa remained after an earlier due day although paid the following morning | LLTTLLTTLLTTLLTTLLTTLLTTL | 13 / 25 | 1 of 3 | 0.483333 | Explain 13 late out of 25 prior invoices |

### E · Small benchmark with known answers

This synthetic benchmark checks evaluation code, separate from model performance claims. Use the named probabilities as supplied inputs. Positive labels mean late. Rank from largest score to smallest and break tied scores by ascending reference for capacity-limited review. For a threshold rule include every item at equality. Evaluate Brier loss using probabilities before display rounding. Use average precision with equal-score groups handled together. In charts make the final reliability bin inclusive at one. Keep missing-class metrics explicitly unavailable whenever the denominator is undefined.

#### E1 · A strong ranking with a false positive near the top

Use references 01 through 10 in order. The scores are 0.92, 0.81, 0.74, 0.63, 0.54, 0.46, 0.31, 0.25, 0.14, 0.05. The corresponding binary outcomes are 1, 1, 0, 1, 0, 1, 0, 0, 0, 0. The observed late fraction is 4/10 and the mean squared probability error is 0.14909. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.25000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 1 | 0 | 3 | 6 | 1.0000 | 0.2500 |
| First 3 by rank | 3 | 2 | 1 | 2 | 5 | 0.6667 | 0.5000 |
| First 5 by rank | 5 | 3 | 2 | 1 | 4 | 0.6000 | 0.7500 |
| First 8 by rank | 8 | 4 | 4 | 0 | 2 | 0.5000 | 1.0000 |
| Score at least 0.3 | 7 | 4 | 3 | 0 | 3 | 0.5714 | 1.0000 |
| Score at least 0.5 | 5 | 3 | 2 | 1 | 4 | 0.6000 | 0.7500 |
| Score at least 0.65 | 3 | 2 | 1 | 2 | 5 | 0.6667 | 0.5000 |
| Score at least 0.8 | 2 | 2 | 0 | 2 | 6 | 1.0000 | 0.5000 |

- In bin 1 of five equal-width bins, 2 observations have a mean estimate of 0.0950 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 2 of five equal-width bins, 2 observations have a mean estimate of 0.2800 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 3 of five equal-width bins, 2 observations have a mean estimate of 0.5000 and an observed rate of 0.5000. Keep this count visible beside the plotted point.
- In bin 4 of five equal-width bins, 2 observations have a mean estimate of 0.6850 and an observed rate of 0.5000. Keep this count visible beside the plotted point.
- In bin 5 of five equal-width bins, 2 observations have a mean estimate of 0.8650 and an observed rate of 1.0000. Keep this count visible beside the plotted point.

#### E2 · Ties across the review budget

Use references 01 through 10 in order. The scores are 0.80, 0.80, 0.65, 0.65, 0.65, 0.43, 0.40, 0.30, 0.30, 0.10. The corresponding binary outcomes are 1, 0, 1, 0, 1, 1, 0, 1, 0, 0. The observed late fraction is 5/10 and the mean squared probability error is 0.24224. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.29000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 1 | 0 | 4 | 5 | 1.0000 | 0.2000 |
| First 3 by rank | 3 | 2 | 1 | 3 | 4 | 0.6667 | 0.4000 |
| First 5 by rank | 5 | 3 | 2 | 2 | 3 | 0.6000 | 0.6000 |
| First 8 by rank | 8 | 5 | 3 | 0 | 2 | 0.6250 | 1.0000 |
| Score at least 0.3 | 9 | 5 | 4 | 0 | 1 | 0.5556 | 1.0000 |
| Score at least 0.5 | 5 | 3 | 2 | 2 | 3 | 0.6000 | 0.6000 |
| Score at least 0.65 | 5 | 3 | 2 | 2 | 3 | 0.6000 | 0.6000 |
| Score at least 0.8 | 2 | 1 | 1 | 4 | 4 | 0.5000 | 0.2000 |

- In bin 1 of five equal-width bins, one observation has a mean estimate of 0.1000 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 2 of five equal-width bins, 2 observations have a mean estimate of 0.3000 and an observed rate of 0.5000. Keep this count visible beside the plotted point.
- In bin 3 of five equal-width bins, 2 observations have a mean estimate of 0.4150 and an observed rate of 0.5000. Keep this count visible beside the plotted point.
- In bin 4 of five equal-width bins, 3 observations have a mean estimate of 0.6500 and an observed rate of 0.6667. Keep this count visible beside the plotted point.
- In bin 5 of five equal-width bins, 2 observations have a mean estimate of 0.8000 and an observed rate of 0.5000. Keep this count visible beside the plotted point.

#### E3 · A cluster close to the decision boundary

Use references 01 through 10 in order. The scores are 0.51, 0.51, 0.50, 0.50, 0.50, 0.49, 0.49, 0.48, 0.47, 0.46. The corresponding binary outcomes are 1, 0, 0, 1, 1, 0, 0, 1, 0, 1. The observed late fraction is 5/10 and the mean squared probability error is 0.25133. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.29000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 1 | 0 | 4 | 5 | 1.0000 | 0.2000 |
| First 3 by rank | 3 | 1 | 2 | 4 | 3 | 0.3333 | 0.2000 |
| First 5 by rank | 5 | 3 | 2 | 2 | 3 | 0.6000 | 0.6000 |
| First 8 by rank | 8 | 4 | 4 | 1 | 1 | 0.5000 | 0.8000 |
| Score at least 0.3 | 10 | 5 | 5 | 0 | 0 | 0.5000 | 1.0000 |
| Score at least 0.5 | 5 | 3 | 2 | 2 | 3 | 0.6000 | 0.6000 |
| Score at least 0.65 | 0 | 0 | 0 | 5 | 5 | Unavailable | 0.0000 |
| Score at least 0.8 | 0 | 0 | 0 | 5 | 5 | Unavailable | 0.0000 |

- In bin 3 of five equal-width bins, 10 observations have a mean estimate of 0.4910 and an observed rate of 0.5000. Keep this count visible beside the plotted point.

#### E4 · Overconfident errors at both endpoints

Use references 01 through 10 in order. The scores are 1.00, 0.95, 0.90, 0.75, 0.65, 0.45, 0.30, 0.18, 0.05, 0.00. The corresponding binary outcomes are 0, 1, 1, 1, 1, 0, 0, 1, 0, 1. The observed late fraction is 6/10 and the mean squared probability error is 0.31649. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.33000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 0 | 1 | 6 | 3 | 0.0000 | 0.0000 |
| First 3 by rank | 3 | 2 | 1 | 4 | 3 | 0.6667 | 0.3333 |
| First 5 by rank | 5 | 4 | 1 | 2 | 3 | 0.8000 | 0.6667 |
| First 8 by rank | 8 | 5 | 3 | 1 | 1 | 0.6250 | 0.8333 |
| Score at least 0.3 | 7 | 4 | 3 | 2 | 1 | 0.5714 | 0.6667 |
| Score at least 0.5 | 5 | 4 | 1 | 2 | 3 | 0.8000 | 0.6667 |
| Score at least 0.65 | 5 | 4 | 1 | 2 | 3 | 0.8000 | 0.6667 |
| Score at least 0.8 | 3 | 2 | 1 | 4 | 3 | 0.6667 | 0.3333 |

- In bin 1 of five equal-width bins, 3 observations have a mean estimate of 0.0767 and an observed rate of 0.6667. Keep this count visible beside the plotted point.
- In bin 2 of five equal-width bins, one observation has a mean estimate of 0.3000 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 3 of five equal-width bins, one observation has a mean estimate of 0.4500 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 4 of five equal-width bins, 2 observations have a mean estimate of 0.7000 and an observed rate of 1.0000. Keep this count visible beside the plotted point.
- In bin 5 of five equal-width bins, 3 observations have a mean estimate of 0.9500 and an observed rate of 0.6667. Keep this count visible beside the plotted point.

#### E5 · A constant prevalence forecast

Use references 01 through 10 in order. The scores are 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30, 0.30. The corresponding binary outcomes are 0, 1, 0, 0, 0, 1, 0, 0, 1, 0. The observed late fraction is 3/10 and the mean squared probability error is 0.21000. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.21000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 0 | 1 | 3 | 6 | 0.0000 | 0.0000 |
| First 3 by rank | 3 | 1 | 2 | 2 | 5 | 0.3333 | 0.3333 |
| First 5 by rank | 5 | 1 | 4 | 2 | 3 | 0.2000 | 0.3333 |
| First 8 by rank | 8 | 2 | 6 | 1 | 1 | 0.2500 | 0.6667 |
| Score at least 0.3 | 10 | 3 | 7 | 0 | 0 | 0.3000 | 1.0000 |
| Score at least 0.5 | 0 | 0 | 0 | 3 | 7 | Unavailable | 0.0000 |
| Score at least 0.65 | 0 | 0 | 0 | 3 | 7 | Unavailable | 0.0000 |
| Score at least 0.8 | 0 | 0 | 0 | 3 | 7 | Unavailable | 0.0000 |

- In bin 2 of five equal-width bins, 10 observations have a mean estimate of 0.3000 and an observed rate of 0.3000. Keep this count visible beside the plotted point.

#### E6 · Heavy overprediction with one late invoice

Use references 01 through 10 in order. The scores are 0.99, 0.91, 0.86, 0.77, 0.70, 0.63, 0.58, 0.52, 0.51, 0.50. The corresponding binary outcomes are 0, 0, 1, 0, 0, 0, 0, 0, 0, 0. The observed late fraction is 1/10 and the mean squared probability error is 0.44245. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.13000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 0 | 1 | 1 | 8 | 0.0000 | 0.0000 |
| First 3 by rank | 3 | 1 | 2 | 0 | 7 | 0.3333 | 1.0000 |
| First 5 by rank | 5 | 1 | 4 | 0 | 5 | 0.2000 | 1.0000 |
| First 8 by rank | 8 | 1 | 7 | 0 | 2 | 0.1250 | 1.0000 |
| Score at least 0.3 | 10 | 1 | 9 | 0 | 0 | 0.1000 | 1.0000 |
| Score at least 0.5 | 10 | 1 | 9 | 0 | 0 | 0.1000 | 1.0000 |
| Score at least 0.65 | 5 | 1 | 4 | 0 | 5 | 0.2000 | 1.0000 |
| Score at least 0.8 | 3 | 1 | 2 | 0 | 7 | 0.3333 | 1.0000 |

- In bin 3 of five equal-width bins, 4 observations have a mean estimate of 0.5275 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 4 of five equal-width bins, 3 observations have a mean estimate of 0.7000 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 5 of five equal-width bins, 3 observations have a mean estimate of 0.9200 and an observed rate of 0.3333. Keep this count visible beside the plotted point.

#### E7 · Underprediction in a difficult cohort

Use references 01 through 10 in order. The scores are 0.49, 0.48, 0.41, 0.33, 0.30, 0.25, 0.23, 0.19, 0.14, 0.02. The corresponding binary outcomes are 1, 1, 1, 1, 0, 1, 1, 1, 0, 1. The observed late fraction is 8/10 and the mean squared probability error is 0.42090. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.41000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 1 | 0 | 7 | 2 | 1.0000 | 0.1250 |
| First 3 by rank | 3 | 3 | 0 | 5 | 2 | 1.0000 | 0.3750 |
| First 5 by rank | 5 | 4 | 1 | 4 | 1 | 0.8000 | 0.5000 |
| First 8 by rank | 8 | 7 | 1 | 1 | 1 | 0.8750 | 0.8750 |
| Score at least 0.3 | 5 | 4 | 1 | 4 | 1 | 0.8000 | 0.5000 |
| Score at least 0.5 | 0 | 0 | 0 | 8 | 2 | Unavailable | 0.0000 |
| Score at least 0.65 | 0 | 0 | 0 | 8 | 2 | Unavailable | 0.0000 |
| Score at least 0.8 | 0 | 0 | 0 | 8 | 2 | Unavailable | 0.0000 |

- In bin 1 of five equal-width bins, 3 observations have a mean estimate of 0.1167 and an observed rate of 0.6667. Keep this count visible beside the plotted point.
- In bin 2 of five equal-width bins, 4 observations have a mean estimate of 0.2775 and an observed rate of 0.7500. Keep this count visible beside the plotted point.
- In bin 3 of five equal-width bins, 3 observations have a mean estimate of 0.4600 and an observed rate of 1.0000. Keep this count visible beside the plotted point.

#### E8 · No late labels in this slice

Use references 01 through 10 in order. The scores are 0.89, 0.73, 0.61, 0.55, 0.42, 0.34, 0.31, 0.27, 0.18, 0.08. The corresponding binary outcomes are 0, 0, 0, 0, 0, 0, 0, 0, 0, 0. The observed late fraction is 0/10 and the mean squared probability error is 0.24994. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.09000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 0 | 1 | 0 | 9 | 0.0000 | Unavailable |
| First 3 by rank | 3 | 0 | 3 | 0 | 7 | 0.0000 | Unavailable |
| First 5 by rank | 5 | 0 | 5 | 0 | 5 | 0.0000 | Unavailable |
| First 8 by rank | 8 | 0 | 8 | 0 | 2 | 0.0000 | Unavailable |
| Score at least 0.3 | 7 | 0 | 7 | 0 | 3 | 0.0000 | Unavailable |
| Score at least 0.5 | 4 | 0 | 4 | 0 | 6 | 0.0000 | Unavailable |
| Score at least 0.65 | 2 | 0 | 2 | 0 | 8 | 0.0000 | Unavailable |
| Score at least 0.8 | 1 | 0 | 1 | 0 | 9 | 0.0000 | Unavailable |

- In bin 1 of five equal-width bins, 2 observations have a mean estimate of 0.1300 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 2 of five equal-width bins, 3 observations have a mean estimate of 0.3067 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 3 of five equal-width bins, 2 observations have a mean estimate of 0.4850 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 4 of five equal-width bins, 2 observations have a mean estimate of 0.6700 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 5 of five equal-width bins, one observation has a mean estimate of 0.8900 and an observed rate of 0.0000. Keep this count visible beside the plotted point.

#### E9 · Every invoice settled late

Use references 01 through 10 in order. The scores are 0.90, 0.80, 0.70, 0.60, 0.50, 0.40, 0.30, 0.20, 0.10, 0.00. The corresponding binary outcomes are 1, 1, 1, 1, 1, 1, 1, 1, 1, 1. The observed late fraction is 10/10 and the mean squared probability error is 0.38500. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.49000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 1 | 0 | 9 | 0 | 1.0000 | 0.1000 |
| First 3 by rank | 3 | 3 | 0 | 7 | 0 | 1.0000 | 0.3000 |
| First 5 by rank | 5 | 5 | 0 | 5 | 0 | 1.0000 | 0.5000 |
| First 8 by rank | 8 | 8 | 0 | 2 | 0 | 1.0000 | 0.8000 |
| Score at least 0.3 | 7 | 7 | 0 | 3 | 0 | 1.0000 | 0.7000 |
| Score at least 0.5 | 5 | 5 | 0 | 5 | 0 | 1.0000 | 0.5000 |
| Score at least 0.65 | 3 | 3 | 0 | 7 | 0 | 1.0000 | 0.3000 |
| Score at least 0.8 | 2 | 2 | 0 | 8 | 0 | 1.0000 | 0.2000 |

- In bin 1 of five equal-width bins, 2 observations have a mean estimate of 0.0500 and an observed rate of 1.0000. Keep this count visible beside the plotted point.
- In bin 2 of five equal-width bins, 2 observations have a mean estimate of 0.2500 and an observed rate of 1.0000. Keep this count visible beside the plotted point.
- In bin 3 of five equal-width bins, 2 observations have a mean estimate of 0.4500 and an observed rate of 1.0000. Keep this count visible beside the plotted point.
- In bin 4 of five equal-width bins, 2 observations have a mean estimate of 0.6500 and an observed rate of 1.0000. Keep this count visible beside the plotted point.
- In bin 5 of five equal-width bins, 2 observations have a mean estimate of 0.8500 and an observed rate of 1.0000. Keep this count visible beside the plotted point.

#### E10 · Perfect ordering with imperfect probability estimates

Use references 01 through 10 in order. The scores are 0.95, 0.85, 0.75, 0.65, 0.55, 0.45, 0.35, 0.25, 0.15, 0.05. The corresponding binary outcomes are 1, 1, 1, 1, 1, 0, 0, 0, 0, 0. The observed late fraction is 5/10 and the mean squared probability error is 0.08250. Compare a constant 0.30 forecast on the same rows, whose Brier loss is 0.29000. Lower loss is preferable.

| Decision | Reviewed | True positives | False positives | Missed late | True negatives | Precision | Recall |
|---|---|---|---|---|---|---|---|
| First 1 by rank | 1 | 1 | 0 | 4 | 5 | 1.0000 | 0.2000 |
| First 3 by rank | 3 | 3 | 0 | 2 | 5 | 1.0000 | 0.6000 |
| First 5 by rank | 5 | 5 | 0 | 0 | 5 | 1.0000 | 1.0000 |
| First 8 by rank | 8 | 5 | 3 | 0 | 2 | 0.6250 | 1.0000 |
| Score at least 0.3 | 7 | 5 | 2 | 0 | 3 | 0.7143 | 1.0000 |
| Score at least 0.5 | 5 | 5 | 0 | 0 | 5 | 1.0000 | 1.0000 |
| Score at least 0.65 | 4 | 4 | 0 | 1 | 5 | 1.0000 | 0.8000 |
| Score at least 0.8 | 2 | 2 | 0 | 3 | 5 | 1.0000 | 0.4000 |

- In bin 1 of five equal-width bins, 2 observations have a mean estimate of 0.1000 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 2 of five equal-width bins, 2 observations have a mean estimate of 0.3000 and an observed rate of 0.0000. Keep this count visible beside the plotted point.
- In bin 3 of five equal-width bins, 2 observations have a mean estimate of 0.5000 and an observed rate of 0.5000. Keep this count visible beside the plotted point.
- In bin 4 of five equal-width bins, 2 observations have a mean estimate of 0.7000 and an observed rate of 1.0000. Keep this count visible beside the plotted point.
- In bin 5 of five equal-width bins, 2 observations have a mean estimate of 0.9000 and an observed rate of 1.0000. Keep this count visible beside the plotted point.
