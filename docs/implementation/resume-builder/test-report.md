# Test report: resume-builder
2026-12-09 00:02 · no commits yet (main, files staged for the privacy check) · uncommitted changes: yes (whole project)

Stack detected: Next.js 16.5 / Node 26.5 (no `docs/testing.md`; checks taken from `package.json` and the plan).

| # | Check | Command | Result | Detail |
|---|---|---|---|---|
| 1 | Unit tests | `npm test` | PASS | 72 passed, 1 skipped (the PDF dump helper, runs only with `DUMP_DIR`); 8 files. Includes reading each template's PDF text back (4 templates × 3 samples) and a real fit-to-one-page render |
| 2 | Type check | `npm run typecheck` | PASS | `tsc --noEmit`, no errors |
| 3 | Lint | `npm run lint` | PASS | ESLint, 0 problems |
| 4 | Production build | `npm run build` | PASS | Compiled; 8/8 static pages; routes `/`, `/builder`, `/privacy`, `/robots.txt`, `/sitemap.xml` all static (○) |
| 5 | End-to-end | `npx playwright test` | PASS | 44 passed, 1 skipped (keyboard reordering on the iPhone profile, by design). Projects: Chromium, WebKit (desktop Safari), iPhone 15 (WebKit). Each test fails on any console error, so CSP blocks would show |
| 6 | End-to-end, Firefox | `PW_FIREFOX=1 npx playwright test --project=firefox` | NOT RUN | Playwright's Firefox 159 build exits at launch on macOS 27.2: `Could not find profile folder` (same outside the sandbox). Runs in CI on Ubuntu |
| 7 | Privacy check (tracked files) | `bash scripts/privacy-check.sh` | **FAIL** | 2 email addresses, neither personal: see Failures |
| 8 | Privacy check (history) | `bash scripts/privacy-check.sh --history` | NOT RUN | No commits yet |
| 9 | Secret scan (what would be committed) | `gitleaks git --staged --pre-commit .` | PASS | 594 KB scanned, no leaks. (A scan of the whole folder flags 6 generated preview keys inside `.next/`, which is git-ignored build output) |
| 10 | Preview speed, 1-page resume, CPU slowed 4× | Playwright + CDP throttling | PASS | edit → preview redrawn in 565–606 ms including the 350 ms typing pause (≈ 250 ms of work; target ≈ 300 ms) |
| 11 | Preview speed, fit-to-one-page (2-page sample), CPU slowed 4× | same | **ABOVE TARGET** | 976–1082 ms including the 350 ms pause (≈ 630–730 ms of work, up to 4 renders on the main thread). Result correct: "Fits on 1 page at 9.5 pt" |
| 12 | Real iPhone | — | NOT RUN | iPhone 14 Pro is connected, but this is a website: Safari on the phone can't be driven from here. Covered by the iPhone 15 WebKit profile (#5); to be checked by hand at hand-over |

**Verdict:** 1 failed (privacy check: two non-personal email addresses), 1 above target (fit-to-page preview speed on a slow CPU); Firefox and the real iPhone not checked (reasons above).

## Not run
- Firefox E2E: Playwright Firefox does not start on macOS 27.2 locally; CI runs it.
- Privacy check with history: there are no commits yet; it runs in CI and before the first push.
- Real iPhone: website in Safari, not automatable here; the iPhone-sized WebKit run passed.

## Failures
**#7 Privacy check**: `bash scripts/privacy-check.sh`
```
privacy-check: email address(es) found:
public/fonts/LICENSES/Lato-OFL.txt:1:<the Lato foundry's contact address>
src/lib/text/format.ts:8:<a short example address in a code comment>
privacy-check: FAILED
```
Both are false positives for personal data (the font foundry's address in its required licence text, and an example in a code comment), but the check must pass: the licence folder needs an allow rule, and the comment should use an `example.com` address.

**#11 Preview speed with fitting**: not a failure of correctness; with fitting on, a slow phone waits about 0.7 s for the preview. Typing stays possible but the page can feel busy during those renders. To weigh in the review (options: remember the last fitting level to start the search there, or move rendering into a Web Worker as the plan allows).

## Follow-up (after this run)
- #7 fixed: `public/fonts/LICENSES/` is exempt from the email rule (licence text must stay verbatim), in both the files and history modes; the comment now uses an `example.com` address. Rerun: `privacy-check: OK`.

## Re-run after the review fixes (2026-12-09 00:08)
| # | Check | Command | Result | Detail |
|---|---|---|---|---|
| 1 | Unit tests | `npm test` | PASS | 79 passed, 1 skipped |
| 2 | Type check | `npm run typecheck` | PASS | no errors |
| 3 | Lint | `npm run lint` | PASS | 0 problems |
| 4 | Production build | `npm run build` | PASS | 8/8 static pages |
| 5 | End-to-end | `npx playwright test` | PASS | 47 passed, 1 skipped (Chromium, WebKit, iPhone) |
| 7 | Privacy check | `bash scripts/privacy-check.sh` | PASS | `privacy-check: OK (100 files)` |
| 9 | Secret scan | `gitleaks git --staged --pre-commit .` | PASS | no leaks found |
| 11 | Fit-to-page preview, CPU 4× slower | Playwright + CDP | PASS | 625–784 ms including the 350 ms pause (≈ 275–435 ms of work, was 630–730) |

Still not run: Firefox (local launch failure, runs in CI), history privacy check (no commits yet), real iPhone (at hand-over).

## CI on GitHub (first push, 2026-12-09)
First run failed in **End-to-end tests** (58 passed, 4 failed, 1 flaky):
- Firefox (4 tests): `CSP: blocked a JavaScript eval ... (Missing 'unsafe-eval')`. Cause: Zod 4 probes `Function("")` to see if it may compile faster validators; Chromium and WebKit block it silently. Nothing broke (the PDF checks in those tests had passed), but the error is real. Fixed with `z.config({ jitless: true })`; the E2E helper now reports CSP violations in every browser, which reproduced it in Chromium locally before the fix.
- WebKit keyboard reordering (flaky on the slower runner): the test now waits for each drag step to register instead of fixed pauses. A toast test also waits for the page to load before tapping. Both: 50/50 passes locally across Chromium, WebKit and iPhone.
