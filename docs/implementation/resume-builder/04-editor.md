# Step 4 — Editor UI

Route: `/builder`. Desktop: form left (scrolls), preview right (sticky). Below ~900 px: **Edit / Preview** tabs with a floating Download button.

## Structure (`src/components/editor/`)
- **Top bar**: template picker (thumbnails), settings popover (accent colour, font, size, A4/Letter, margins, photo on/off), Undo/Redo, "Saved in this browser", menu (Import JSON, Export JSON, Start over, Load sample), Download PDF.
- **Personal details** card: name, title, email, phone, location, links (add rows), photo upload (crop to a square in the browser, resized to ≤ 400 px, stored as a data URL), summary.
- **Section cards** in `sectionOrder`, each collapsible, with a drag handle (dnd-kit, also keyboard-operable), hide/show toggle and rename for the heading.
  - List sections (Experience, Education, Projects…): entries as sub-cards with their fields; add / duplicate / delete (undoable, with a toast "Deleted — Undo") / drag to reorder; "Achievements" textarea where **one line = one bullet**.
  - Skills: name + optional keywords, entered as comma-separated text.
- **Add section** button: pick a built-in section that isn't shown yet, or **Custom section** (title + free-text box using the step-2 formatting; a short help line shows `- bullet`, `**bold**`).
- Inputs autosave on change; no Save button.

## Experience details that matter
- Focus moves to the first field of a newly added entry; Enter in a single-line field doesn't submit anything.
- Clear empty states ("Add your first job"); placeholder examples written in good resume style ("Cut checkout time by 30% by…").
- Date fields: free text with a hint ("2021-03 or Mar 2021", "Present" checkbox).
- Everything is keyboard and screen-reader usable (labels, focus rings, `aria-live` for "Saved" and hints).
- Nothing is lost on a reload, and nothing is sent anywhere.

## Files
`src/app/builder/page.tsx`, `src/components/editor/{TopBar,PersonalCard,SectionList,SectionCard,EntryCard,CustomSectionCard,SettingsPopover,TemplatePicker,PhotoInput}.tsx`, `src/components/ui/*` (shadcn).

## Tests
- Component tests (Testing Library): adding/removing/reordering entries updates the store; hide keeps data; custom section text reaches the store unchanged.
- E2E (desktop Chromium + iPhone-sized WebKit): start empty → fill personal details, one job with 3 bullets, education, a custom section → preview shows the text → reload → still there → download → the PDF text contains all of it. Reorder by keyboard. Undo a delete.
