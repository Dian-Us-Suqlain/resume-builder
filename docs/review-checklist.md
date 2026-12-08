# Review checklist (project rules)

Used by the review step in addition to the general checklist.

## Privacy (public repo, private product)
- [ ] No real names, emails, phone numbers, addresses or home-folder paths in files, tests, fixtures or screenshots.
- [ ] No secrets or tokens; nothing new needs an environment variable.
- [ ] No code sends resume content anywhere (fetch/XHR/beacons/analytics payloads).
- [ ] `scripts/privacy-check.sh --history` and gitleaks pass.

## ATS-safe PDF
- [ ] Text in the PDF is real, selectable text in the visual reading order.
- [ ] Standard section headings by default; contact details in the page body.
- [ ] No icons or images carrying meaning; links are real links.
- [ ] `templates.test.tsx` covers any new template or section type.

## Experience
- [ ] Nothing the candidate typed can be lost: deletes are undoable, imports are undoable, reloads restore.
- [ ] Works on a phone width (Edit / Preview tabs, Download reachable).
- [ ] Keyboard and screen-reader usable; axe finds no serious or critical issues.
- [ ] Security headers (CSP) still allow the PDF engine and worker, and nothing else.
