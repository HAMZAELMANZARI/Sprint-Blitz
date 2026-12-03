-- Realtime: publish workspace-scoped tables so clients can subscribe with
-- RLS-filtered postgres_changes. Safe to run multiple times.

do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['tasks', 'task_checklist_items', 'task_comments'] loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end $$;

alter table public.tasks replica identity full;
alter table public.task_checklist_items replica identity full;
alter table public.task_comments replica identity full;
