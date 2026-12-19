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
1. `npm.cmd run verify`  2. `npm.cmd run verify:fresh`  3. `npm.cmd run record`  4. `npm.cmd run release:pack`. Any change to the interface means doing all four again. Look at `output/pdf/*.png` afterwards.

## Debugging pass, 19 Dec evening
- `tests/fuzz.test.ts`: seeded random actions with ledger and contact-rule invariants. Six seeds run in the suite. Longer search: `FUZZ_SEEDS=110 FUZZ_FROM=1000`.
- `tests/browser/regress.spec.ts`: the bugs found by probing, random clicking and slow loading.
- `server/db.ts` copies `node:sqlite` rows. Their null prototype cannot cross into a client component.
- Buttons and inputs that matter on first load use `useReady`, so an early tap is not lost.
- WebKit and Firefox are not part of `verify`. Their browsers were downloaded to the session scratchpad, which is temporary. WebKit does not Tab to links by default, so the keyboard cases fail there.
- The owner's commit `72c398c` predates these fixes.

## Left for the owner
Portal submission, roster, college IDs, hosting, video upload, a physical phone test, a screen reader test, Tamil review, interviews, commit and push.
