# Project log

## 2026-12-06

- Approved stack: React + Vite + TypeScript, Supabase Auth/Postgres, Google Drive, GitHub, free-first static hosting. User selected Cloudflare Pages after Vercel Pro was unaffordable.
- Confirmed one owner initially; email/password and Google sign-in; new dedicated Drive root. Fresh start: discard old 15-book data and KDP Hub structure.
- Supabase project `ehrydejzjsuenuupbqtv` uses `ap-south-1`. Foundation migrations create `studio_owners` and six owner-scoped record tables with RLS; owner access is enforced with `is_studio_owner()`.
- Owner app account is provisioned and access check was completed. The deployed email/password login reached the bookshelf.
- GitHub repository `0utLawzz/bmp-kdp-studio` is public, default branch `main`; repo description and website URL now point to the live app. No license has been selected.
- Cloudflare Pages project `bmp-kdp-studio` deploys from GitHub `main` at `https://bmp-kdp-studio.pages.dev/`.
- Current app includes sign-in/recovery UI, owner bookshelf, create/search book, and update stage. Google sign-in code is present; Google provider still needs configuration in Supabase.
- Repo metadata is updated. User-supplied 1280×640 brand image is in `public/social-preview.png` and included in README. GitHub Social preview upload is pending because the ChatGPT Chrome extension cannot access local files until “Allow access to file URLs” is enabled.
- Current changes correct stale hosting/privacy documentation, add the project roadmap, and clarify Phase 1 status and owner setup steps.
- Owner setup still needed before Drive: Google Cloud project, Drive API/OAuth consent, Supabase Google provider, deployed redirect URL, and a new dedicated Drive root folder. No Drive files or folders have been changed.
- No old records were imported. No ads/promotions, scheduled automation, AI integrations, or SelfPub Go API assumptions.
- Checks previously passed on foundation: lint, TypeScript/Vite production build, CI smoke test. Re-run lint/typecheck/build for current code changes before merge; do not run destructive integration steps against live data.
- Implemented the first Phase 2 slice: per-book research notes with source, optional link, finding, and date; also invalidate stale book/research requests on auth transitions.
- Validation for this change: `npm run lint` and `npm run build` passed locally. GitHub CI and live UI confirmation are pending merge/deployment.
- Next: verify research note workflow on the deployed app; then continue Drive setup/integration after owner OAuth steps, followed by reports and manual planning helpers. Schedule automation remains deferred.

## Recovery reminder

Keep independent database exports and Drive copies. Supabase Free may pause inactive projects and has no automatic backup service. See `docs/architecture.md` for the manual recovery outline.

