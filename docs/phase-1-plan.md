# Phase 1 execution checklist

Phase 1 establishes a secure foundation only. It excludes feature dashboards, book workflow screens, calculators, AI, scheduled jobs, import UI and production deployment.

1. **Repository foundation** — new private repo, README, architecture, security/recovery and project log. Verify visibility is private and the fresh-start boundaries are documented.
2. **App shell** — React/Vite/TypeScript, responsive app shell and environment template. Verify local start/build and absence of credentials in tracked files.
3. **Database baseline** — versioned migration and owner-scoped RLS for every exposed table. Verify migration applies and a non-allowlisted user cannot read/write records.
4. **Authentication** — email/password, Google identity sign-in, sign-out and password recovery; public signup disabled; owner allowlist enforced. Verify both login methods and denied access for any non-owner.
5. **Health check** — report UI/backend configuration status without revealing keys. Verify unavailable backend is reported safely.
6. **CI/basic checks** — install, lint, typecheck and production build on each change. Verify clean checkout passes.
7. **Owner review and project log** — record decisions, checks, known limits and next step. Owner follows setup/recovery instructions before any deployment.

## Current external setup

- The private GitHub repository now contains the foundation source on `main`.
- The Supabase project exists and the foundation schema migration is applied. The owner allowlist is empty; Auth providers and an owner account still need setup.
- Google Cloud project, Google Drive root folder, Vercel project and deployment have not been created.
- The connected Vercel account is on Hobby. Its terms exclude commercial projects; deploy only after the account is on an eligible Pro/Enterprise plan or the hosting choice changes.

