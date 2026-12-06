# Bright Mindful Pages KDP Studio

![Bright Mindful Pages KDP Studio: research-first book planning](public/social-preview.png)

A private, single-owner workspace for planning KDP books through research and production. The owner creates and compiles books manually; the Studio keeps ideas, research notes, and progress organized. It is inspired by practical book-production workflows, not a copy of another product.

The project starts fresh. It does not reuse the previous 15-book dataset or KDP Hub structure. Ads, promotions, public sign-up, and team accounts are out of scope.

## Current status

- Live app: [bmp-kdp-studio.pages.dev](https://bmp-kdp-studio.pages.dev/)
- Hosting: Cloudflare Pages, connected to GitHub `main` for builds.
- Authentication and data: Supabase Auth and Postgres with owner-only row-level security.
- Current features: sign in, view/search/edit/archive/restore book ideas, change their stage, add/view research notes, manually record keyword checks and compare prior positions, manage per-book production checklist items, download/restore a structured JSON backup with duplicate checks and undo, download a CSV report, and download a research prompt for an AI service of your choice.
- Next: finish Google OAuth/provider setup and add the three public Drive settings to Cloudflare Pages.
- Drive references are implemented: the owner can select the dedicated root folder, create per-book folders, and link Drive items. Google Cloud OAuth consent, API enablement, Supabase’s Google provider, and hosting settings are owner setup steps; until they are complete, Drive buttons remain unavailable.

## Owner setup

The Studio is restricted to the owner allowlist; public registration is disabled. Sign-in supports email/password and Google after the Google provider is set up in Supabase. Drive access is separate consent and uses Google's `drive.file` scope. Drive access tokens stay in memory and are not saved in the database or browser storage.

For local development, install Node.js 22 or later, then:

```sh
npm install
```

Copy `.env.example` to `.env.local`, add the Supabase project URL and publishable key, then add the three Google values when Drive setup is complete. The OAuth client ID, restricted browser API key, and Cloud project number are public app settings, not secrets. Then run:

```sh
npm run dev
```

Before publishing code, run `npm run lint`, `npx tsc -b`, and `npm run build`. GitHub Actions runs these checks on pushes and pull requests.

## Security and data

- All browser-facing records are protected by owner-scoped RLS policies.
- Never put service-role keys, OAuth client secrets, or Google tokens in GitHub or browser `VITE_` variables.
- Google Picker's browser API key must be restricted to the Studio site and `docs.google.com`, and to the Google Picker API (plus Drive API for direct requests).
- The repository is public, so its source and README image are public. No license is currently declared; public visibility does not itself grant permission to reuse the code.
- Supabase Free can pause inactive projects and does not include automatic backups. Keep independent database exports and recoverable Drive copies.
- No data from the former KDP Hub or its 15 books has been imported.

See [`docs/architecture.md`](docs/architecture.md), [`docs/roadmap.md`](docs/roadmap.md), and [`docs/project-log.md`](docs/project-log.md) for decisions, recovery notes, and progress. Contribution and security guidance is in [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`SECURITY.md`](SECURITY.md).






