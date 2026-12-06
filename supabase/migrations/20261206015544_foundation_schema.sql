-- Single-owner allowlist. Provision the Auth user first, then add that UUID here
-- using the Supabase dashboard or a service-role migration step.
create table public.studio_owners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.studio_owners enable row level security;
revoke all on public.studio_owners from anon, authenticated;

create function public.is_studio_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.studio_owners
    where user_id = (select auth.uid()) and active = true
  );
$$;

revoke all on function public.is_studio_owner() from public, anon;
grant execute on function public.is_studio_owner() to authenticated;

create table public.books (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  status text not null default 'idea',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.research_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid references public.books (id) on delete set null,
  record_type text not null,
  title text not null,
  source_name text,
  source_url text,
  evidence jsonb not null default '{}'::jsonb,
  finding text not null default '',
  researched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid references public.books (id) on delete set null,
  title text not null,
  status text not null default 'todo',
  due_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.drive_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid references public.books (id) on delete set null,
  drive_file_id text not null,
  parent_folder_id text,
  name text not null,
  mime_type text,
  web_view_link text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (owner_id, drive_file_id)
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  source_name text not null,
  format text not null check (format in ('json', 'csv')),
  schema_version text not null,
  status text not null check (status in ('previewed', 'approved', 'applied', 'rolled_back', 'rejected')),
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  applied_at timestamptz,
  rolled_back_at timestamptz
);

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null,
  entity_type text not null,
  entity_id uuid,
  summary text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index research_records_owner_book_idx on public.research_records (owner_id, book_id);
create index tasks_owner_book_idx on public.tasks (owner_id, book_id);
create index drive_files_owner_book_idx on public.drive_files (owner_id, book_id);
create index import_batches_owner_created_idx on public.import_batches (owner_id, created_at desc);
create index activity_log_owner_created_idx on public.activity_log (owner_id, created_at desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array['books', 'research_records', 'tasks', 'drive_files', 'import_batches', 'activity_log']
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon', table_name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
    execute format(
      'create policy owner_select on public.%I for select to authenticated using (public.is_studio_owner() and owner_id = (select auth.uid()))',
      table_name
    );
    execute format(
      'create policy owner_insert on public.%I for insert to authenticated with check (public.is_studio_owner() and owner_id = (select auth.uid()))',
      table_name
    );
    execute format(
      'create policy owner_update on public.%I for update to authenticated using (public.is_studio_owner() and owner_id = (select auth.uid())) with check (public.is_studio_owner() and owner_id = (select auth.uid()))',
      table_name
    );
    execute format(
      'create policy owner_delete on public.%I for delete to authenticated using (public.is_studio_owner() and owner_id = (select auth.uid()))',
      table_name
    );
  end loop;
end;
$$;

-- Activity history is append-only through the application role.
revoke update, delete on public.activity_log from authenticated;
