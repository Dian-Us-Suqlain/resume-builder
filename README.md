# Resume Builder

A free, private resume builder. Type your details, pick a template, and download a polished,
ATS-friendly PDF. No account, no paywall, and **nothing you type leaves your browser**: the
resume is saved in the browser's own storage and the PDF is made on your device.

## Features

- Live preview of the exact PDF you'll download (A4 by default, US Letter optional)
- Four templates (Classic, Modern, Compact, Sidebar), accent colour, font, size and margins
- Built-in sections (Experience, Education, Skills, Projects, Certifications, Languages, Awards,
  Volunteering) plus custom sections written as free text (`- bullets`, `**bold**`, `_italic_`, links)
- Drag to reorder sections and entries (mouse, touch or keyboard), rename or hide sections
- Fit to one (or two) pages automatically, without going below 9.5 pt
- Friendly hints: missing contact details, dates out of order, long bullets and more
- Autosave, undo/redo, export/import as a [JSON Resume](https://jsonresume.org) file
- Works on phones (Edit / Preview tabs)

## Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

## Checks

```bash
npm run lint
npm run typecheck
npm test             # unit tests, including PDF text extraction per template
npm run test:e2e     # production build + Playwright (Chromium, WebKit, iPhone; Firefox in CI)
npm run privacy      # privacy check over files and history + gitleaks
npm run check        # all of the above
```

`npm run thumbnails` regenerates the template images in `public/templates/` (needs the app
running on port 3100).

## How it works

| Part | Where |
|---|---|
| Data model (JSON Resume + `meta`), tolerant parsing | `src/lib/resume/schema.ts` |
| Store, autosave, undo | `src/lib/resume/store.ts` |
| Import / export | `src/lib/resume/io.ts` |
| Free-text formatting | `src/lib/text/format.ts` |
| Templates (react-pdf) | `src/templates/index.tsx` |
| Fit to pages | `src/lib/layout/` |
| Hints | `src/lib/checks/` |
| Editor UI | `src/components/` |

Design decisions are in [`docs/specs/resume-builder.md`](docs/specs/resume-builder.md) and the
plan in [`docs/implementation/resume-builder/`](docs/implementation/resume-builder/).

## Licence

MIT for the code. Fonts (Lato, PT Serif, PT Sans) are under the SIL Open Font License; see
`public/fonts/LICENSES`.
