# Step 3 — Fonts, templates, PDF, preview, download

This is the riskiest part, so it comes before the editor: it is proven with the fixture resumes first.

## Fonts
- Self-hosted in `public/fonts/` (no third-party font requests): open-licence (SIL OFL) families with wide Latin and Latin Extended coverage so accented names work, e.g. **Inter** (sans), **Source Serif 4** (serif), **Lato** or **IBM Plex Sans** (alternative). Each with regular/italic/bold; licence files kept in `public/fonts/LICENSES/`.
- Registered with `Font.register`; hyphenation turned off (`Font.registerHyphenationCallback`) so words aren't split oddly.
- Non-Latin scripts (Urdu/Arabic, right-to-left) are **not in v1** (spec §7); the hints in step 5 warn if text contains characters the font can't show.

## Templates (`src/templates/<name>/`)
All share building blocks (`Section`, `Entry`, `Bullets`, `RichText` from the step-2 formatter) and read layout from `settings`:
1. **Classic**: serif, single column, centred name, rules between sections.
2. **Modern**: sans, single column, accent colour on name and headings.
3. **Compact**: tighter spacing, small caps headings; built for one page.
4. **Sidebar**: two columns (skills/languages/links on the side). The UI labels it "less ATS-safe". Main column content comes first in the PDF so the reading order stays right.

ATS rules from spec §3 apply to all four: real text, standard headings (rename allowed, sensible default), contact details in the body (not a header/footer), no icons carrying meaning, links as real PDF links. Page numbers only on 2+ pages. PDF metadata: title = "Name — Resume", author = name, no producer leaks.

## Rendering pipeline (`src/lib/pdf/`)
- `renderResume(resume) → Blob` with `pdf()` from `@react-pdf/renderer`, loaded with dynamic import (client only, kept out of the landing page bundle).
- Re-render debounced (~400 ms after typing stops); the previous preview stays visible until the new one is ready; the latest-wins rule drops outdated renders.
- If rendering on the main thread makes typing lag (target: render under ~300 ms for a 2-page resume on a mid-range phone), move it into a Web Worker. Measured in this step, decided with numbers.

## Preview (`src/components/preview/`)
- The rendered PDF is shown page by page on `<canvas>` via `pdfjs-dist` (worker bundled locally), scaled to the panel width. This avoids the browser's own PDF viewer, which on iPhone Safari shows only the first page of a PDF inside a page.
- Page count and "page 2 starts here" are visible.

## Download
- "Download PDF" → `resume-<name>.pdf` from the same blob the preview shows. On iOS this opens the share sheet / Files, which is checked on your iPhone.

## Tests
- Unit: each template renders every fixture without errors; the output has the expected page count (approximate, with a range).
- **ATS test (key):** generate the PDF for each template × fixture, extract text with `pdfjs-dist` in Node, and assert: name and email are present; section headings appear in the right order; in Sidebar the main column comes before side content; no text is missing (every highlight string from the fixture is found).
- E2E: on `/builder` with a fixture loaded, the preview shows N canvases; Download produces a file with `%PDF` header and extractable text.
- A small visual snapshot (Playwright screenshot of page 1 per template) to catch layout breaks, with a tolerance.
