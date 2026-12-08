# Step 7 — Test, review, hand over, docs

Following the workflow in `~/.claude/CLAUDE.md`.

1. **Test** (`test-feature` skill): `npm run check` (lint, types, unit, build, E2E in Chromium/WebKit/Firefox), privacy check with history, gitleaks. **iPhone**: open the Vercel preview URL (or the dev server on the local network) in Safari on your connected iPhone. Check editing, Edit/Preview tabs, multi-page preview and PDF download into Files. Output goes to `test-report.md` in this folder.
2. **Review** (`review-feature` skill) against the spec, this plan and `docs/review-checklist.md` (privacy, ATS rules, accessibility). Fix confirmed findings, test again; `review-report.md` goes in this folder.
3. **Hand over**: the Vercel URL, and what to try: build your own CV from scratch on the phone and laptop, try each template, fit-to-one-page, export/import, reload, and check the PDF text by copy-pasting it.
4. **Docs** after your live test: `README.md` (with screenshots made from the invented sample), `docs/features/*.md` (editor, templates, PDF, auto-fit, import/export), `docs/troubleshooting.md` (lost data, fonts, iOS download), `CHANGELOG.md` 0.1.0, spec/plan status updated.
5. **Push** only when you say "commit and push". Commits use the no-reply address and carry no Claude attribution lines.

## Deliverables in this folder
`test-report.md`, `review-report.md`.
