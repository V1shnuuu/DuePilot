# DuePilot local release review

20 December 2026 IST · Windows · Node 26.14.0 · Build `UlzChHZb092EQJIpUxXP4`

**Ready for team review.** Start with `npm.cmd run demo` from the installed project. Each visitor can open an independent fictional workspace. The [gate report](../submission/evidence.md) links the ten checks to evidence. The [acceptance report](../submission/test-results.md) identifies two outstanding cases. DP-113 needs a deployed environment and DP-119 needs an independent rehearsal by the team leader.

## Results and scope

| Run | Passed | Failed | Skipped | Not run |
|---|---:|---:|---:|---:|
| Core tests, including 296 Node, 17 model and 73 Chromium tests | 386 | 0 | 0 | 0 |
| Acceptance cases | 117 | 0 | 0 | 2 |
| Worked variations A–D | 259 | 0 | 0 | 0 |
| Model benchmarks E | 10 | 0 | 0 | 0 |
| Additional randomized runs, 70 steps per seed | 300 | 0 | 0 | 0 |
| Chromium 161.0.8219.4 rerun | 73 | 0 | 0 | 0 |
| Firefox 162.0.1 rerun | 73 | 0 | 0 | 0 |
| WebKit 27.2 rerun | 73 | 0 | 0 | 0 |

These rows overlap. The case catalogue maps to tests and packaging checks. Each browser ran the same suite with no retries. The final browser runs used a production build, a separate worker and disposable SQLite databases. After the core run, the browser tests were tightened to wait for preview readiness, heading focus and saved settings before moving on. Earlier failures included skipped links on Windows WebKit and an API test crossing a minute boundary. Explicit keyboard tab stops and a controlled test clock resolved those issues.

## Defects reproduced and fixed

- Explicit empty amounts could turn into full-balance requests. Unsupported payment fields now fail validation too. A pending UPI payment cannot be resumed under a different checkout method.
- Two separate approvals could schedule both early alternatives. The invoice view, approval transaction and worker now enforce the same limit. The 48-hour spacing test uses the two follow-up slots and still checks the exact boundary.
- Retries of a conflicting payment event could create extra exceptions. One distinct payload now causes one review, including after an owner records a disposition.
- A second payment could make an earlier partial receipt look like a full settlement. Split-payment checks now verify both post-payment balances. In a separate Chromium run, two payments left 78,200 rupees outstanding. Dismissing the newest receipt and reloading kept the balance and suppressed a misleading comparison against an incomplete set of receipts.
- Under load Firefox interrupted two navigations. The setup now creates the workspace before opening the customer page and verifies the mobile invoice redirect before starting the next page check.

## What was inspected

- **W01–W06.** A temporary source copy installed from the lockfile, built, loaded the model, delivered one reminder without a browser and preserved the receipt total and single delivery across a restart. The [ledger tests](../tests/ledger.test.ts) and [calendar tests](../tests/calendar.test.ts) cover money, reset, time and the sample.
- **W07–W11.** Clean and mixed CSV imports, corrections and replay were checked against the [sample files](../public/samples/clean.csv) and [browser regressions](../tests/browser/regress.spec.ts). A separate keyboard run opened the file chooser, supplied the clean sample and committed three rows. The chooser selection was automated.
- **W12–W17.** The [model card](../submission/model-card.md) and [frozen report](../artifacts/report.json) give common budgets, decision windows, uncertainty, two mistakes and the losing reversal scenario. Overdue and due-today invoices come first. Eligible future invoices use the model when enough history exists. A missing artifact leaves due-date ordering available.
- **W18–W22.** The rendered queue, selected invoice, reasons, approval dialog, internal inbox, buyer controls, receipt and evidence page were reviewed. The [image index](../submission/images/index.md) records viewport and simulated time. The [recording guide](../submission/walkthrough.md) follows the same flow.
- **W23–W30.** The [worker](../server/jobs.ts), [settlement tests](../tests/settlement.test.ts) and [API checks](../tests/api.test.ts) cover delivery, changed permissions, holds, duplicates, mismatches and reset. Older checkout tabs cannot act on a newer invoice. A pending payment left the balance unchanged. A confirmed full payment cancelled the next reminder. No external provider or messaging network was involved.
- **W31.** Each of the three [sample ledgers](../submission/rehearsal.md#full-payment) contains 24 fictional invoices. Independently summing the outstanding column gave ₹1,42,000 at opening, ₹1,24,000 after the part payment and ₹99,200 after full payment from the opening state. The packaging command also checks the seven dates, Friday, DP-1042, column names and unsafe cell prefixes.
- **W32.** Playwright and axe checked pages and dialogs, keyboard focus, 200 percent text, reduced motion and widths 320, 390, 700, 701, 1040, 1041, 1200, 1201 and 1440 CSS pixels. A separate 320 × 340 viewport left the focused payment button visible with the entered amount. This approximates keyboard space. No physical phone, real mobile keyboard or spoken screen reader session was tested.
- **W33.** On one Ryzen 7 7840HS machine, Chromium opened Collections in 255 ms and found a specific record beyond the first page in 233 ms, both medians of three. The fixture included 400 buyers, 3,000 paid invoices and 5,000 open invoices. The two commits took 2,135 and 1,873 ms. The collection response was about 165 KiB. Limits in [the load check](../scripts/load.mjs) are 8 seconds per import step, 3 seconds to open the list and 1 second for the other operations. These are local measurements.
- **W34–W38.** The [README](../README.md) gives the release sequence. The combined PDF was checked against the text, page order and dimensions of the concept and eight slides. Each rendered page was inspected. The 105-second local film has 17 timed captions, including the five source invoices and the ignored duplicate event. The [validation plan](../submission/validation.md) describes proposed research. No business outcome has been measured.

## Repeat the additional checks

After the core verification, run each browser separately because the server ports are shared. Keep the release screenshots separate from these reruns.

```powershell
npx.cmd playwright install chromium firefox webkit
$env:PW_WORKERS = '4'
foreach ($engine in 'chromium','firefox','webkit') {
    $env:DUEPILOT_RESULTS = "output/$engine.json"
    $env:DUEPILOT_SHOTS = "output/playwright/$engine"
    npx.cmd playwright test --browser $engine --output "output/playwright/$engine-results"
    if ($LASTEXITCODE -ne 0) { throw "$engine suite failed" }
}
Remove-Item Env:DUEPILOT_RESULTS, Env:DUEPILOT_SHOTS, Env:PW_WORKERS
$env:FUZZ_FROM = '2000'
$env:FUZZ_SEEDS = '300'
node --import tsx --test tests/fuzz.test.ts
Remove-Item Env:FUZZ_FROM, Env:FUZZ_SEEDS
```

The raw local logs are in `output/`. Use the [private checklist](../submission/leader-checklist.md) for portal decisions and missing links.
