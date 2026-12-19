### DP-001 · Blank local database

**Arrange.** Start from a fresh clone with no optional environment values.

**Exercise.** Migrate and seed fictional Harborline data, then run the initial dashboard.

**Expected.** App loads without reaching an external payment or messaging service.

### DP-002 · Rerun seed accidentally

**Arrange.** Run the documented seed command twice against a demo tenant.

**Exercise.** Inspect invoice counts and known invoice refs after both runs.

**Expected.** Seed repeats safely or refuses clearly without duplicating business rows.

### DP-003 · Optional live flag

**Arrange.** Set an explicitly unsupported live-mode flag without credentials.

**Exercise.** Start the runtime and inspect the configuration status.

**Expected.** Startup refuses live mode clearly and offers no transition to live money.

### DP-004 · Durable restart

**Arrange.** Create one allowed reminder and stop the app process without resetting its DB.

**Exercise.** Restart and reopen the same sample invoice.

**Expected.** The scheduled job and preview history still exist once.

### DP-005 · Conflicting dependencies

**Arrange.** Run on the documented Node version and attempt install using the lockfile without lock regeneration.

**Exercise.** Run build and inspect the environment contract.

**Expected.** The lockfile stays unchanged and requirements are explicit rather than “latest always works.”

### DP-006 · Scoped duplicate identifier

**Arrange.** Create the same display invoice reference in fictional tenant A and tenant B.

**Exercise.** Query both workspaces separately.

**Expected.** Each view contains only its own amount and no linking across tenants.

### DP-007 · Invalid customer reference

**Arrange.** Prepare an invoice referencing a fictional customer in a different workspace.

**Exercise.** Commit through the domain using valid role and invalid relation.

**Expected.** The relation is rejected, no invoice is created, and no private record is disclosed.

### DP-008 · Canonical amount

**Arrange.** Import total 1250.35 INR.

**Exercise.** Display detail, queue, checkout and payment confirmation amount.

**Expected.** All surfaces render the same 125035 paise, with no floating point drift.

### DP-009 · Tiny positive amount

**Arrange.** Use amount 0.01 and a compatible sandbox adapter or explicit provider minimum.

**Exercise.** Preview and attempt checkout.

**Expected.** Ledger preserves 1 paise. Checkout either supports it or gives a clear provider minimum.

### DP-010 · Negative invoice

**Arrange.** Preview amount -700.00 in a normal invoice CSV.

**Exercise.** Inspect row errors and try clean-row-only commit.

**Expected.** That row is not inserted and error suggests correction, not a fake reversal.

### DP-011 · Huge numeric overflow

**Arrange.** Supply a digit-only amount exceeding the documented maximum.

**Exercise.** Preview and inspect redacted diagnostic reason.

**Expected.** It is rejected before arithmetic. Current balance and unrelated rows are unchanged.

### DP-012 · Scientific notation

**Arrange.** Provide amount 1e3 where decimal currency is expected.

**Exercise.** Preview field comparison.

**Expected.** Review shows invalid amount formatting rather than converting silently.

### DP-013 · Decimal rounding prohibited

**Arrange.** Provide 5.009 and one good control invoice.

**Exercise.** Preview and commit accepted rows only.

**Expected.** The invalid row is not rounded. The control keeps its exact balance.

### DP-014 · Issue date after due date

**Arrange.** Submit 2026-12-26 issue date and 2026-12-20 due date.

**Exercise.** Preview the row and preserve the date fields for edit.

**Expected.** A row-specific business error names the relevant dates without changing storage.

### DP-015 · Leap-year difference

**Arrange.** Include a valid leap day and an invalid non-leap year companion.

**Exercise.** Import via ordinary UI.

**Expected.** Only valid calendar dates are accepted.

### DP-016 · Due day still current

**Arrange.** Freeze clock at 2026-12-20 23:59 IST with a separate reference TEST-MIDNIGHT due Dec 20.

**Exercise.** Inspect list, inspector and report pre-midnight.

**Expected.** The unpaid invoice is not marked overdue until the local day rolls.

### DP-017 · Cross midnight

**Arrange.** Advance the same tenant clock from 23:59 to 00:00 at the start of Dec 21.

**Exercise.** Refresh queue using standard revalidation.

**Expected.** The unpaid invoice is now overdue. Confirmed payment recorded before midnight remains on time.

### DP-018 · Cash allocation invariant

**Arrange.** Seed one invoice total 500000 paise with existing confirmed 125000 allocation.

**Exercise.** Read the summary and the detail separately.

**Expected.** Open balance equals 375000 exactly and no second assumed allocation is rendered.

### DP-019 · Clean sample

**Arrange.** Use the downloadable canonical template with three fictional records.

**Exercise.** Upload, preview, then commit.

**Expected.** Three inserted rows and a review receipt match visible amounts.

### DP-020 · BOM and quoted fields

**Arrange.** Use UTF-8 BOM and quoted customer “Harborline, Co.” with supported punctuation.

**Exercise.** Preview and confirm data preservation.

**Expected.** Header maps and customer name remains a single field.

### DP-021 · Conflicting headers

**Arrange.** Include duplicate amount column headers even if all sample values agree.

**Exercise.** Request preview with fresh file.

**Expected.** Mapping asks for a clean file instead of choosing a silent last value.

### DP-022 · Malformed quote

**Arrange.** Use an unterminated quotation in a middle row.

**Exercise.** Preview and inspect error source.

**Expected.** Parser rejects safely with a useful location and no commits.

### DP-023 · Unsupported currency

**Arrange.** Enter USD while feature supports only INR.

**Exercise.** Preview one changed row and an INR control.

**Expected.** USD is rejected explicitly and no fictional conversion occurs.

### DP-024 · Oversized file

**Arrange.** Choose a fictional CSV above the documented file-size limit.

**Exercise.** Attempt preview and return to the previous view.

**Expected.** UI explains limit quickly without cleartext error or application crash.

### DP-025 · Too many rows

**Arrange.** Choose valid-width CSV exceeding the published row cap.

**Exercise.** Request preview without committing.

**Expected.** User sees a split-file remedy. Database remains unchanged.

### DP-026 · Blank optional contact

**Arrange.** Upload a valid invoice lacking optional contact alias.

**Exercise.** Commit and open its detail.

**Expected.** Invoice exists, and automated delivery cannot be scheduled until an allowed alias exists.

### DP-027 · Repeat exact row

**Arrange.** Re-upload a committed invoice with identical fields.

**Exercise.** Preview and commit accepted unique rows.

**Expected.** Exact repeat is skipped and does not notify or change model history.

### DP-028 · Same ref, changed amount

**Arrange.** Upload existing reference with different total and unchanged customer.

**Exercise.** Review duplicate conflict and attempt normal commit.

**Expected.** The existing invoice is protected. No overwrite or double balance.

### DP-029 · Preview then stale commit

**Arrange.** Generate a preview for a new reference while another authorized demo session creates it.

**Exercise.** Use the older preview commit action.

**Expected.** Transaction revalidates and returns actionable conflict rather than overwriting.

### DP-030 · Repeat commit after timeout

**Arrange.** Commit one validated import, simulate a lost response, and retry with the same commit key.

**Exercise.** Inspect import result ID and row counts.

**Expected.** Server returns previous outcome or a documented safe recovery without duplicates.

### DP-031 · Partial review choices

**Arrange.** Use two good rows, one exact repeat and one nonnumeric amount.

**Exercise.** Confirm only acceptable rows after explicit review.

**Expected.** Preview and outcome agree on inserted, skipped and rejected counts.

### DP-032 · Export untrusted cells

**Arrange.** Seed a fictional customer display value beginning with a spreadsheet-active character.

**Exercise.** Download diagnostic or ledger CSV and inspect as text.

**Expected.** The field is neutralized or safely omitted without executing anything.

### DP-033 · Demo fresh workspace

**Arrange.** Open two independent judge sessions via normal entry.

**Exercise.** Make a reminder only in the first session.

**Expected.** The second starts from untouched sample data and cannot see the first session’s job.

### DP-034 · Operator policy boundaries

**Arrange.** Use an operator session with no policy admin rights.

**Exercise.** Attempt a policy save through the normal handler and inspect UI.

**Expected.** No policy update is committed. UI provides the correct owner path.

### DP-035 · Owner approval

**Arrange.** Use owner role with allowed notification schedule.

**Exercise.** Save a restricted operating-hour policy and reopen settings.

**Expected.** Updated policy is durable and affects later eligibility.

### DP-036 · Expired session

**Arrange.** Let a demo operator session expire with invoice editor open.

**Exercise.** Attempt a save through the regular UI.

**Expected.** Prompt re-entry or demo restart, no unauthorized mutation and no loss of preexisting records.

### DP-037 · Buyer workspace isolation

**Arrange.** Open a valid one-invoice checkout using buyer scope only.

**Exercise.** Follow its normal navigation and inspect controls.

**Expected.** There is no merchant dashboard or link to other bills or risk data.

### DP-038 · Role downgrade while editing

**Arrange.** Open a permitted form as owner, then reassign to operator in a test fixture.

**Exercise.** Attempt persisted action with existing UI.

**Expected.** Server checks current membership and rejects restricted mutation.

### DP-039 · Mature label positive

**Arrange.** Create an invoice with its full payment one day after due day.

**Exercise.** Build a matured dataset label for a pre-due cutoff.

**Expected.** It is late even if balance is now zero.

### DP-040 · Mature label negative

**Arrange.** Create an invoice fully paid at 23:59 IST on due day.

**Exercise.** Build label and inspect recorded cutoff.

**Expected.** It is on time. A timestamp in UTC does not shift label.

### DP-041 · Censored outcome

**Arrange.** Create an invoice with due day beyond evaluation observation period.

**Exercise.** Run label extraction.

**Expected.** Exclude from evaluated labels, retain explicit censor count.

### DP-042 · Partial by due date

**Arrange.** Arrange part of balance cleared before due day and rest after due day.

**Exercise.** Build model target and compare timeline.

**Expected.** Late target equals one because balance was not fully paid.

### DP-043 · Future information ignored

**Arrange.** Add a payment after the as-of feature cutoff.

**Exercise.** Generate feature vector before and after insertion into backing data.

**Expected.** Earlier history features are identical, even if label target later changes.

### DP-044 · New customer

**Arrange.** Select pre-due invoice with no matured historical records.

**Exercise.** Request score and open evidence drawer.

**Expected.** Abstains or clearly labeled rule fallback. No misleading low-risk badge or percentage.

### DP-045 · Minimum history edge

**Arrange.** Compare two otherwise similar customers just below and exactly at the history threshold.

**Exercise.** Open feature and confidence details.

**Expected.** Below-threshold state reads “Not enough history” and threshold behavior is documented.

### DP-046 · Current invoice excluded

**Arrange.** Score the same invoice with an existing partial payment recorded after scoring cutoff.

**Exercise.** Regenerate snapshot and compare feature rows.

**Expected.** It neither becomes its own history nor obtains post-cutoff features.

### DP-047 · Train-only preprocessing

**Arrange.** Insert unusually high amounts confined to test split.

**Exercise.** Regenerate model and compare train scaler artifact.

**Expected.** Train scaler parameters and train feature normalization do not change.

### DP-048 · Chronological holdout

**Arrange.** Materialize three dataset windows with overlapping customer IDs and nonoverlapping cutoff dates.

**Exercise.** Check trainer manifest and evaluate frozen artifact.

**Expected.** All splits are ordered and maturation lag respected. Overlapping identities are reported honestly.

### DP-049 · No protected feature

**Arrange.** Add synthetic phone, neighborhood and display-name changes without touching permitted fields.

**Exercise.** Regenerate output.

**Expected.** Model scores and rank contributions are unchanged, and suspect fields are not serialized in model artifact.

### DP-050 · Artifact parity

**Arrange.** Pick fixed vector and expected offline logit and contribution values.

**Exercise.** Compute inference using TypeScript golden test.

**Expected.** Prediction and contributions agree within documented tolerance.

### DP-051 · Malformed artifact

**Arrange.** Point demo at an artifact with undefined field or non-finite coefficients.

**Exercise.** Run scoring and observe UI and status log.

**Expected.** Fallback is visible. Do not show an unsupported AI score or crash the main flow.

### DP-052 · Baseline wins on stress seed

**Arrange.** Use a fixture for which baseline performs better on declared top-k metric.

**Exercise.** Evaluate the frozen results and render the comparison.

**Expected.** The result is reported truthfully and model cannot be advertised as consistently superior.

### DP-053 · Single-class window

**Arrange.** Build a tiny evaluation slice with zero late labels.

**Exercise.** Render evaluation report.

**Expected.** PR statistic is labeled unavailable with sample counts. No fake 100 percent result.

### DP-054 · Equal rank ties

**Arrange.** Give three eligible invoices identical rank score and civil due date.

**Exercise.** Switch views and reload twice.

**Expected.** Stable deterministic tie-break remains consistent.

### DP-055 · Reason units

**Arrange.** Create high-risk example with one large positive and one opposing contributor.

**Exercise.** Inspect native details and summary reasons.

**Expected.** Highest combined explanation respects sign and meaning. No claim implies causation.

### DP-056 · Probability display requires calibration

**Arrange.** Try a model artifact with ranking support but no calibration validation.

**Exercise.** Inspect default risk badge and evidence.

**Expected.** Use rank/score not a probability. Show reliability limitations with exact wording.

### DP-057 · Label and snapshot audit

**Arrange.** Open a seeded scored invoice after advancing clock by two local days.

**Exercise.** Inspect saved evidence, then refresh the current queue and compare today’s policy decision.

**Expected.** The issuance forecast stays fixed. Current eligibility has its own as-of time and recalculated reasons.

### DP-058 · Metric scope

**Arrange.** Seed paid, void, disputed, open and partially settled bills.

**Exercise.** Read outstanding, due soon and next actions.

**Expected.** Amounts use documented denominators. Disputed is separately visible, never silently treated as actionable.

### DP-059 · Priority vs probability

**Arrange.** Choose one high predicted risk but suppressed invoice and one moderate eligible invoice.

**Exercise.** Load Recommended list and inspect display labels.

**Expected.** Suppressed invoice is clarifiable but not queued for follow-up. Risk score is not rewritten to zero.

### DP-060 · Filter combined

**Arrange.** Within due-soon filter search for one fictional alias with same letters in different tenant.

**Exercise.** Change sort and reopen.

**Expected.** Result respects filter scope and tenant. Clear-filters returns list.

### DP-061 · No-match screen

**Arrange.** Search a deliberate nonexistent reference.

**Exercise.** Clear query from in-place empty state.

**Expected.** Empty state says no results, not “no invoices in workspace”, and one action recovers.

### DP-062 · Inspection navigation

**Arrange.** Use a separate pagination fixture with additional invoices. Open DP-1042 on its second page by keyboard.

**Exercise.** Read evidence, close tray, and continue navigation.

**Expected.** Focus and scroll return to selected row. No automatic jump to top.

### DP-063 · Mobile essential fields

**Arrange.** Use 390px width and view wide formatted amounts.

**Exercise.** Navigate queue → inspector → queue.

**Expected.** No horizontal scroll required. Customer, amount, state and action are legible.

### DP-064 · Sort comparison

**Arrange.** Switch recommended queue to chronological baseline and back.

**Exercise.** Inspect anchor invoice position and model annotation.

**Expected.** The selected comparator applies without mutating business records. Equal orders are labeled honestly.

### DP-065 · No invoices

**Arrange.** Open fresh demo workspace with seed omitted intentionally.

**Exercise.** Visit queue and report without importing.

**Expected.** Show first-use empty state with sample CSV/import path, not chart with misleading zero claims.

### DP-066 · Rapid confirmation refresh

**Arrange.** Leave queue open and confirm test checkout in a separate session.

**Exercise.** Use revalidation loop or documented refresh action.

**Expected.** Outstanding and paid icon update from server record. No stale actionable reminder survives.

### DP-067 · Reduced motion

**Arrange.** Enable reduced motion and open details and import preview.

**Exercise.** Observe all focus transitions and content availability.

**Expected.** UI communicates completion without decorative moves, flashes or position shifts.

### DP-068 · Zoom reflow

**Arrange.** Set desktop browser zoom to 200 percent and open a long invoice customer name.

**Exercise.** Use filters, open inspector and preview reminder.

**Expected.** Essential actions remain reachable and labels readable without clipped text.

### DP-069 · Color independence

**Arrange.** Review KPIs, lateness chips and pending/paid receipt in grayscale.

**Exercise.** Read visible state and keyboard orientation.

**Expected.** Status is still clear from text/icon morphology and accessible names.

### DP-070 · Accessible error navigation

**Arrange.** Use an invalid import with several offending rows.

**Exercise.** Submit preview and move through issues only via keyboard.

**Expected.** Focus lands at issue summary and links reach each relevant row or field.

### DP-071 · Single announcement

**Arrange.** Confirm a payment with screen reader instrumentation or live region check.

**Exercise.** Track repeated refetch from receipt page.

**Expected.** Paid is announced once, never as a timer or every response.

### DP-072 · Consistent surfaces

**Arrange.** Compare desktop queue, mobile checkout, empty state and model report at equal zoom.

**Exercise.** Record evidence captures with no overlays.

**Expected.** Type, spacing, safe mode labels, focus and semantic map preserve recognizable product identity.

### DP-073 · Helpful slow response

**Arrange.** Simulate delayed preview response from internal API.

**Exercise.** Trigger review, then refresh while waiting.

**Expected.** Loading never promises a committed state and recovery does not restart a completed transaction.

### DP-074 · Conflicting revisions

**Arrange.** Open the same invoice in two operator tabs. Mark disputed in second prior to schedule in first.

**Exercise.** Attempt schedule from stale first tab.

**Expected.** Explain change and re-open review. Do not show ambiguous silent failure.

### DP-075 · Polite first nudge

**Arrange.** Use eligible DP-1042 with approved policy and contact alias.

**Exercise.** Preview and schedule exactly one reminder at a supported hour.

**Expected.** Text is neutral and accurate. No external message is sent by sandbox.

### DP-076 · Template no unsupported variable

**Arrange.** Try to save a template with a variable outside approved list.

**Exercise.** Run preview and inspect diagnostics.

**Expected.** Unknown variable is reported and no job is created without safe content.

### DP-077 · Contact suppression

**Arrange.** Mark customer as do-not-contact while an eligible bill remains open.

**Exercise.** Try regular create and queued-dispatch operations.

**Expected.** Both are blocked or cancelled with a safe audit reason.

### DP-078 · Dispute before send

**Arrange.** Schedule eligible notice, then dispute billed amount.

**Exercise.** Advance demo clock into send window.

**Expected.** Job never produces inbox delivery. Timeline links suppression to dispute.

### DP-079 · Paid before send

**Arrange.** Create future reminder then confirm full test payment.

**Exercise.** Advance past job scheduled instant.

**Expected.** Job is cancelled and cannot be retriggered automatically.

### DP-080 · Partial changes preview

**Arrange.** Approve text showing original total. Settle part of invoice before send.

**Exercise.** Run scheduler.

**Expected.** Do not send stale amount. Require a fresh approval for the residual.

### DP-081 · Quiet hours

**Arrange.** Try to schedule a queued nudge at a blocked local time.

**Exercise.** Inspect normalized next permissible slot or error.

**Expected.** Worker stays silent during quiet hours and UI shows the chosen local time.

### DP-082 · Two simultaneous runs

**Arrange.** Trigger the same due scheduler entry from two allowed test workers.

**Exercise.** Inspect inbox and audit events.

**Expected.** Exactly one inbox message appears and audit records actual winner effect once.

### DP-083 · Worker retry after failure

**Arrange.** Inject internal temporary fault before inbox commit.

**Exercise.** Run worker twice according to retry bounds.

**Expected.** At most one durable final message. Retry counter and timestamp deterministic.

### DP-084 · Terminal failure

**Arrange.** Inject configuration-independent permanent fault in allowed fixture.

**Exercise.** Run worker through max retry count.

**Expected.** Job reaches readable terminal status and no perpetual loop consumes queue.

### DP-085 · Restarts preserve readiness

**Arrange.** Schedule job, terminate service, wait in deterministic demo clock, restart the app and worker against the same database.

**Exercise.** Run scheduler with same fixed time and tenant.

**Expected.** Job remains real and dispatches once despite service restart.

### DP-086 · Expiry mismatch

**Arrange.** Preview a link with TTL shorter than chosen future reminder window.

**Exercise.** Attempt approval.

**Expected.** Reject inconsistent expiry or create fresh link at dispatch under approved policy. No dead reminder link.

### DP-087 · Self-contained sandbox happy path

**Arrange.** Create payment link for positive remaining invoice and open buyer checkout.

**Exercise.** Use simulated success then read operator timeline.

**Expected.** Confirmed payment updates allocations and balance exactly once and no real financial instrument is requested.

### DP-088 · False success redirect

**Arrange.** Follow mock checkout return screen without a matching event.

**Exercise.** Inspect invoice from owner session.

**Expected.** State remains awaiting confirmation. Browser cannot write paid.

### DP-089 · Decline

**Arrange.** Select sandbox payment declined on a fresh intent.

**Exercise.** Open buyer and operator displays.

**Expected.** Balance unchanged and clear “Try again” permitted without using same failed confirmation.

### DP-090 · Pending event order

**Arrange.** Send normal provider-simulated pending then confirmed notifications in distinct test steps.

**Exercise.** Render checkout during both states.

**Expected.** No final paid until validated confirmation. Pending clear enough to avoid clicking again.

### DP-091 · Repeat confirmation

**Arrange.** Re-deliver same legitimate simulated confirmation with same provider event ID.

**Exercise.** Inspect database allocation count and status after replay of ordinary provider retry.

**Expected.** Same settlement retained and no duplicated receipt or balance reduction.

### DP-092 · Second event same settlement

**Arrange.** Submit distinct provider event IDs which refer to the same confirmed settlement in fixture.

**Exercise.** Run normal reconciliation handlers.

**Expected.** A unique settlement is allocated once despite separate provider notifications.

### DP-093 · Unknown reference

**Arrange.** Receive a valid sandbox event for a legitimate unrelated test reference absent from target workspace.

**Exercise.** Compare totals and redacted exception reporting.

**Expected.** No allocation, report unverifiable reference without revealing other tenant data.

### DP-094 · Amount disagreement

**Arrange.** Use validated simulated confirmation whose paise differ from intent.

**Exercise.** Inspect payment states and financial totals.

**Expected.** Invoice unchanged. Event is reviewable and never auto-corrects amount.

### DP-095 · Currency disagreement

**Arrange.** Set test event currency unsupported for INR intent.

**Exercise.** Apply ordinary validation and inspect case status.

**Expected.** Record safe mismatch reason with no payment allocation.

### DP-096 · Expired link

**Arrange.** Advance sandbox clock beyond invoice token expiry.

**Exercise.** Open old checkout and check unpaid ledger.

**Expected.** No access to bill details via expired token beyond safe status. Merchant can issue new allowed link.

### DP-097 · Revoked link

**Arrange.** Revoke active allowed payment token from owner view.

**Exercise.** Open buyer checkout URL after revocation.

**Expected.** Revoked link cannot create new intent. Prior confirmed receipt safe state preserved if supported.

### DP-098 · Partial settlement

**Arrange.** Confirm an allowed partial amount using fixture-supported path.

**Exercise.** Read ledger and next approved action.

**Expected.** Remaining exact paise shown, not marked fully paid, old quoted full amount invalidated.

### DP-099 · Overpayment review

**Arrange.** In a normal test fixture provide confirmed amount above expected outstanding.

**Exercise.** Process reconciliation.

**Expected.** No silent cross-invoice allocation or live refund. Show review state and redacted notes.

### DP-100 · After dispute

**Arrange.** Dispute after opening a valid checkout but before claiming final test confirmation.

**Exercise.** Inspect handling of attempted new payment and already-confirmed provider event.

**Expected.** Reject new intent and separately surface verified in-flight settlement for review under documented policy.

### DP-101 · Invalid webhook authenticity

**Arrange.** Use test provider fixture declared unauthenticated with no secret exposure.

**Exercise.** Verify normal route rejection and state afterward.

**Expected.** Surfaces safe status and no invoice state change, and fixture is not presented as an exploit demo.

### DP-102 · Restart between intent and event

**Arrange.** Create pending test intent and restart worker/frontend.

**Exercise.** Deliver a matching test event after restart.

**Expected.** Correct existing intent reconciles from persistent storage, no new balance charge.

### DP-103 · Complete timeline

**Arrange.** Open flagship fixture, schedule, deliver and settle through UI flow.

**Exercise.** Inspect order across same-second events.

**Expected.** Stable sequence and traceable actor type for each transition, no invented history.

### DP-104 · Redaction in diagnostics

**Arrange.** Inspect logs produced by allowed checkout, error and reminder preview.

**Exercise.** Capture a report for submission pack.

**Expected.** No raw payment token, secret, personal address or raw payload appears in outputs.

### DP-105 · Dispute review role

**Arrange.** Create a dispute as operator and resolve as owner with labeled verdict.

**Exercise.** Re-enter detail and check business states.

**Expected.** Both events are retained with allowed explanation. Follow-ups resume only under fresh policy approval.

### DP-106 · Data export scope

**Arrange.** Export fields for one left panel list while two fictional tenants exist.

**Exercise.** Load result as text in a local viewer.

**Expected.** Only authorized records and safe columns exported. File is distinct from bank data.

### DP-107 · Immutable prior record

**Arrange.** Create note, then update invoice display info as authorized.

**Exercise.** Reload timeline references.

**Expected.** No historical approved receipt or template silently changes.

### DP-108 · Compare across same population

**Arrange.** Use frozen output with eligible checks identical for baseline and model.

**Exercise.** Open demo evaluation cards and raw report table.

**Expected.** Metrics compare like for like with counts, cutoffs and coverage.

### DP-109 · Missing experiment data

**Arrange.** Temporarily remove held-out report artifact in demo fixture.

**Exercise.** Visit evaluation screen.

**Expected.** Honest unavailable state and reproducible command, no hardcoded favorable figures.

### DP-110 · Docs claim parity

**Arrange.** Update a test seed result, regenerate metrics, and rebuild deck screenshot.

**Exercise.** Check model card, dashboard and PPT-derived PDF text.

**Expected.** Any quantitative claims match the same frozen output or are clearly labeled illustrative.

### DP-111 · Cash cycle not claimed

**Arrange.** Inspect sales deck language for “faster payment” assertions.

**Exercise.** Compare with synthetic benchmark evidence and validation plan.

**Expected.** Observed model performance is separated from unvalidated cash impact and pilot hypothesis.

### DP-112 · Fresh setup

**Arrange.** Have a reviewer follow README with clean checkout and no cloud account.

**Exercise.** Run install, migrations, seed and judge path.

**Expected.** No undocumented private folder, admin login or secret is required.

### DP-113 · Hosted gate

**Arrange.** Start hosted recipe using test configuration and persistent storage only if authorized.

**Exercise.** Perform action then cycle process.

**Expected.** State remains durable. If not authorized, release reports deployment not done.

### DP-114 · Round one assets

**Arrange.** Open draft portal responses and PDF deck with a neutral viewer.

**Exercise.** Compare current portal field map and documented dates.

**Expected.** Each required field has an asset or an explicit private owner-supplied blocker.

### DP-115 · Prototype assets

**Arrange.** Review title, summary, actual demo URL slot and actual video URL slot.

**Exercise.** Inspect checks in release handoff.

**Expected.** Local files and unverified URLs are not mislabeled as submitted or hosted.

### DP-116 · Video proof

**Arrange.** Run the three-minute capture script with a fresh fixture.

**Exercise.** Compare video content/captions to current UI.

**Expected.** Flow shows real sandbox state from queue through confirmation and avoids personal data.

### DP-117 · Mobile receipt QA

**Arrange.** Open a portrait screenshot and video segment with long invoice number.

**Exercise.** Review safe mode label and amount line at readable scale.

**Expected.** No text is cropped and identity is visible without private data.

### DP-118 · No award claims

**Arrange.** Review beginning/end slides, README and portal copy for prize categories.

**Exercise.** Cross-check competition sources and label goals.

**Expected.** AI and UI/UX are demonstrable strengths, not falsely advertised separate awards.

### DP-119 · Final handover

**Arrange.** Review acceptance report, outstanding issues, scope boundaries and generated files.

**Exercise.** Attempt a clean demo path with written guide.

**Expected.** Owner can reproduce and knows what still requires their action.
