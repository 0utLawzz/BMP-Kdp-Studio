# Project roadmap

This is a simple owner-operated plan. The app already runs at [bmp-kdp-studio.pages.dev](https://bmp-kdp-studio.pages.dev/). Work is delivered in small GitHub changes and checked before each merge.

## Phase 1 — Foundation: complete

React/Vite/TypeScript app shell, Supabase authentication and owner allowlist, RLS-protected schema, GitHub CI, Cloudflare Pages deployment, and the initial owner bookshelf.

## Phase 2 — Research workspace: core manual workflow implemented

- Available now: expand a book card to add/review linked source notes and manual keyword observations with source name, optional source URL, finding, observation date, and optional approximate position; see changes against the previous recorded position; archive records and view/restore them later.
- Manual entry only; there is no automatic Amazon/SelfPub Go scraping.
- Later: dedicated book detail view and downloadable/simple reports across dated keyword observations.

## Phase 3 — Drive and file references: owner setup needed

Build Drive consent and file/folder references after the owner configures Google Cloud OAuth and creates the dedicated Studio root folder. The owner must have their Google account available for consent. Until then, the rest of the Studio works without file syncing.

## Phase 4 — Planning helpers: first slice implemented

Available now: per-book production checklist items with optional due date, complete/undo, and archive/restore; download a versioned JSON backup of structured records. The owner still creates, writes, formats, and publishes books manually. Later add simple manual report export and an import/restore flow with preview, validation, duplicate checks, owner approval, batch tracking, and rollback. No ads or promotions.

## Phase 5 — AI-assisted research and reporting

Only after the manual workflow is useful: add opt-in AI assistance for research summaries, source verification, keyword monitoring, and reports. Add cost controls, citations/source links, clear uncertainty, and owner review. Do not make AI a blocker for normal use.

## Later or deferred

- Import/export UI: only after versioned JSON/CSV schemas, preview, validation, duplicate detection, explicit approval, batch history, and rollback are designed.
- Scheduled automation: deferred until the owner asks and quotas, retry handling, cost, and failure notices are clear.
- Old 15-book data and KDP Hub structure: discard; no migration.
- Ads, promotions, team roles, public signup, assumed third-party APIs: out of scope.

## Owner steps when ready for Google Drive

1. In Google Cloud Console, create a dedicated project and enable the Drive API.
2. Configure OAuth consent with the owner as a test user and create a web OAuth client.
3. In Supabase Auth, enable Google provider and enter the client details. Use the exact callback shown in Supabase and add the deployed app URL to redirect allowlists.
4. Create a new Drive folder named `Bright Mindful Pages KDP Studio`; keep the folder ID private.
5. Tell the developer “Google sign-in and Drive setup are ready.” We’ll verify the OAuth flow and then implement Drive references using the narrowest practical permission.

If any step displays an error, send a screenshot with secrets and tokens hidden. Never paste OAuth secrets, reset links, access tokens, or service-role keys into chat or GitHub.





