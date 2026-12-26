# DuePilot build state

Source of truth: the owner's `DuePilot_Ultimate_Build_Prompt.md` in their Downloads folder (3,229 lines). After context loss, grep it by heading. Do not re-plan.
Branch: `feature/duepilot-sandbox`. Nothing is committed, pushed or published without the owner's permission.

## Canonical numbers (fixture assertions, never hard-coded in the app)
| Scope | Opening | Full payment | 18,000 partial |
|---|---|---|---|
| Open book | 1,42,000 | 99,200 | 1,24,000 |
| Seven dates | 1,09,250 | 66,450 | 91,250 |
| Friday | 63,800 | 21,000 | 45,800 |
| Overdue / beyond / held / reviewable | 8,750 / 24,000 / 51,900 / 90,100 | 8,750 / 24,000 / 51,900 / 47,300 | |
| Open / paid count | 8 / 16 | 7 / 17 | 8 / 16 |
Strip Mon..Sun: 9,800 · 12,500 · 16,500 · 0 · 63,800 · 0 · 6,650. Demo clock starts Mon 14 Dec 2026 10:00 IST.

## From Codex (kept)
domain/{core,policy,predict}, server/{db,book,import,jobs,payments}, worker/main, database/001.sql, model/train.py + artifacts, tests/{acceptance,reference}.md (verbatim from the prompt), submission/{idea.md,story.json}.

## Transaction rule
claim, deliver and prepare open their own tx(). Everything else is wrapped once by the API layer.

## Done
- API, sessions, clock, worker, interface, imports, buyer page, evidence page, style guide at /specimens.
- Tests: unit and integration (`tests/*.test.ts`), model (`model/test_train.py`), browser (`tests/browser`). Titles start with case IDs, and `scripts/check.mjs` turns the logs into `submission/test-results.md`.
- `scripts/fresh.mjs` clean-copy run, `scripts/load.mjs` larger book, `scripts/record.mjs` film, `scripts/pack.mjs` PDFs and claim checks.
- Submission pack in `submission/`, notes in `docs/`.

## Order for a release
1. `npm.cmd run verify`  2. `npm.cmd run verify:fresh`  3. `npm.cmd run load`  4. `npm.cmd run record`  5. `npm.cmd run release:pack`. Repeat all five after an interface change. Look at `output/pdf/*.png` afterwards.

## Debugging pass, 19 Dec evening
- `tests/fuzz.test.ts`: seeded random actions with ledger and contact-rule invariants. Six seeds run in the suite. Longer search: `FUZZ_SEEDS=110 FUZZ_FROM=1000`.
- `tests/browser/regress.spec.ts`: the bugs found by probing, random clicking and slow loading.
- `server/db.ts` copies `node:sqlite` rows. Their null prototype cannot cross into a client component.
- Buttons and inputs that matter on first load use `useReady`, so an early tap is not lost.
- WebKit and Firefox require separate Playwright runs. Explicit tab stops now keep links reachable on Windows WebKit. See the review below.
- The owner's commit `72c398c` predates these fixes.

## Local review, 20 December 2026 IST

- All ten gates addressed. Local and emulated evidence is in [the release review](docs/release-review.md) and [the gate report](submission/evidence.md).
- 386 core tests passed. The deeper randomized run covered 300 seeds with 70 actions each. The separate reruns passed all 73 browser tests on each of Chromium, WebKit and Firefox. DP-113 and DP-119 remain unrun.
- Regenerated model evidence, all eight screenshots, captioned recording and PDFs. The combined PDF contains the concept first and eight slides. The recording stays outside Git.
- Copyable content is in [fields](submission/fields.md). Check signed-in rules and deadlines before attaching anything.

## Left for the owner
Portal submission, roster, college IDs, hosting, video upload, a physical phone test, a screen reader test, Tamil review, interviews, commit and push.

## Audit pass, 20 December 2026 IST
- 397 tests, 117 acceptance cases (DP-113 and DP-119 unrun), Firefox and WebKit 76 each. These replace the older counts above.
- Fixed: page reload closing the approval dialog (merged refreshes in `components/Shell.tsx`; Next.js mechanism not confirmed), body size limit, Secure cookie, touch targets, Reports menu entry, new start page.
- Open: hosting and video link for Round 2 (4 January 2027), real phone and screen reader checks, old sample workspaces are never deleted.

## 20 Dec, customer click-through

- Fixed: oversized uploads could reset the connection (server/api.ts drains the body, then 413 with Connection: close).
- Fixed: a menu link clicked while offline ended on the browser error page (components/Shell.tsx).
- `npm run verify`: 398 passed, 0 failed.
- Not rerun after these fixes: verify:fresh, load, record, release:pack, Firefox and WebKit. Submission video and PDFs predate them.
- Committed on feature/duepilot-sandbox, proposed to main as a pull request.
- Later on 20 Dec: stale-approval message and duplicate announcements fixed; verify 398/398, Firefox and WebKit 77/77, verify:fresh, record, load and release:pack all passed (acceptance 117 passed, 2 not run). Supersedes the "Not rerun" line above.

## 20 Dec, after the v1 push (tag round1 = 08da83b)

- Added: automatic follow-up (server/sequence.ts, off by default, 200 a day), schema version 2 (database/002.sql), content security policy, rate limit that needs DUEPILOT_PROXY_HOPS to trust addresses, .github/workflows/verify.yml.
- Fixed after review: today's follow-up list kept showing an invoice as scheduled after it was paid or cancelled (test in tests/sequence.test.ts).
- Verified: verify 414/414; Firefox and WebKit 79/79; verify:fresh and load passed; dev server opens Collections with no console errors. Journeys 97/97 ran before that fix.
- Content security policy still allows inline scripts, so it does not stop an injected one (nonces not done).
- The workflow passed on Ubuntu and Windows for pull request 1 (414 tests each). The walkthrough and submission pack were regenerated and verified on build `Zc7OjPWgUv9tYMvxOrz2c`. DP-113 and DP-119 remain unrun.
- Demo database backup from before the upgrade: .data/backup-before-v2/.
- Committed on feature/duepilot-sandbox, proposed to main as a pull request.
- 20 Dec 18:10 IST: owner deployed main to https://duepilot-five.vercel.app. Home loads; /api/v1/health and POST /api/v1/demo/sessions return 500. Vercel cannot run this app (needs a writable database and a separate worker).
- 20 Dec 18:30 IST: owner chose to merge pull request 1 with the submission files rebuilt at about 18:00, and to make a 3:00 narrated video (output/demo-video/, result submission/demo-3min.mp4).
- 20 Dec 18:50 IST: pull request 1 merged, main is 4939a46. Made submission/demo-3min.mp4 (git-ignored, exactly 3:00) and demo-3min.vtt. Rebuild from output/demo-video: voice.py, tune.py, cards.cjs, sound.py, film.cjs A 3221 and film.cjs B 3222, compose.py.
