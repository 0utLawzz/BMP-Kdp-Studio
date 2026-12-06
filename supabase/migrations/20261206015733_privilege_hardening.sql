-- Remove Supabase/default grants that exceed the app's required operations.
revoke all on public.books, public.research_records, public.tasks,
  public.drive_files, public.import_batches
from public, anon, authenticated;

grant select, insert, update, delete on public.books, public.research_records,
  public.tasks, public.drive_files, public.import_batches to authenticated;

-- Audit/activity records are read and appended only by the authenticated owner.
revoke all on public.activity_log from public, anon, authenticated;
grant select, insert on public.activity_log to authenticated;
drop policy if exists owner_update on public.activity_log;
drop policy if exists owner_delete on public.activity_log;
