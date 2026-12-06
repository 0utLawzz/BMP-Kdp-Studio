# Architecture decision record

Status: approved; implementation in progress. Last reviewed: 2026-12-06.

## Decisions

- **Product:** single-owner research-first KDP planning control center, starting from a clean slate. SelfPub Go workflows are inspiration; this is not a clone and no SelfPub Go API is assumed.
- **Frontend:** React + Vite + TypeScript, built as a static single-page app.
- **Identity and structured data:** Supabase Auth + Postgres. Email/password and Google sign-in are intended; public sign-up and team roles stay disabled. A single owner allowlist gates all app data.
- **Files:** Google Drive is the primary document store. The empty dedicated root folder already exists in the owner’s second Google account. The owner will authorize Drive separately from identity sign-in. Store stable Drive file IDs and relationships in Postgres; never mirror manuscript content into the database.
- **Hosting:** Cloudflare Pages, free-first static hosting connected to GitHub. Its free usage limits and current terms must be reviewed; free-tier commercial eligibility is not assumed. Static hosting means no persistent server or background jobs.
- **Repository:** public GitHub repo at `0utLawzz/bmp-kdp-studio`. Source is visible; no license has been chosen, so the repo should not be described as open-source licensed.
- **Control:** owner manually creates and compiles books. AI support is for research, verification, keyword monitoring, and reporting, with manual review. Ads/promotions and scheduled automation are excluded for now. The app must remain useful without AI.

## Data flow

Owner opens the Cloudflare Pages app → signs in through Supabase Auth → browser uses the public Supabase publishable key → Postgres RLS checks the owner allowlist on every row. For future Drive work, the owner grants the narrowest practical OAuth scope; the app stores a Drive file ID in Postgres while document bytes remain in Drive. Drive consent is separate from Google identity consent. No privileged key belongs in the browser.

## Initial records and security boundaries

The baseline schema contains `studio_owners`, `books`, `research_records`, `tasks`, `drive_files`, `import_batches`, and `activity_log`. UUIDs are primary identifiers; records use owner IDs, timestamps, foreign keys, and soft archive fields where applicable. Activity log supports authenticated select/insert only, with no update/delete grant. Every browser-exposed table has RLS and owner policies. Authorization uses the database allowlist and never editable user metadata.

Only build features on the tables that are needed. Avoid adding team/role abstractions or storing full document contents. Future import UI must use versioned JSON/CSV schemas, preview, validation, duplicate detection, explicit owner approval, import batch records, and rollback/restore guidance.

## Sign-in and recovery

Provision the owner in Supabase Auth, then add that Auth user UUID to `studio_owners`. Keep public sign-up disabled. Email/password recovery uses a reset link sent to the verified mailbox; recovery requires access to that mailbox and the Supabase dashboard as fallback. Keep Google account recovery methods current. Google identity sign-in only provides identity; Drive needs separate consent. OAuth consent must identify the app, request the smallest scopes, and use the correct deployed redirect URL. Google may require test-user setup or verification depending on requested scopes and audience.

## Google sign-in and Drive setup (owner-run)

The dedicated Google Cloud project `Bright Mindful KDP Studio` and an empty Drive root folder were created in the owner’s second Google account. The existing Gemini project was left untouched. The UI uses Google Identity Services and Google Picker with `drive.file`; the access token stays in module memory until expiry, with no refresh token or local-storage copy. The app lets the owner select the root folder, create per-book folders through the Drive API, and store stable file IDs/link metadata in `drive_files`. Document bytes stay in Drive. The app does not browse or scan unrelated Drive files.

Keep Google identity sign-in and Drive file permission as distinct consent purposes. One web OAuth client can serve the Supabase redirect and browser token flow when both the exact Supabase callback and deployed JavaScript origin are configured; the client secret belongs only in Supabase. The Drive feature requests `drive.file` when the owner picks the dedicated root folder, then creates per-book folders and stores stable Drive file IDs in `drive_files`. Avoid broader Drive scopes. Never share OAuth secrets, refresh/access tokens, or reset links in chat or source control.

## Import and recovery

No previous 15-book data or KDP Hub structure will be imported. When import tooling is built, it must present a preview, validation errors, duplicate matches, and a clear Apply action; keep each import batch and original file available so records can be restored or reapplied safely. Deletions should be soft archives unless the owner explicitly purges them.

Keep independent database exports outside Supabase and organize Drive backups separately. Supabase Free can pause inactive projects and does not provide automatic backups; export availability/retention can change by plan. Recovery: resume or recreate Supabase, apply checked-in migrations, restore a known-good database export, confirm the owner allowlist and RLS, then reconcile Drive IDs against the dedicated root. Test recovery using a copy before relying on it.

The app's owner-only **Download backup** action exports structured tables (books, research, tasks, Drive references, import batches, activity log) as a versioned JSON file to the owner's device. Store it in a private location. It does not include Drive document bytes or credentials. Restore accepts only this app's version 1 JSON format, validates required fields and limits size/counts, previews title duplicates, and requires an explicit Apply click. It adds books, research records, and tasks in batches; duplicate book titles are skipped with their linked notes/tasks. Drive references and activity history are not restored. Each import records inserted IDs in `import_batches`; undo soft-archives the newest applied import. If a write fails, the app attempts to soft-archive the records already written. This is a practical owner recovery aid, not an atomic database restore or substitute for independent exports.

The per-book AI research prompt is generated locally as a text download. Nothing is sent to an AI provider by the app. The owner chooses whether to share the prompt and notes elsewhere. There are no provider credentials, API costs, or automatic factual verification in this starter feature.

## Hosting and operations

Cloudflare Pages serves the static build and connects to GitHub `main`; current app URL is `https://bmp-kdp-studio.pages.dev/`. Supabase remains database/auth. GitHub Actions runs lint, typecheck, and build. Cloudflare Pages free limits, build limits, bandwidth/function limits, current acceptable-use terms, and commercial eligibility should be reviewed before relying on the free tier. Avoid provider-specific code so the static site can move if needed. No scheduled jobs, AI credentials, or production secrets are configured.




