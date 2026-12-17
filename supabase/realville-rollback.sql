-- ============================================================================
-- Takes Realville out again. Touches nothing whose name doesn't start with rv_,
-- apart from its own three picture policies. The notes CMS is not affected.
--
-- THIS DELETES EVERYTHING WE SAVED IN REALVILLE. Export from the Town Hall (or
-- run scripts/realville-db/backup.sh) first.
--
-- Pictures: empty and delete the "realville" bucket in the dashboard
-- (Storage > realville) afterwards. Supabase doesn't let SQL delete files.
-- The two logins stay until you remove them under Authentication > Users.
-- ============================================================================
begin;
drop policy if exists "Realville members can see pictures" on storage.objects;
drop policy if exists "Realville members can add pictures" on storage.objects;
drop policy if exists "Realville members can remove their own pictures" on storage.objects;
drop function if exists public.rv_save(text, jsonb);
drop table if exists public.rv_records;
drop function if exists public.rv_guard();
drop table if exists public.rv_members cascade;
drop function if exists public.rv_person();
commit;
