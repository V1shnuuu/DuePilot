# What each claim rests on

Build `kppX6tWl-9E-6y6SZsvH6`. Model `ae3e515d6d94`. Checks finished 2026-12-26T08:15:13.355Z.

## The problem, mapped to the product

| The problem asks for | In the app | In the deck | Evidence |
|---|---|---|---|
| Predict which customers are likely to pay late | Collections order, invoice reasons, model evidence | Slides 3 and 4 | [model-card.md](model-card.md) |
| Automate follow-ups | Reminder review, worker, internal inbox, hold rules | Slides 3 and 6 | [test-results.md](test-results.md) |
| Offer easy digital payment | Buyer page with simulated UPI, checkout and part payment | Slide 5 | [images/03-checkout-390.png](images/03-checkout-390.png) |
| Shorten the cash cycle | Not shown. A pilot plan and its measures | Slide 7 | [validation.md](validation.md) |

## Claims

| Claim | Kind | Source | Evidence | Limit |
|---|---|---|---|---|
| A fictional invoice can go from list to reminder to confirmed test payment, and the balance falls once. | measured software | Harborline sample | [test-results.md](test-results.md) | Core suite on one machine using Chromium and simulated payments. |
| ₹1,42,000 becomes ₹99,200 after one payment of ₹42,800, and stays there when the event repeats. | measured software | Harborline sample | [images/04-paid-history-1440.png](images/04-paid-history-1440.png) | Fictional amounts. |
| Automated checks: 415 passed, 0 failed, 0 skipped. | measured software | Build kppX6tWl-9E-6y6SZsvH6 | [test-results.md](test-results.md) | A check covers the stated outcome only. |
| With five daily picks, the share that went late was 75.8% of the time, against 61.4% by due date and 74.2% by payment history alone. | measured on synthetic data | Seed 241219, issue-v1 | [model-card.md](model-card.md) | Our own generator. No real buyers. |
| The interval for the gain over history alone spans zero at −0.2 to +3.4 points. | measured on synthetic data | Seed 241219 | [model-card.md](model-card.md) | 95% interval, resampled by day. |
| When habits reverse the model loses to due date, 46.5% against 59.5%. | measured on synthetic data | Scenario drift | [model-card.md](model-card.md) | One scenario. |
| Payments and messages are simulated inside the app. | simulated | Payment simulator and internal inbox | [docs/architecture.md](../docs/architecture.md) | No provider, bank or messaging service was used. |
| A ₹799 plan could leave ₹439 a month before acquisition and fixed costs. | hypothesis | Cost sketch | [validation.md](validation.md) | Every input is assumed. |
| DuePilot may save staff time and shorten payment delays. | pending | Two-cycle pilot | [validation.md](validation.md) | Not tested with any business. |
| A public address for the prototype: https://duepilot.fly.dev. | measured software | Fly.io, one machine in Singapore | [docs/deployment-rescue.md](../docs/deployment-rescue.md) | One machine and one disk. Checked 26 Dec 2026. |
| A silent captioned recording of the running app. | measured software | Build kppX6tWl-9E-6y6SZsvH6, 105 seconds | [walkthrough.md](walkthrough.md) | Local file. Not uploaded. |

## Release gates

The team's own standard, not judging criteria.

| Gate | Result | Proof or gap |
|---|---|---|
| 1. Independent sample workspaces | Met | [Clean start](../scripts/fresh.mjs) and two visitors. No outside usability study. [5 cases](test-results.md#acceptance-cases) |
| 2. Import amounts, corrections and retries | Met | [Clean and mixed files](../tests/browser/regress.spec.ts), including a ledger change between preview and commit. [14 cases](test-results.md#acceptance-cases) |
| 3. Frozen estimates, sparse history and fallback | Met | [History tests](../tests/history.test.ts) and [calendar fallback](../tests/browser/queue.spec.ts). [15 cases](test-results.md#acceptance-cases) |
| 4. Fair comparisons and inspectable mistakes | Met | [Model card](model-card.md) and [held-out results](../artifacts/report.json). [7 cases](test-results.md#acceptance-cases) |
| 5. Phone layout and keyboard access | Met in emulation | [Keyboard, axe and viewport checks](../tests/browser/records.spec.ts), 320–1440 px and 200% text. No physical phone or screen reader. [14 cases](test-results.md#acceptance-cases) |
| 6. Durable approval, worker delivery and suppression | Met | [Reminder checks](../tests/browser/followup.spec.ts) and [worker without a browser](../scripts/fresh.mjs). [15 cases](test-results.md#acceptance-cases) |
| 7. Confirmed captures change the ledger once | Met | [Settlement variations](../tests/settlement.test.ts) and [receipt](images/07-receipt-390.png). [16 cases](test-results.md#acceptance-cases) |
| 8. Scoped checkout, closed links and workspace reset | Met | [Buyer isolation](../tests/api.test.ts), [stale tab](../tests/browser/regress.spec.ts) and [reset](../tests/browser/records.spec.ts). [7 cases](test-results.md#acceptance-cases) |
| 9. Figures across the app and submission | Met | [Screenshots](images/index.md), [ledger totals](rehearsal.md#full-payment) and [PDF checks](../scripts/pack.mjs). [7 cases](test-results.md#acceptance-cases) |
| 10. Clean setup and local handoff | Met locally | [Leader checklist](leader-checklist.md). Hosted on Fly.io. Independent leader rehearsal remains open. [5 cases](test-results.md#acceptance-cases) |

Totals for every case are in [test-results.md](test-results.md).
