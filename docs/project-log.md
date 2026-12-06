# Project log

## 2026-12-06 — Drive references merged; owner setup pending

- Implemented owner-driven Google Picker flow to select the existing dedicated root, create per-book folders, and link Drive files. The app stores Drive IDs/metadata only; document contents stay in Drive, and access tokens are held in memory only.
- Added the three public Google browser settings to `.env.example` and owner setup instructions for Google Cloud, Supabase, and Cloudflare Pages.
- PR #16 merged after local lint/build and GitHub Foundation checks passed. The public Cloudflare site responds and now serves the Drive folder controls.
- No Google consent, Supabase provider change, or hosting variable was configured. End-to-end Google/Drive consent remains pending issue #17 and the owner checklist in `docs/roadmap.md`.
- Used the supplied social image already present at `public/social-preview.png`; no duplicate media file was added.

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
- Owner setup still needed before Drive integration: enable the Drive API, configure OAuth consent/client, connect the Google provider in Supabase, and set the deployed redirect URL. The dedicated empty root folder was created in the second Google account; existing Drive files and folders were left unchanged.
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
- Created the dedicated Google Cloud project `Bright Mindful KDP Studio` (`bright-mindful-kdp-studio`) in the owner’s second Google account. The existing Gemini project was left untouched. The Drive API/OAuth consent and OAuth client are not yet configured. The empty Drive root folder `Bright Mindful Pages KDP Studio` was created in `net2outlawzz@gmail.com`; no existing files were opened, moved, renamed, or shared.
- The Supabase connector still does not expose project `ehrydejzjsuenuupbqtv`: the connected `net2outlawzz@gmail.com` link lists only the unrelated `Brandex-Client-Ledger` project. No Supabase configuration was changed. The owner needs to reconnect the Supabase connector to the account/organization that owns the Studio project.
- PR #12 updated the setup docs to reflect the new Google Cloud project and owner steps; PR #13 recorded the social-preview upload and clarified setup status. Both passed GitHub Actions and Cloudflare preview before merge; latest main is `5096415`.
- Next: finish Google owner setup tracked in issue #17, then verify Google sign-in, Drive consent, root selection, per-book folders, and file linking end to end. Keep secrets, tokens, reset links, and the private folder ID out of chat and GitHub. Scheduled automation stays deferred.

## Recovery reminder

Keep independent database exports and Drive copies. Supabase Free may pause inactive projects and has no automatic backup service. See `docs/architecture.md` for the manual recovery outline.







