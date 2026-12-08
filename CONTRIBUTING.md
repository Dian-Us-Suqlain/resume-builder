# Contributing

## This repository is public: keep it free of personal data

- **No real personal data.** Sample resumes, tests and screenshots use invented people,
  `@example.com` emails, `example.com` links and UK drama phone numbers (07700 900xxx).
- **No credentials.** v1 needs no API keys. `.env*`, `.vercel/` and `private/` are git-ignored
  and blocked by the privacy check.
- **Commit with your GitHub no-reply address** (`git config user.email <id>+<user>@users.noreply.github.com`).
  The privacy check rejects any other author address in the history.
- Run `npm run privacy` before every push. CI runs it on every push too.

## Product rules

- A candidate's data never leaves their browser: no server routes receive resume content,
  and analytics never include it.
- Templates must follow the ATS rules in the spec (§3): real text, standard headings,
  contact details in the body, reading order matching the visual order.
- Every template change keeps `src/templates/templates.test.tsx` green (it reads the PDF text back).
