# Review: resume-builder
2026-12-09 · working tree (no commits yet; all 100 staged files) · 100 files

| # | Severity | Where | Finding | Status |
|---|---|---|---|---|
| 1 | Major | `src/lib/resume/io.ts` (import) | A valid JSON Resume file whose only content was a summary, projects, certificates, languages, awards, volunteering or a job title was rejected ("No resume details were found") | Fixed: one shared `resumeHasContent()` in `schema.ts` (test added) |
| 2 | Major | `src/components/builder/Builder.tsx` (`#new`) | "Start a new one" on the landing page did nothing when the saved resume had only a summary or skills (two different "has content" tests) | Fixed: same shared check |
| 3 | Major | `src/lib/resume/store.ts` `hasSavedResume` | A resume with only skills, projects, custom sections etc. counted as empty, so the landing page offered "Try with a sample", which replaces it | Fixed: same shared check (test added) |
| 4 | Minor | `src/lib/checks/index.ts`, `dates.ts` `sortKey` | "May 2021 – 2021" got a false "end date is before the start date" warning | Fixed: a year-only end date counts as December (tests added) |
| 5 | Minor | `src/lib/resume/dates.ts` `parseDate` | Any word starting like a month was read as one: "Junior 2021" was printed as "Jun 2021" | Fixed: only real month names and abbreviations (test added) |
| 6 | Minor | `src/templates/index.tsx` (Sidebar) | "CONTACT" heading drawn even with no contact details | Fixed |
| 7 | Minor | `src/components/landing/LandingActions.tsx` | Re-choosing the same file after a failed import did nothing; size not checked before reading | Fixed |
| 8 | Minor | toasts (`TopBar`, `Builder`, `ListSection`, `SectionList`, `actions.ts`) | A toast's Undo undid whatever happened last, e.g. typing done after a delete, not the delete it names | Fixed: `undoAction()` hides Undo as soon as history moves on (E2E test added) |
| 9 | Minor | `src/templates/index.tsx` `withScheme` | `javascript:` (or other) schemes from an imported file became clickable PDF links; `site.dev:8080` lost its link | Fixed: only http(s)/mailto clickable, host:port gets https:// (test added) |
| 10 | Minor | `src/lib/pdf/pipeline.ts`, `autofit.ts` | Fit-to-page preview took ≈ 0.7 s of work per keystroke on a 4× slowed CPU (test report #11) | Fixed: the search starts from the last fitting level (2 renders instead of up to 4); re-measured ≈ 0.28–0.44 s (tests added) |
| 11 | Minor | `src/components/builder/TopBar.tsx` menu | "Load a sample resume" didn't say it replaces your resume | Fixed: "Replace with a sample resume"; toast says Undo restores it |
| 12 | Note | `docs/implementation/resume-builder/00-overview.md` | Plan status still "waiting for approval" | Fixed |
| 13 | Note | plan step 3 / step 4 | Not done as planned: a Playwright visual snapshot per template (pixels differ between macOS and the CI's Ubuntu, so it would flap), and separate component tests (the E2E tests cover the same behaviour in real browsers). shadcn/ui wasn't used; small own form components instead (fewer dependencies) | Left: your call whether you want them |
| 14 | Note | spec §4 "inconsistent date formats" hint | Replaced by something better: the PDF writes every readable date the same way ("Mar 2021"), and only unreadable dates get a hint | Left as built; say if you want the original hint |

**Verdict:** ready for testing. All fixes are re-tested (see the end of the test report).

## Checklist
- Matches the spec and plan: ok, deviations listed in #13 and #14.
- Correct on real inputs: #1–#5 (fixed); empty resume, damaged/old saved data, and huge or broken files are tested.
- Errors: ok. Preview errors show a plain message and keep the editor; download and import failures show a toast.
- Concurrency and lifetimes: ok. Debounced builds with a generation counter; pdf.js documents destroyed; one shared build per resume version for preview and download; toast timers are harmless.
- Builds that differ: ok. Tested on the production build; analytics only loads on Vercel (`process.env.VERCEL`).
- Secrets and privacy: ok. No keys; resume content is never sent anywhere (no API routes; analytics sends the template name only); privacy check and gitleaks pass.
- Untrusted input: #9 (fixed). Imports go through tolerant Zod parsing with a 2 MB cap; the photo must be an embedded image; free text is never rendered as HTML.
- Tests: ok. 79 unit tests and 47 E2E (Chromium, WebKit, iPhone); new tests for every fix.
- Performance: #10 (fixed).
- Docs: README, CONTRIBUTING, CHANGELOG, review checklist done; feature pages and troubleshooting are due in step 7, after your live test.
- Fits in: ok.
- Leftovers: ok. `src/test/dump.test.tsx` is kept on purpose (skipped unless `DUMP_DIR` is set, for looking at template PDFs).

### Project rules (`docs/review-checklist.md`)
- Privacy (public repo, private product): ok.
- ATS-safe PDF: ok. The text read back from each template is checked in tests, and the main column comes first in Sidebar.
- Experience: ok, plus #8. Deletes, imports and samples are undoable, and the phone layout is tested; axe finds no serious issues on `/`, `/builder` and `/privacy`.
- Security headers: ok. The CSP allows the PDF engine (`wasm-unsafe-eval`, `blob:` worker); a test asserts the headers.

## Built-in code review
`/code-review` on the project found 9 issues, which became #1–#9 above. All 9 were confirmed by reading the code paths, and all 9 are fixed. #9 overlapped with a finding from this pass, and the fix was widened to also keep host:port links.

## Seen nearby (not changed)
- The tabs (Content/Design, Edit/Preview) are buttons with `role="tab"` but without arrow-key movement or `tabpanel` links. axe doesn't flag it, but a full tabs pattern would be nicer for screen-reader users.
- The "Country" field is stored in JSON Resume's `countryCode`, which other tools expect to hold a 2-letter code. That's harmless here but could surprise another tool.
- Next.js inline scripts need `'unsafe-inline'` in the CSP. Nonces would make every page dynamic, so it was kept static.
