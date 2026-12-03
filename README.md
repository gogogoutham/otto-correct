# otto-correct

A browser-based German vocabulary flashcard app for one English-speaking learner.
Cards are built from individual meanings of words, with part-of-speech grammar on the German side.

The plan and requirements live in the project's shared docs. This README covers running and deploying the app.

## Stack

SvelteKit (TypeScript) on Vercel, Postgres on Neon, Drizzle ORM, Tailwind CSS, Vitest.

## Local development

Requires Node 22+ and a Postgres 16 database.

```sh
cp .env.example .env      # set DATABASE_URL, ADMIN_USERNAME, ADMIN_PASSWORD
npm install
npm run db:migrate        # apply migrations in ./drizzle
npm run dev
```

Log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`. That pair creates the first account, and is ignored once any account exists.

Checks: `npm run lint`, `npm run check`, `npm test`.

### End-to-end tests

Playwright drives the built app (`vite preview`) in Chromium, on a desktop and a Pixel 7 viewport. One-time setup: `npx playwright install chromium`.

```sh
npm run test:e2e                      # build, serve on :4173 and run every spec
npx playwright test e2e/review.spec.ts --project desktop   # one file, one viewport
npx playwright test --ui              # watch and debug
```

- **Database:** the tests use their own database on the same server as `DATABASE_URL`, named after it with `_e2e` (e.g. `otto_e2e`), or `E2E_DATABASE_URL` if set. Every run drops and re-creates its schema, applies migrations and loads a dozen word-bank entries (see `e2e/global-setup.ts`), so it never touches your dev data.
- **Accounts:** each test runs as its own new user, so tests run in parallel without sharing cards. `e2e/auth.setup.ts` logs in through the form once and saves the session for the smoke spec.
- **Offline and on a fixed clock:** the server runs with `DICTIONARY_OFFLINE=1` (no kaikki.org requests) and the test users' time zone is a fixed UTC offset where it is around midday, so a run never crosses the user's midnight.
- Reports land in `playwright-report/`; open one with `npx playwright show-report`.

### Changing the schema

Edit `src/lib/server/db/schema.ts`, then run `npm run db:generate` and commit the new SQL file in `./drizzle`. Never edit an applied migration.

## Deploying (Vercel + Neon, free plans)

1. **Vercel:** sign up with GitHub, then **Add New → Project** and import this repo. The framework is detected as SvelteKit; `vercel.json` sets the build command.
2. **Neon:** in the Vercel project, open **Storage → Create Database → Neon** (or connect an existing Neon project). This adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to the project's environment variables.
3. **Environment variables** (Vercel → Settings → Environment Variables, Production):
   - `ADMIN_USERNAME` and `ADMIN_PASSWORD`: your first login.
4. **Deploy.** Production and preview builds run `npm run db:migrate` first. Each preview deployment has its own Neon branch, so a preview migrates only its own copy of the database; this relies on the Neon integration's Preview branch option being on.
5. Log in at the production URL, then delete `ADMIN_PASSWORD` from Vercel.

## Data and licences

Dictionary data comes from English Wiktionary via [kaikki.org](https://kaikki.org) (CC BY-SA 4.0) and example sentences from [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR). The app's `/about` page credits every source; see [`data/README.md`](data/README.md) for the details.
