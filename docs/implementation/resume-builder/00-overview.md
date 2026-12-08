# Implementation plan: resume builder v1 — overview

Status: **approved 2026-12-08, implemented**
Spec: [`docs/specs/resume-builder.md`](../../specs/resume-builder.md) (approved 2026-12-08)

## Goal
A free website on Vercel where a candidate fills in their details and free-text sections, sees a live preview, and downloads a polished, ATS-readable A4 PDF. No AI, no accounts, no server handling of personal data. Everything runs in the browser.

## Decisions this plan builds on
- No AI in v1. A4 default (Letter is a setting), photo optional.
- Public GitHub repo: **nothing personal or secret, ever** (see "Privacy rules" below).
- PDF made in the browser with `@react-pdf/renderer` (spec §5.2, option A).
- Working name `resume-builder`, hosted on `resume-builder-*.vercel.app` until you pick a name/domain.
- Assumed non-commercial, so the Vercel Hobby plan is fine.

## Architecture
```
Browser only
 ┌──────────────┐  edits   ┌──────────────────────┐  debounced  ┌────────────────────┐
 │ Editor (form)│ ───────▶ │ Resume store (Zustand│ ──────────▶ │ PDF document       │
 │ sections,    │          │ + Zod schema)        │             │ (@react-pdf, one   │
 │ settings     │ ◀─────── │ autosave→localStorage│             │ component per      │
 └──────────────┘  state   └──────────────────────┘             │ template)          │
        ▲                        │  import/export JSON Resume   └─────────┬──────────┘
        │ hints                  ▼                                         │ blob
 ┌──────────────┐          ┌──────────────┐               ┌───────────────▼─────────┐
 │ Checks       │          │ Auto-fit     │◀── page count │ Preview (pdf.js pages)  │
 │ (pure funcs) │          │ (density)    │               │ + Download button       │
 └──────────────┘          └──────────────┘               └─────────────────────────┘
Vercel: static hosting only (no API routes in v1)
```
The preview shows **the actual PDF** (rendered to canvas with pdf.js), so the preview and the download are always identical.

## Stack
Next.js (App Router, TypeScript, all pages static) · Tailwind CSS + shadcn/ui · Zustand · Zod · dnd-kit · `@react-pdf/renderer` · `pdfjs-dist` (preview, and text extraction in tests) · Vitest · Playwright · ESLint/Prettier · npm. Library versions: the latest stable at scaffolding time, pinned by `package-lock.json`.

## Steps (each is its own file)
| # | File | What | Verified by |
|---|---|---|---|
| 1 | [01-setup.md](01-setup.md) | Repo, scaffold, privacy check, CI, first deploy of an empty shell | CI green, privacy check passes, Vercel preview URL loads |
| 2 | [02-data-model.md](02-data-model.md) | Schema, store, autosave, JSON Resume import/export, text-formatting parser | Unit tests |
| 3 | [03-templates-and-pdf.md](03-templates-and-pdf.md) | Fonts, 4 templates, PDF rendering, preview, download | Unit + E2E PDF text tests |
| 4 | [04-editor.md](04-editor.md) | The editor UI: sections, custom sections, reorder/hide, settings, phone layout | Component + E2E tests |
| 5 | [05-autofit-and-checks.md](05-autofit-and-checks.md) | Fit-to-one-page, page-break info, content hints | Unit tests (pure functions) + E2E |
| 6 | [06-landing-and-polish.md](06-landing-and-polish.md) | Landing page, sample resume, privacy page, accessibility, security headers, analytics | E2E + axe + Lighthouse |
| 7 | [07-test-review-handover.md](07-test-review-handover.md) | test-feature, review-feature, iPhone check, hand-over, docs | Reports in this folder |

Step 3 comes before step 4 on purpose: the PDF engine is the biggest technical risk, so we prove it early with sample data before building the form around it.

## Privacy rules (public repo)
- No real personal data anywhere: sample resumes use invented people and `@example.com` addresses.
- No credentials: there are none in v1 (no API keys needed). `.env*`, `.vercel/` and anything under `private/` are git-ignored.
- Commits are made with your **GitHub no-reply address** (set in the repo's local git config, copied from car-screen's setting; your real address never appears in history).
- `scripts/privacy-check.sh` (adapted from car-screen's) runs in CI and before every push: it blocks home-folder paths, emails other than no-reply/example, private keys and token patterns. `gitleaks` (already installed on this Mac) runs over the full history as well.
- The product itself: a candidate's data never leaves their browser. Analytics is cookieless page counts only (Vercel Web Analytics), and never includes form contents.

## Definition of done (v1)
- From an empty browser: fill in a resume, choose a template, download an A4 PDF whose text can be selected and extracted in the right reading order.
- Reload the page: everything is still there. Export JSON, clear the data, import the JSON: identical resume.
- Works in Chrome, Safari and Firefox on desktop, and in Safari on your iPhone.
- CI green (lint, types, unit, E2E, build, privacy); test and review reports written; deployed to a Vercel production URL.

## Open items (do not block the plan)
- Product name and domain (we can rename the Vercel project and repo later at no cost).
- Template inspiration from you, if any; otherwise I design the four described in step 3.
- Before the first push I will ask you **"commit" or "commit and push"**, as always.
