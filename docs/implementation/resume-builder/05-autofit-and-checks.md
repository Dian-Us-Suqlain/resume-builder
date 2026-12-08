# Step 5 — Auto-fit and content hints (the "automatic" part, without AI)

## Auto-fit (`src/lib/layout/autofit.ts`)
- A **density** level 0–5 maps to concrete values: font size (from the chosen size down to a floor of 9.5 pt), line height, section spacing, margins (floor 12 mm).
- Toggle "Fit to one page" (default on when the resume is just over 1 page; never shrinks below the floors).
- Algorithm: binary search over density levels, rendering and counting pages (`pageCount(resume, density)` injected, so the algorithm is a pure, testable function). At most 3 extra renders, only after typing settles; result cached per content hash.
- The UI reports the outcome: "Fits on 1 page at 10.5 pt" or "Doesn't fit on 1 page even at the smallest readable size — 1.3 pages. Try shortening…". Same for a 2-page target if the candidate picks it.

## Content hints (`src/lib/checks/`)
Pure functions `(resume) → Hint[]` (`{level: info|warn, section, entryId?, message}`), shown next to the field and in a small "Suggestions" list. None of them block the download.
- Missing name, email or phone; email or URL that looks malformed.
- Section with no entries is shown (empty headings).
- Experience/education not in reverse-chronological order; end date before start date; mixed date styles.
- A bullet longer than ~2 printed lines; an entry with more than ~6 bullets; a summary over ~80 words.
- Bullet starting with "Responsible for" → suggest a result-focused verb (static advice text, no AI).
- Photo shown while paper is Letter (US conventions) → info hint.
- Text containing characters the selected font can't render (e.g. Urdu script) → warning.
- Sidebar template chosen → info: "two-column layouts are slightly less ATS-safe".

## Tests
- Auto-fit with a fake page counter: finds the lowest density that fits; respects floors; reports "can't fit"; stops after the render budget.
- One test per hint, plus "the clean fixture produces no warnings".
- E2E: the experienced fixture at 1.2 pages with fit-to-one-page on → exactly 1 page in the downloaded PDF and the message says so.
