# Project log

## 2026-12-06

- Approved stack: React + Vite + TypeScript, Supabase Auth/Postgres, Google Drive, private GitHub, Vercel hosting.
- Confirmed single owner; email/password and Google login; new dedicated Drive root folder.
- Created the local app shell, authentication screens/recovery flow, database migration, CI checks, smoke test and project documentation.
- Adapted the supplied Neo-Brutalism style guide with a new violet, mint and coral palette; its orange/teal palette was not reused.
- Supabase project `ehrydejzjsuenuupbqtv` is active in `ap-south-1`. Initial inspection showed no public tables or migrations.
- Applied migrations `20261206015544_foundation_schema` and `20261206015733_privilege_hardening`; they created the owner allowlist and six owner-scoped record tables with RLS. Owner allowlist remains empty.
- GitHub private repository `0utLawzz/bmp-kdp-studio` contains the local foundation on `main` at commit `6ddaa0bb9664e9d848231fac86070e9cc238b834`.
- Checks passed locally: Oxlint, TypeScript/Vite production build, one Vitest smoke test.
- No owner account was invited/created, no Google OAuth credentials configured, and no Drive folder or Vercel deployment created.
- Verified RLS is enabled for all seven tables, each application table has owner-only CRUD policies, anon cannot call the owner check, and activity_log grants only SELECT/INSERT to authenticated.
- Vercel account is on Hobby; deployment was held because Vercel restricts Hobby to non-commercial use and the Studio is for publishing business use.

