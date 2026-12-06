# Project log

## 2026-12-06

- Approved stack: React + Vite + TypeScript, Supabase Auth/Postgres, Google Drive, GitHub, free-first static hosting. User selected Cloudflare Pages after Vercel Pro was unaffordable.
- Confirmed one owner initially; email/password and Google sign-in; new dedicated Drive root. Fresh start: discard old 15-book data and KDP Hub structure.
- Supabase project `ehrydejzjsuenuupbqtv` uses `ap-south-1`. Foundation migrations create `studio_owners` and six owner-scoped record tables with RLS; owner access is enforced with `is_studio_owner()`.
- Owner app account is provisioned and access check was completed. The deployed email/password login reached the bookshelf.
- GitHub repository `0utLawzz/bmp-kdp-studio` is public, default branch `main`; repo description and website URL now point to the live app. No license has been selected.
- Cloudflare Pages project `bmp-kdp-studio` deploys from GitHub `main` at `https://bmp-kdp-studio.pages.dev/`.
- Current app includes sign-in/recovery UI, owner bookshelf, create/search book, update stage, linked source notes and manual keyword observations with archive/restore. Google sign-in code is present; Google provider still needs configuration in Supabase.
- Repo metadata is updated. The user-supplied 1280×640 brand image is in `public/social-preview.png`, included in README, and uploaded as the GitHub Social preview; the preview was verified in repository settings.
- Current changes correct stale hosting/privacy documentation, add the project roadmap, and clarify Phase 1 status and owner setup steps.
- Owner setup still needed before Drive: enable the Drive API, configure OAuth consent/client, connect the Google provider in Supabase, set the deployed redirect URL, and create a new dedicated Drive root folder. The dedicated Google Cloud project now exists. No Drive files or folders have been changed.
- No old records were imported. No ads/promotions, scheduled automation, AI integrations, or SelfPub Go API assumptions.
- Checks previously passed on foundation: lint, TypeScript/Vite production build, CI smoke test. Re-run lint/typecheck/build for current code changes before merge; do not run destructive integration steps against live data.
- Implemented the first Phase 2 slice: per-book research notes with source, optional link, finding, and date; also invalidate stale book/research requests on auth transitions.
- Research notes and docs merged on `main` at `1ec73b6` (PR #2, CI passed). Archive/restore merged at `f21c11c` (PR #3, CI passed).
- Manual keyword observations use `research_records.record_type='keyword_observation'` and existing `evidence` JSONB within the owner RLS boundary; no new table/migration was needed. The UI compares the latest observation with the prior position for the same phrase.
- `npm run lint`, `npm run build`, and existing `npm test` passed locally for the archive feature. Live app returned HTTP 200 after research deploy; no test rows were inserted into owner production data.
- Community guidance files were added locally: `CONTRIBUTING.md`, `SECURITY.md`, issue templates, and PR template. No license is chosen; public visibility does not grant reuse rights.
- PR #4 merged at `43ace78` after CI passed, adding manual keyword observations and community guidance. GitHub's private vulnerability reporting setting and a license selection remain owner decisions.
- Keyword position comparison merged at `719aba4` after CI passed (PR #5).
- Per-book manual production checklist is the next local batch, using existing `tasks` table with RLS; no schema migration planned.
- PR #6 production checklist merged at `dd86369` after CI passed. The live app returned HTTP 200 after deployment.
- PR #7 structured JSON backup export merged at `fe7c095`; CI passed and the live app returned HTTP 200. Export includes the owner's structured records but excludes Drive contents and credentials.
- Next batch adds restore of version 1 Studio JSON backups: preview/validation, duplicate title detection, explicit apply, import batch records, and soft-archive undo. The feature accepts books, research notes, and checklist items; Drive references and activity history are not restored.
- Restore batch passed `npm run lint`, `npm run build`, `npm test` (the existing smoke test), and `git diff --check` locally; PR #8 merged at `b938e28`, GitHub Actions and the Cloudflare preview deployment passed.
- Manual CSV reports merged at `77ca850` after CI passed; export includes active books, research notes, and checklist items and escapes spreadsheet formula prefixes.
- PR #10 downloadable AI research prompt merged at `f4410cd` after CI and Cloudflare preview passed. The prompt stays local until the owner chooses to use it with an outside AI service; no provider key or API cost is required.
- PR #11 book editing and soft archive/restore merged to `main` at `0b87548` after CI passed. The live bookshelf keeps archived books in a separate recoverable view.
- Created the dedicated Google Cloud project `Bright Mindful KDP Studio` (`bright-mindful-kdp-studio`) in the owner’s second Google account. The existing Gemini project was left untouched. The Drive API/OAuth consent and OAuth client are not yet configured, and no Drive folder has been created.
- The Supabase connector currently returns permission denied for the supplied project under connected account links. No Supabase configuration was changed in this batch. Reconnect it to the account that owns the project if setup should continue through this chat.
- PR #12 updated the setup docs to reflect the new Google Cloud project and the owner steps still pending; GitHub Actions and the Cloudflare preview both passed before merge at `dedbd14`.
- Next: confirm the Drive API is enabled; configure Google consent and identity sign-in; regain Supabase project access; create the dedicated Drive folder; then implement and verify Drive references. Do not send secrets, tokens, reset links, or private folder IDs in chat. Scheduled automation stays deferred.

## Recovery reminder

Keep independent database exports and Drive copies. Supabase Free may pause inactive projects and has no automatic backup service. See `docs/architecture.md` for the manual recovery outline.





