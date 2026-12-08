# Spec: Automatic resume builder (website on Vercel)

Status: **approved 2026-12-08**
Date: 2026-12-08
Project folder: `~/Projects/resume-builder` (new, separate from car-screen)

## 1. The problem

A candidate has the facts of a career in their head or in an old document, but turning them into a clean, well-laid-out CV takes too much time: Word templates break when text grows, design tools are fiddly, and many online builders hide the download behind a paywall or a sign-up.

The idea: the candidate types in their details and free-text sections; the site does the layout, spacing, ordering and typography, and gives back a polished resume (PDF) straight away.

As you said, resume formats are well known. **The product's value is the experience**: how fast you get from nothing to a good PDF, how little you have to think about layout, and how much you trust it.

## 2. How others do it

| Product | Model | What they do well | Where they annoy users |
|---|---|---|---|
| Resume.io, Zety, Novoresume, Kickresume | Paid (often a "free" builder with a paid download) | Polished templates, guided steps, example phrases | Paywall at download, forced sign-up, upselling |
| Canva | Free / paid design tool | Many beautiful designs | Free-form design; two columns and icons often parse badly in ATS |
| FlowCV, Rezi | Freemium | Clean live preview; Rezi is ATS- and AI-focused | Limits on the free tier |
| [Reactive Resume](https://github.com/AmruthPillai/Reactive-Resume) | Open source (MIT), self-hostable | Live preview as you type, drag-and-drop section order, PDF/JSON/DOCX export, shareable links, JSON Resume import | Heavier to run (accounts, database, server-side PDF) |
| [JSON Resume](https://docs.jsonresume.org/schema) | Open standard | A common data format (basics, work, education, skills, projects…) that many themes and tools understand | A format, not a product |

Common pattern: **form on the left, live preview on the right, pick a template, download a PDF.** Users like the live preview and dislike paywalls and forced accounts.

## 3. What "good" looks like for a resume (the rules our templates must follow)

These are the rules most sources agree on ([Jobscan](https://jobscan.co/blog/20-ats-friendly-resume-templates/), [Toptal](https://www.toptal.com/resume/career-center/ats-friendly-resumes-formatting-examples-and-common-mistakes), [Enhancv](https://enhancv.com/blog/create-ATS-friendly-resume/)). Many applications are first read by an applicant tracking system (ATS), so the PDF must be machine-readable as well as nice to look at:

- **Real, selectable text in the PDF**, never an image of text. (A scanned or image PDF is unreadable to an ATS.) The test: you can select and copy the text.
- **Standard section headings**: Summary, Experience, Education, Skills, Projects, Certifications, Languages…
- **A single column is the safest layout.** Two-column designs can work if the PDF's reading order is right (Enhancv claims its own two-column layouts parse fine, but that is a vendor's test).
- **Common fonts at 10–12 pt for body text**, no text boxes, no tables for layout, no icons carrying meaning, and no contact details only in a header or footer.
- Reverse-chronological order within sections; consistent date formats.
- Length: 1 page for most, 2 for experienced people. The builder should show where page breaks fall.
- Regional differences: US "resume" (no photo, no date of birth) vs UK/EU/Pakistan/Middle East "CV" (a photo and personal details are common; A4 not Letter). **Paper size and an optional photo must be settings.**

## 4. What we would build (proposed v1)

### The experience
1. **Landing page**: one clear promise ("A polished CV in 10 minutes. Free, no sign-up"), a template preview and a "Start" button. Also "Import" (see below).
2. **Editor**: form on the left, **live preview on the right** (on a phone, tabs: Edit / Preview).
   - **Personal details**: name, title, email, phone, location, links (LinkedIn, GitHub, website), optional photo.
   - **Built-in sections** with sensible fields: Summary, Experience, Education, Skills, Projects, Certifications, Languages, Awards, Volunteering.
   - **Custom sections**: the candidate adds a section with any title and writes free text. Simple formatting (bullets, bold, links), written as plain text: lines starting with `-` become bullets.
   - Reorder sections by drag-and-drop, hide a section without deleting it.
   - Each entry has a "bullets" field: one achievement per line → laid out as bullet points.
3. **Templates**: 3–4 at launch, all ATS-safe: e.g. *Classic* (serif, single column), *Modern* (sans, accent colour, single column), *Compact* (dense, for 1 page) and maybe *Two-column* (marked "less ATS-safe"). Settings: accent colour, font, font size, A4/Letter, margins, photo on/off.
4. **"Automatic" layout help**, all without AI:
   - Auto-fit: try to keep it on 1 page by tightening spacing and font size within readable limits, and say so ("Fits on 1 page at 10.5 pt").
   - Page-break markers in the preview.
   - Gentle checks: missing email, a bullet over ~2 lines, dates not in order, an empty section, a summary that is too long, inconsistent date formats.
5. **Download PDF** (text-based, selectable, with correct reading order), plus **Export / Import JSON** (in JSON Resume format) so the candidate owns their data and can come back later.
6. **Saving**: everything autosaves in the browser (localStorage). No account in v1.

### Out of scope for v1 (possible later)
- User accounts and cloud sync across devices.
- AI writing help (see options in §6).
- Cover letters, shareable public resume links, DOCX export, many languages, payments.

## 5. Technical options

### 5.1 App framework
| Option | Pros | Cons |
|---|---|---|
| **Next.js (App Router) on Vercel** *(recommended)* | Native fit for Vercel, static pages + an API route if needed later (AI), large ecosystem | Slightly heavier than a plain SPA |
| Vite + React SPA (static) | Simplest, fully static | Adding server bits later (AI, accounts) means bolting on functions |

With either, the editor runs fully in the browser; the server does nothing with the candidate's data in v1.

### 5.2 Making the PDF (the most important technical choice)
| Option | How it works | Pros | Cons |
|---|---|---|---|
| **A. `@react-pdf/renderer` in the browser** *(recommended)* | Templates are written as React-PDF components; the PDF is drawn in the browser | Real text PDF, exact and repeatable layout, no server, works offline, free to run; preview = the real PDF | Own layout engine (a subset of CSS flexbox); fonts must be registered (needed for non-Latin scripts, e.g. Urdu/Arabic); some typography limits |
| B. HTML/CSS template + the browser's "Print → Save as PDF" | Template is a normal web page with print CSS | Easiest to design; full CSS | Output differs between browsers; the user has to use the print dialog (bad experience, especially on phones); headers/footers from the browser can appear |
| C. Headless Chromium on Vercel (`puppeteer-core` + `@sparticuz/chromium`) | Server renders the HTML template to PDF | Full CSS, identical everywhere | Big binary and known packaging problems on Vercel functions, cold starts, costs per download, **candidate data goes to the server** |
| D. Typst compiled to WebAssembly in the browser | Typesetting engine, very high typographic quality | Beautiful output | Young ecosystem, bigger download, templates in a different language; least proven of the four (not researched deeply) |

**Recommendation: A.** It gives a real, ATS-readable PDF with no server, keeps data private and costs nothing per download. The live preview shows the actual PDF (or an HTML twin of it), so what you see is what you get. Risk: React-PDF's layout limits; mitigated by keeping templates simple, which ATS rules want anyway. Fallback if A hits a wall: C for the download only.

### 5.3 Other pieces
- State: a small store (Zustand) + a typed schema (Zod) based on JSON Resume, persisted to localStorage.
- UI: Tailwind CSS + a component kit (shadcn/ui); drag-and-drop with dnd-kit.
- Tests: unit tests (Vitest) for the data model, import/export and auto-fit; end-to-end tests (Playwright): fill in a resume → download → check the PDF text can be extracted in the right order.
- Hosting: Vercel (free Hobby plan is fine for a static app; note that Hobby is for non-commercial use, so a paid plan would be needed if this ever earns money). Vercel Web Analytics for privacy-friendly page counts.

## 6. "Automatic" with AI? (decision needed)
"The resume builder will itself build the resume" can mean two things:

1. **Automatic layout** (no AI): you type the content, the site does all the design. This is v1 as proposed above. Free to run, private, predictable.
2. **Automatic writing** (AI): e.g. paste a messy free-text description of your career or an old CV and get structured sections; "improve this bullet"; tailor to a job advert. This is what Rezi/Kickresume sell.
   - Needs a server route and an LLM (e.g. Claude through the Vercel AI Gateway): **costs money per use**, needs rate limiting / bot protection (Vercel BotID) against abuse, and sends the candidate's personal data to a third party, which needs a privacy notice.
   - Quality risk: AI can invent or inflate facts; the user must review every change.

Recommendation: ship v1 without AI, and design the data model so an "AI assist" (paste text → structured resume) can be added as v2.

## 7. Risks
| Risk | Impact | Mitigation |
|---|---|---|
| PDF looks different from the preview | Trust lost | Preview renders the same React-PDF document (or tests compare both) |
| PDF not ATS-readable (wrong reading order, text as shapes) | Candidates rejected unseen | E2E test extracts text from the PDF and checks order; single-column defaults |
| Fonts: non-Latin names/text (Urdu, Arabic, accented names) render as boxes | Broken CVs | Register fonts with wide coverage (e.g. Noto); right-to-left text is a known React-PDF weak spot, **likely not in v1** |
| Data lost (browser storage cleared, another device) | Frustration | Clear "saved in this browser" note, JSON export, reminder to download a backup |
| Phone experience (small screen editing + preview) | Many users are on phones | Edit/Preview tabs, test on your iPhone |
| Too many features, slow to ship | — | v1 scope above; everything else listed as later |

## 8. What is and isn't feasible
- **Feasible and low risk:** form + live preview + 3–4 templates + text PDF in the browser + local save + JSON import/export, deployed on Vercel for free. Roughly a few focused working sessions.
- **Feasible with care:** auto-fit to one page, a two-column template that still parses well, phone layout.
- **Feasible but a separate decision:** AI writing help (cost, abuse, privacy), accounts and cloud sync (needs auth + database, e.g. Clerk/Supabase).
- **Hard / not in v1:** right-to-left scripts in the PDF, DOCX export identical to the PDF, importing an arbitrary old PDF CV accurately (that needs AI).

## 9. Decisions (2026-12-08)
- Spec approved.
- **No AI in v1.**
- **A4 is the default paper size** (Letter available as a setting); photo optional.
- **Public GitHub repo**, on condition that nothing personal or secret is ever in it (files or history): enforced by a privacy check in CI and before every push.
- Still open: product name / domain (working name `resume-builder`, `*.vercel.app` for now), free vs commercial later (assumed free/personal, so the Vercel Hobby plan), template inspiration.

## 9a. Original open questions
1. **AI or not in v1?** Recommendation: not in v1 (§6).
2. **Audience / region**: mainly Pakistan / UK / Middle East (A4, photo common) or US (Letter, no photo)? Decides the defaults. Recommendation: A4 default, photo optional.
3. **Name and domain**: a working name for the repo and the Vercel project? (Placeholder: `resume-builder`.) A custom domain, or `*.vercel.app` for now?
4. **Free forever, or a business later?** If commercial, Vercel Hobby isn't allowed and a privacy policy / terms matter sooner.
5. **GitHub**: a new public or private repo under your account?
6. **Templates**: any CV designs you like that we should take inspiration from (not copy)?

## Sources
- [PDF generation on the server: Puppeteer vs @react-pdf/renderer (DEV)](https://dev.to/iurii_rogulia/pdf-generation-on-the-server-puppeteer-vs-react-pdfrenderer-a-production-comparison-44cg)
- [Vercel community: @sparticuz/chromium-min on Vercel](https://community.vercel.com/t/sparticuz-chromium-min-working-with-vercel-for-pdf/7877)
- [Sanity answers: PDF generation with Next.js](https://www.sanity.io/answers/recommendations-for-generating-pdfs-from-sanity-data-using-nextjs-and-headless-browsers)
- [Building a PDF-exportable resume with React and Next.js (DEV)](https://dev.to/radzion/how-to-build-a-pdf-exportable-resume-with-react-typescript-and-nextjs-l8e)
- [Jobscan: ATS-friendly resume templates](https://jobscan.co/blog/20-ats-friendly-resume-templates/)
- [Toptal: ATS-friendly resumes, formatting and mistakes](https://www.toptal.com/resume/career-center/ats-friendly-resumes-formatting-examples-and-common-mistakes)
- [Enhancv: create an ATS-friendly resume](https://enhancv.com/blog/create-ATS-friendly-resume/)
- [Reactive Resume (GitHub)](https://github.com/AmruthPillai/Reactive-Resume) and [its JSON Resume guide](https://docs.rxresu.me/guides/json-resume-schema)
- [JSON Resume schema](https://docs.jsonresume.org/schema)
