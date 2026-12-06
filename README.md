# Bright Mindful Pages KDP Studio

![Bright Mindful Pages KDP Studio: research-first book planning](public/social-preview.png)

A private, single-owner workspace for planning KDP books through research and production. The owner creates and compiles books manually; the Studio keeps ideas, research notes, and progress organized. It is inspired by practical book-production workflows, not a copy of another product.

The project starts fresh. It does not reuse the previous 15-book dataset or KDP Hub structure. Ads, promotions, public sign-up, and team accounts are out of scope.

## Current status

- Live app: [bmp-kdp-studio.pages.dev](https://bmp-kdp-studio.pages.dev/)
- Hosting: Cloudflare Pages, connected to GitHub `main` for builds.
- Authentication and data: Supabase Auth and Postgres with owner-only row-level security.
- Current features: sign in, view/search/edit/archive/restore book ideas, change their stage, add/view research notes, manually record keyword checks and compare prior positions, manage per-book production checklist items, download/restore a structured JSON backup with duplicate checks and undo, download a CSV report, and download a research prompt for an AI service of your choice.
- Next: Google sign-in and Drive references after owner setup.
- The dedicated Google Cloud project exists, but Drive API/OAuth and the Supabase Google provider are not configured yet. Do not expect Google sign-in or documents to sync until the owner completes the setup steps in [`docs/roadmap.md`](docs/roadmap.md).

## Owner setup

The Studio is restricted to the owner allowlist; public registration is disabled. Sign-in uses email/password today. Google sign-in needs its provider setup completed in Supabase before it can be used. Drive access is a separate consent and will request the narrowest practical scope.

For local development, install Node.js 22 or later, then:

```sh
npm install
```

Copy `.env.example` to `.env.local`, add the Supabase project URL and publishable key, then run:

```sh
npm run dev
```

Before publishing code, run `npm run lint`, `npx tsc -b`, and `npm run build`. GitHub Actions runs these checks on pushes and pull requests.

## Security and data

- All browser-facing records are protected by owner-scoped RLS policies.
- Never put service-role keys, OAuth client secrets, or Google tokens in GitHub or browser `VITE_` variables.
- The repository is public, so its source and README image are public. No license is currently declared; public visibility does not itself grant permission to reuse the code.
- Supabase Free can pause inactive projects and does not include automatic backups. Keep independent database exports and recoverable Drive copies.
- No data from the former KDP Hub or its 15 books has been imported.

See [`docs/architecture.md`](docs/architecture.md), [`docs/roadmap.md`](docs/roadmap.md), and [`docs/project-log.md`](docs/project-log.md) for decisions, recovery notes, and progress. Contribution and security guidance is in [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`SECURITY.md`](SECURITY.md).





