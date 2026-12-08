# Step 2 — Data model, store, autosave, import/export, text formatting

## Schema (`src/lib/resume/schema.ts`, Zod)
Based on the [JSON Resume](https://docs.jsonresume.org/schema) shape, so export/import is a standard format:
- `basics`: name, label (job title), email, phone, url, image (photo as a data URL, kept small), location {city, region, countryCode}, profiles [{network, username, url}], summary.
- Lists, each item with a stable `id`: `work`, `education`, `skills`, `projects`, `certificates`, `languages`, `awards`, `volunteer`. Bullets are stored as `highlights: string[]`.
- Ours, kept under JSON Resume's `meta` so other tools ignore it:
  - `meta.customSections`: [{id, title, content}], where `content` is the candidate's free text.
  - `meta.layout`: `sectionOrder: SectionKey[]`, `hidden: SectionKey[]`.
  - `meta.settings`: template, accentColor, font, fontSize (pt), paper (`A4` default | `LETTER`), margins, showPhoto, dateFormat.
  - `meta.version` (schema version) for migrations.
- Dates are kept as the candidate typed them (`2021-03`, `2021`, `Present`); a `parseDate` helper normalises them for sorting and checks.

## Store (`src/lib/resume/store.ts`, Zustand)
- Actions: update field, add/remove/duplicate/move entry, add/rename/remove custom section, reorder/hide sections, update settings, reset, load (import).
- **Autosave** via Zustand `persist` to `localStorage` key `resume-builder:v1`, with `migrate` for future schema versions. Debounced; shows "Saved in this browser" state.
- Undo/redo (small history, ~50 steps) because accidental deletes are the worst experience. Delete is undoable instead of using confirm dialogs.

## Import/export (`src/lib/resume/io.ts`)
- Export: download `resume.json` (valid JSON Resume + our `meta`).
- Import: file picker or drag-and-drop; accepts our files and plain JSON Resume files from other tools; validates with Zod in tolerant mode (unknown fields dropped, missing fields defaulted), adds `id`s, reports what couldn't be read. Max size limit (e.g. 2 MB) to protect the page.

## Free-text formatting (`src/lib/text/format.ts`)
A tiny, safe parser (no HTML, no Markdown library) turning the candidate's text into blocks:
- Lines starting with `-`, `•` or `*` → bullet items; blank line → new paragraph.
- `**bold**`, `_italic_`, and bare URLs/emails → links.
- Output is a small typed tree (paragraph | list | text runs) that both the PDF templates and the editor hint text use. Never rendered as HTML, so nothing can be injected.

## Tests (Vitest)
- Schema: defaults, A4 default, tolerant parsing of a real-world JSON Resume sample, rejection of garbage.
- Store: each action; persistence round-trip; migration from a fake `v0`.
- IO: export → import gives a deep-equal resume; JSON Resume from another tool imports; oversize file rejected.
- Formatter: bullets, nested markers, bold/italic edge cases, URLs, empty input, very long lines.
- `parseDate` and date ordering.

## Fixtures
`src/fixtures/`: three **invented** sample resumes (junior one-pager, experienced two-pager, one with many custom sections), with `@example.com` emails. Used by tests, the landing page and the template gallery.
