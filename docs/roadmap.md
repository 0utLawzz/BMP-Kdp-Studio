# Project roadmap

This is a simple owner-operated plan. The app already runs at [bmp-kdp-studio.pages.dev](https://bmp-kdp-studio.pages.dev/). Work is delivered in small GitHub changes and checked before each merge.

## Phase 1 — Foundation: complete

React/Vite/TypeScript app shell, Supabase authentication and owner allowlist, RLS-protected schema, GitHub CI, Cloudflare Pages deployment, and the initial owner bookshelf.

## Phase 2 — Research workspace: core manual workflow implemented

- Available now: expand a book card to add/review linked source notes and manual keyword observations with source name, optional source URL, finding, observation date, and optional approximate position; see changes against the previous recorded position; archive records and view/restore them later.
- Book records can be edited and soft-archived/restored from a separate bookshelf view.
- Manual entry only; there is no automatic Amazon/SelfPub Go scraping.
- Later: dedicated book detail view and downloadable/simple reports across dated keyword observations.

## Phase 3 — Drive and file references: code ready; owner setup needed

Available: select the dedicated root folder in Google Picker, create a per-book folder, and link Drive files to a book. The app stores only file metadata/IDs in Supabase; document contents remain in Drive. It requests Google's `drive.file` scope and keeps the access token in memory only. The empty dedicated Studio root folder already exists in the owner’s second Google account.

Owner setup is still required before these controls work: enable the Drive API and Google Picker API, configure a Google OAuth web client and consent screen, enable the Google provider in the correct Supabase project, and add the three public Drive settings to Cloudflare Pages. Google identity sign-in and Drive access remain separate consent requests. The Supabase connector currently cannot access the supplied project; reconnect it to the second account if you want the provider setup completed through this chat.

## Phase 4 — Planning and recovery helpers: first slices implemented

Available now: per-book production checklist items with optional due date, complete/undo, and archive/restore; download a versioned JSON backup; preview and restore Studio backup JSON with validation, duplicate-title checks, owner confirmation, import batches, and soft-archive undo; download active books, research notes, and checklist items as a simple CSV report. The restore is intentionally limited to books, research notes, and checklist items; Drive links and activity history are excluded. The owner still creates, writes, formats, and publishes books manually. No ads or promotions.

## Phase 5 — AI-assisted research and reporting: owner-controlled starter available

Available starter: download a per-book research prompt with evidence/citation requirements, uncertainty labels, and owner review instructions. The app does not send book data to an AI provider; the owner chooses whether to use the downloaded prompt elsewhere. Later, if desired, add an in-app AI integration only after the owner chooses a provider and controls its key and cost. Include citations, uncertainty, and manual review. Do not make AI a blocker for normal use.

## Later or deferred

- CSV import and full import-history browser: deferred; current import accepts only the Studio's own version 1 JSON backup format and undo targets the newest applied import.
- In-app AI provider connection: deferred until the owner chooses a provider and accepts its cost/data-sharing terms; a local prompt download is available now.
- Scheduled automation: deferred until the owner asks and quotas, retry handling, cost, and failure notices are clear.
- Old 15-book data and KDP Hub structure: discard; no migration.
- Ads, promotions, team roles, public signup, assumed third-party APIs: out of scope.

## Recovery notes

Keep downloaded JSON backups in a private place outside the app. Restore adds records and skips books whose title already exists, including duplicates inside the selected file. It does not overwrite existing records. The latest applied import can be undone by moving its added records to the archive. Database writes are batched; if a batch fails, the app attempts to archive records already saved and records the outcome. Review the bookshelf before retrying after an error.

## Owner steps when ready for Google Drive

1. In the existing Google Cloud project `Bright Mindful KDP Studio` on the second account, enable **Google Drive API** and **Google Picker API**. If Google shows Terms, review and accept them yourself.
2. Configure the Google Auth consent screen with the Studio name and owner account as a test user; keep it in testing while it is owner-only. Create a **Web application** OAuth client with the app's authorized JavaScript origin `https://bmp-kdp-studio.pages.dev` and the exact Supabase callback URL shown in Supabase Auth → Google provider. Do not guess the callback. Use this client ID for the browser Drive setting and its client ID/secret for Supabase's Google provider. Keep the client secret only in Supabase.
3. In Supabase Auth, enable Google provider with the client ID and secret. Add `https://bmp-kdp-studio.pages.dev/**` to the allowed redirect URLs. The Supabase connector currently cannot access the supplied project; reconnect it to the second account if you want provider setup completed through this chat.
4. Create a browser API key. Restrict websites to `https://bmp-kdp-studio.pages.dev/*` and `https://docs.google.com/*`; restrict APIs to Google Picker API and Drive API. Add these public settings in Cloudflare Pages → project → Settings → Variables and Secrets, for Production and Preview as appropriate: `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY`, `VITE_GOOGLE_CLOUD_PROJECT_NUMBER` (the Cloud project number, not its name or ID). Redeploy after saving.
5. In the app, choose the existing folder named `Bright Mindful Pages KDP Studio`. The picker selection grants this app access to the selected folder under the narrow `drive.file` scope. Then create a folder for a book and link files. If a Drive action succeeds but saving its link fails, use the picker to link that existing item again.
6. Never send client secrets, tokens, reset links, or the private folder ID in chat. If you see an error, share a screenshot with credentials and account details hidden.

If any step displays an error, send a screenshot with secrets and tokens hidden. Never paste OAuth secrets, reset links, access tokens, or service-role keys into chat or GitHub.







