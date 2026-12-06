# Bright Mindful Pages KDP Studio

Private, single-owner web app foundation for organizing publishing research and book work. This project starts fresh; it does not import the previous 15-book dataset or KDP Hub structure. The interface adapts the supplied Neo-Brutalism reference with a distinct violet, mint and coral palette.

## Phase 1 status

- In progress: React + Vite + TypeScript app shell and repository documentation.
- Supabase project and RLS-protected schema baseline exist; the foundation source is in the private GitHub repository. Authentication providers and owner allowlist, Google Drive, and Vercel deployment remain pending.
- Excluded from Phase 1: dashboard features, book workflows, calculators, AI, scheduled jobs, import UI and production deployment.

## Local setup

1. Install Node.js 22 LTS or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` only after a Supabase project is configured; fill in the publishable URL and key from the Supabase dashboard.
4. Run `npm run dev`.

Never put a Supabase service-role key, Google OAuth secret, or access token in a `VITE_` variable or commit it to Git.

## Checks

Run `npm run lint`, `npx tsc -b`, and `npm run build` before merging foundation changes.

See `docs/` for architecture decisions, setup requirements, security boundaries, recovery and the Phase 1 checklist.

