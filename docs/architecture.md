# Architecture decisions

Status: approved direction; Phase 1 is being prepared.

## Decisions

- Fresh start. Do not import the old 15-book data or reuse the prior KDP Hub relationships/workflow.
- Private web app: React + Vite + TypeScript.
- Supabase Auth and PostgreSQL hold identity and structured records.
- Google Drive is the primary home for book documents. A new dedicated root folder will contain per-book folders; records retain Drive IDs.
- Vercel is the chosen static hosting target. The connected account is on Hobby, which Vercel restricts to personal/non-commercial use; this publishing studio requires an eligible Pro/Enterprise plan before deployment.
- New private GitHub repository; no old repository is presumed to be the source.
- Single owner at first, email/password and Google login, no public sign-up or team roles.
- SelfPub Go is a workflow inspiration and potential manual research source. No API is assumed.
- The owner creates and compiles books. AI research, verification, keyword monitoring, reporting, imports and scheduled automation are later phases.
- Free-first; the app and records must remain usable without AI.

## Data flow

The signed-in owner uses the web app. The app reads/writes structured records through Supabase with owner-scoped row-level security. Drive holds document bytes; the database stores Drive IDs and relationships. Drive authorization is a separate consent from Google sign-in. Later Drive API calls should be mediated server-side and use the narrowest feasible scope. The database does not store manuscript contents.

## Initial entities

`studio_owners`, `books`, `research_records`, `tasks`, `drive_files`, `import_batches`, and append-only `activity_log`. Every exposed record carries `owner_id`; use UUID primary keys, timestamps, soft archive fields and explicit foreign keys. Future imports require versioned JSON/CSV schemas, preview, validation, duplicate detection, owner approval, batch tracking and rollback/recovery.

## Security and account recovery

- Disable public sign-up in Supabase Auth. Provision the initial owner deliberately and add that Auth UUID to `studio_owners`.
- All application tables have RLS. The migration's owner check rejects authenticated users absent from the allowlist.
- Do not use editable user metadata for authorization. Do not put service-role keys, OAuth secrets, or tokens in the client bundle or Git.
- Recovery uses Supabase's reset email to the verified owner mailbox; keep that mailbox and Google account recovery methods current.
- Google identity sign-in grants basic identity only. Drive file access must have its own consent, purpose and scope.

## Google setup (later, owner controlled)

1. Create a dedicated Google Cloud project and enable Drive API.
2. Configure consent screen with owner contact and minimum scopes; use the owner as the development test user.
3. Configure OAuth client IDs and exact authorized origins/redirect URLs once Supabase and Vercel URLs are known.
4. Create the new Drive root folder and note its ID. Create per-book folders under it.
5. Request `drive.file` if the selected picker/create workflow supports it. Broader Drive scope requires a fresh review of necessity and Google's verification requirements.

## Backups / recovery

Export database dumps regularly with Supabase CLI and keep them outside Supabase. Supabase Free can pause after low activity and does not include automatic backups. For recovery: resume or create a project, apply checked-in migrations, restore the latest known-good dump, then reconcile Drive file IDs and folders from the dedicated Drive tree. Back up critical Drive documents independently; use Drive history/trash where applicable. Keep import originals and batch receipts for rollback.

## Hosting

Vercel serves the static SPA; Supabase remains the data/auth service. No server API is required for the Phase 1 shell. Before deployment, check the current Vercel plan terms, use eligibility, build limits, and whether the publishing business use requires a paid plan. Do not put privileged credentials in `VITE_` environment variables.

