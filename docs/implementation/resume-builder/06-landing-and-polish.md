# Step 6 — Landing page, privacy page, quality polish

## Landing (`/`)
- One clear promise: "A polished CV in minutes. Free, no sign-up, your data stays in your browser."
- Template gallery: page-1 images of the four templates with a fixture resume, generated at build time or committed as optimised images (so the landing page doesn't load the PDF engine).
- Buttons: **Start from scratch**, **Try with a sample**, **Import JSON**. If a saved resume exists: **Continue where you left off**.
- Short "How it works" (3 steps) and "Why it's ATS-friendly".
- Static page, fast: Lighthouse performance ≥ 95 and accessibility ≥ 95 on mobile.

## Privacy page (`/privacy`)
Plain language: nothing is uploaded; data is in this browser's storage; how to delete it (Start over / clear site data); cookieless page-view analytics only.

## Polish
- **Accessibility**: axe checks in Playwright on `/` and `/builder` (no serious/critical violations); keyboard-only run-through.
- **Security headers** in `next.config.ts`: Content-Security-Policy (self only; `blob:` for PDFs and the pdf.js worker; `data:` for the photo), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (camera etc. off).
- **SEO/meta**: title, description, Open Graph image, `robots.txt`, `sitemap.xml`, favicon.
- **Analytics**: Vercel Web Analytics (cookieless). Custom events only for "pdf_downloaded" and "template_selected" with no resume content.
- Error boundary around the preview: if rendering fails, show a friendly message and keep the editor usable, with the data intact.
- Browser support check: Chrome, Safari, Firefox (desktop); Safari on iPhone.

## Tests
- E2E: landing buttons route correctly; "Continue" appears only when data exists; privacy page reachable from both pages.
- axe tests; a Lighthouse CI run (local, not gating CI if it's flaky — results go in the test report).
