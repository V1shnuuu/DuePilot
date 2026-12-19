# What each claim rests on

Build `Tsk4U3sTgYYWWaZZ8O1QO`. Model `fbb156749747`. Checks finished 2026-12-19T09:05:04.139Z.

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
| A fictional invoice can go from list to reminder to confirmed test payment, and the balance falls once. | measured software | Harborline sample | [test-results.md](test-results.md) | One machine, one browser engine, simulated payment. |
| ₹1,42,000 becomes ₹99,200 after one payment of ₹42,800, and stays there when the event repeats. | measured software | Harborline sample | [images/04-paid-history-1440.png](images/04-paid-history-1440.png) | Fictional amounts. |
| Automated checks: 357 passed, 0 failed, 0 skipped. | measured software | Build Tsk4U3sTgYYWWaZZ8O1QO | [test-results.md](test-results.md) | A check covers the stated outcome only. |
| Five daily picks were paid late 75.8% of the time, against 61.4% by due date and 74.2% by payment history alone. | measured on synthetic data | Seed 241219, issue-v1 | [model-card.md](model-card.md) | Our own generator. No real buyers. |
| The gain over payment history alone is not established: −0.2 to +3.4 points. | measured on synthetic data | Seed 241219 | [model-card.md](model-card.md) | 95% interval, resampled by day. |
| When habits reverse the model loses to due date, 46.5% against 59.5%. | measured on synthetic data | Scenario drift | [model-card.md](model-card.md) | One scenario. |
| Payments and messages are simulated inside the app. | simulated | Payment simulator and internal inbox | [docs/architecture.md](../docs/architecture.md) | No provider, bank or messaging service was used. |
| A ₹799 plan could leave ₹439 a month before acquisition and fixed costs. | hypothesis | Cost sketch | [validation.md](validation.md) | Every input is assumed. |
| DuePilot may save staff time and shorten payment delays. | pending | Two-cycle pilot | [validation.md](validation.md) | Not tested with any business. |
| A public address for the prototype. | pending | none | [docs/deployment.md](../docs/deployment.md) | Hosting was not authorised. |
| A silent captioned recording of the running app. | measured software | Build Tsk4U3sTgYYWWaZZ8O1QO, 103 seconds | [walkthrough.md](walkthrough.md) | Local file. Not uploaded. |

## Release gates

The team's own standard, not judging criteria.

| Gate | Result | Proof or gap |
|---|---|---|
| 1. A stranger can start, with their own copy | Met | Clean-copy run and two-visitor test. Nobody outside the team has tried it yet. |
| 2. Imports reconcile and cannot double | Met | DP-019 to DP-031 |
| 3. Estimates use only earlier facts, and abstain | Met | DP-043 to DP-057 |
| 4. Strategies are compared fairly, with an error shown | Met | [model-card.md](model-card.md) and the Model evidence page |
| 5. Usable on a small screen and by keyboard | Met in emulation | Widths from 320 px, double text size, axe and a keyboard-only run. No physical phone or screen reader. |
| 6. Approved work survives, and stops when facts change | Met | DP-077 to DP-086 |
| 7. Only a confirmed capture moves money, once | Met | DP-087 to DP-102 and 64 settlement variations |
| 8. A buyer sees one bill, and workspaces stay apart | Met | DP-006, DP-007, DP-033 and DP-037 |
| 9. Figures agree across app, slides and documents | Met | This script compares every percentage and rupee amount |
| 10. A clean checkout reproduces it | Met | DP-112. Links stay pending. See [leader-checklist.md](leader-checklist.md). |

Totals for every case are in [test-results.md](test-results.md).
