# Step 1 — Repo, scaffold, privacy, CI, first deploy

## Tasks
1. **Git repo** in `~/Projects/resume-builder`: `git init -b main`; set the local `user.email` to the same GitHub no-reply address car-screen uses (copied directly between the configs, never printed or written to a file).
2. **Scaffold** with `create-next-app` (TypeScript, App Router, Tailwind, ESLint, `src/` dir, npm). Add Prettier, Vitest (+ Testing Library, jsdom), Playwright (Chromium, WebKit, Firefox projects + an iPhone-sized WebKit project).
3. **shadcn/ui** init; add only the components we use as we go.
4. **Repo hygiene files**
   - `.gitignore`: Next defaults + `.env*`, `.vercel/`, `private/`, `test-results/`, `playwright-report/`.
   - `LICENSE` (MIT, holder "resume-builder contributors" unless you want your public name on it).
   - `README.md` (what it is, run locally, privacy promise), `CHANGELOG.md`, `CONTRIBUTING.md` (privacy rules), `docs/review-checklist.md` (project rules for review-feature: privacy, ATS rules from spec §3, a11y).
5. **Privacy check**: `scripts/privacy-check.sh`, adapted from car-screen (home paths, non-no-reply emails, private keys, common token patterns such as `sk-`, `ghp_`, `vercel_`, and a ban on tracked `.env` files); `--history` mode checks every commit and its author/committer. Plus `npm run privacy` = script + `gitleaks detect` (gitleaks runs locally and in CI via its GitHub Action).
6. **npm scripts**: `dev`, `build`, `lint`, `typecheck`, `test` (Vitest), `test:e2e` (Playwright against `next build && next start`), `privacy`, `check` (all of the above).
7. **CI** `.github/workflows/ci.yml`: on push and PR, run install, lint, typecheck, unit, build, E2E (Playwright browsers cached) and the privacy check with full history (`fetch-depth: 0`).
8. **Vercel**: create the project from the GitHub repo (Git integration, so each PR gets a preview URL and `main` goes to production). This needs the repo on GitHub first, so it happens after your "commit and push". Until then, verify locally with `vercel build` / `next build`.
9. Empty shell pages: `/` (placeholder), `/builder` (placeholder), `/privacy`.

## Files
`package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `.github/workflows/ci.yml`, `scripts/privacy-check.sh`, `src/app/{layout,page}.tsx`, `src/app/builder/page.tsx`, `src/app/privacy/page.tsx`, repo docs above.

## Verify
- `npm run check` passes locally; `scripts/privacy-check.sh --history` passes.
- One trivial unit test and one Playwright smoke test (home page loads) pass.
- After the push: CI is green on GitHub and the Vercel URL serves the shell.

## Needs from you at this step
- The "commit" / "commit and push" answer, and that `gh` and `vercel` are logged in to your accounts (I'll check with `gh auth status` / `vercel whoami` and ask you to run `! vercel login` if not).
