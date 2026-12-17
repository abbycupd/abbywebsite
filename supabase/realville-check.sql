-- ============================================================================
-- Read-only. Run before and after supabase/realville.sql and compare: the only
-- differences should be rows whose name starts with rv_ (or "Realville ...").
-- Shows names and counts, never contents.
-- ============================================================================
select * from (
  select 1 as n, 'table' as kind, schemaname || '.' || tablename as name, case when rowsecurity then 'row security on' else 'ROW SECURITY OFF' end as detail
    from pg_tables where schemaname = 'public'
  union all
  select 2, 'policy', schemaname || '.' || tablename || ': ' || policyname, cmd || ' to ' || array_to_string(roles, ', ')
    from pg_policies where schemaname in ('public', 'storage')
  union all
  select 3, 'function', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', case when p.prosecdef then 'security definer' else 'invoker' end || ' ' || md5(p.prosrc)
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public'
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  union all
  select 4, 'trigger', c.relnamespace::regnamespace || '.' || c.relname || ': ' || t.tgname, case t.tgenabled when 'D' then 'DISABLED' else 'on' end
    from pg_trigger t join pg_class c on c.oid = t.tgrelid where not t.tgisinternal and c.relnamespace::regnamespace::text in ('public', 'auth', 'storage')
  union all
  select 5, 'bucket', id, case when public then 'public' else 'private' end from storage.buckets
  union all
  select 6, 'count', 'logins', count(*)::text from auth.users
  union all
  select 6, 'count', 'posts', count(*)::text from public.journal_posts
  union all
  select 6, 'count', 'notes admins', count(*)::text from public.profiles where is_admin
) x order by n, name;
