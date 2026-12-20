# Model card: issue-v1

Written by `npm run release:pack` from `artifacts/report.json`. Artifact `ae3e515d6d94`, training source `3d47197d0971`.

## Purpose

Order the invoices that could get a reminder today, so that a person with time for a few looks at the likeliest late ones first.

**Not for** credit decisions, pricing, refusing customers, or deciding who is contacted. It is not a credit score. A hold, a dispute, missing permission or office hours always wins over the order.

## Data

Synthetic only. A seeded generator (seed 241219) creates 500 fictional buyers and 16,393 invoices from 2024-01-01 to 2026-07-01. Buyers follow five hidden payment patterns plus noise. The patterns never reach the model. No real business, person or payment is in the data. Names and contact details are not inputs.

We wrote the generator, so results describe how well the method recovers rules like ours. They do not describe real buyers.

## What it predicts

Whether an invoice still has a balance after its due day, in India time. A part payment counts as late if any balance remains. Outcomes that cannot be known yet are left out and counted (414 in training).

## What it uses

Facts known when the invoice was issued: number of past outcomes, late share pulled towards the average, the last three outcomes, usual days late, older open invoices, the credit term, and this amount against the buyer's median. With fewer than three past outcomes it gives no estimate.

Logistic regression, regularisation C = 0.01, chosen on a separate later window. Training uses invoices issued before 2025-07-01. Policy and test windows come after it. 50 buyers excluded from training had enough history to score 367 test invoices.

## Result

Five daily picks on 113 test days that had more than five candidates. 2,040 candidate rows, 1,128 of them late. Each invoice has one review opportunity. Each buyer contributes at most one invoice per day. All three strategies see the same list.

| Order by | Chosen | Paid late | Share late | Of all late invoices | Late value chosen |
|---|---|---|---|---|---|
| Model | 565 | 428 | 75.8% | 37.9% | ₹1,37,16,835 |
| Payment history only | 565 | 419 | 74.2% | 37.1% | ₹1,26,14,778 |
| Due date only | 565 | 347 | 61.4% | 30.8% | ₹1,83,42,389 |

- **Against due date:** +10.8 to +17.9 points, 95% interval from resampling days. A clear gain.
- **Against payment history only:** −0.2 to +3.4 points. The interval includes zero, so the gain is not established.
- **Late value:** due-date order chose fewer late invoices but larger ones, because it breaks ties by value. If value matters more than count, the model is not better.

## When conditions change

| Test | Days | Model | History | Due date | Against due date | Against history |
|---|---|---|---|---|---|---|
| Main test | 113 | 75.8% | 74.2% | 61.4% | +10.8 to +17.9 | −0.2 to +3.4 |
| Same rules, new random buyers | 114 | 76.8% | 75.6% | 66.0% | +6.5 to +15.4 | −0.5 to +3.2 |
| Buyers’ habits reverse | 111 | 46.5% | 43.1% | 59.5% | −17.8 to −8.4 | +0.8 to +5.9 |
| Few invoices per buyer | 7 | Not shown | Not shown | Not shown | Too few days | Too few days |
| Almost nobody pays late | 5 | Not shown | Not shown | Not shown | Too few days | Too few days |
| Missing records | 103 | 73.0% | 73.0% | 60.8% | +8.2 to +16.5 | −1.7 to +1.7 |
| Different credit terms | 110 | 71.6% | 71.3% | 64.0% | +3.8 to +11.5 | −1.1 to +1.8 |
| Payments recorded late | 115 | 67.0% | 65.7% | 45.7% | +16.7 to +25.9 | −0.5 to +3.0 |

Intervals are in percentage points. Buyers can recur across days. Resampling two-week blocks instead of days gives +12.5 to +16.2 points against due date. The invoice-level Brier loss comparison resamples 500 buyer clusters. A test with fewer than 30 days is not read as a result. When habits reverse, the model is worse than due date. It should then be switched off, and the list falls back to due-date order by itself if the artifact is missing.

## Why the app uses it

The decision rule came with the project brief and is stored in `model/manifest.json`. Use the model by default only if its lower bound against due date is above zero on the policy window, it is at least level with payment history, and neither the test nor a fresh random draw reverses that. It passed on 56 constrained policy days with 954 candidates. A simple late-payment rate would be a reasonable choice too.

## Known errors and limits

These held-out examples can be expanded on the Model evidence page. The daily limit was five.

| Invoice | Cutoff at issue | Review date | Rank that day | Due date | Outcome |
|---|---|---|---|---|---|
| S0035-044 | 2026-04-15 | 2026-04-20 | 1 of 40 | 2026-04-22 | Selected an on-time invoice |
| S0400-038 | 2026-05-01 | 2026-05-18 | 48 of 48 | 2026-05-22 | Missed a late invoice |

- Scores are **not calibrated**. The app never shows a percentage chance.
- It reacts slowly to a sudden change in one buyer.
- It sees invoices and payments only, not disputes, seasons or news.
- Reasons describe what moved the score. They are not causes.
- Average precision on the test is 0.683, against 0.666 for history. Brier score is 0.170 against 0.173.

## Repeat it

`npm run model` retrains and evaluates from the fixed seed. `npm run verify` checks the metric code against ten small benchmarks with known answers.
