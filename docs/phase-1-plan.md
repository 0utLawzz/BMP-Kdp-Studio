# Phase 1: Foundation (complete)

Phase 1 established the app shell, owner access, the first protected database schema, CI checks, and a live static deployment.

## Completed

- React + Vite + TypeScript repository and responsive visual shell.
- Supabase Auth email/password sign-in and recovery flow; Google sign-in is wired in the app but requires provider setup.
- Single-owner allowlist and RLS-protected tables with append-only activity-log permissions.
- Owner bookshelf: list, search, add book idea, and change stage.
- GitHub Actions lint, typecheck, and production build checks.
- Cloudflare Pages deployment at [bmp-kdp-studio.pages.dev](https://bmp-kdp-studio.pages.dev/).
- Public repo description and website link. Social preview image is included at `public/social-preview.png`; GitHub upload is pending one Chrome extension file-access setting.

## Phase 1 acceptance checks

- `npm run lint`, `npx tsc -b`, and `npm run build` complete successfully.
- Signed-out users see sign-in; non-allowlisted accounts are denied by the database owner check.
- An allowlisted owner can load books, create one, search, and update its stage.
- CI passes and the main branch deploys to Cloudflare Pages.
- No service-role key or OAuth secret appears in the browser bundle or tracked files.

## Owner follow-up

1. Turn on Chrome extension **Allow access to file URLs** for ChatGPT, then tell me “ready”; I can finish the GitHub Social preview upload.
2. Before using Google sign-in, configure Google as a Supabase Auth provider and add the Studio’s deployed URL to the allowed redirect URLs.
3. Create the dedicated Google Cloud project and new Drive root folder only when starting the Drive integration; see `docs/roadmap.md`.

The app can be used without Google Drive or AI integrations. Scheduled jobs and old-data imports remain deferred.

