#!/usr/bin/env bash
# Step 2. Adds Realville's own tables, rules and private picture store.
# It won't start without a verified backup from the last day. It all happens in
# one go: if anything that isn't Realville's would change, the whole thing is
# undone and the database is left exactly as it was.
source "$(dirname "$0")/lib.sh"
B="$(newest_backup)"
[ -n "$B" ] && [ -f "$B/VERIFIED" ] && [ -n "$(find "$B/VERIFIED" -mtime -1)" ] || die "no verified backup from the last day. Run backup.sh first."
connect
echo "Backup: $B"
read -r -p "Add Realville to the Notes database now? Type yes: " Y; [ "$Y" = yes ] || die "nothing has been changed."
CHECK="$(sed -e 's/^--.*$//' "$ROOT/supabase/realville-check.sql")"
{
  echo "set client_min_messages = warning; begin; set local lock_timeout = '10s';"
  echo "create temp table rv_before on commit drop as $CHECK"
  cat "$ROOT/supabase/realville.sql"
  echo "create temp table rv_after on commit drop as $CHECK"
  cat <<'SQL'
do $$
declare odd text;
begin
  select string_agg(coalesce(b.name, a.name), ', ') into odd
  from rv_before b full join rv_after a on a.kind = b.kind and a.name = b.name and a.detail is not distinct from b.detail
  where (a.name is null or b.name is null) and coalesce(b.name, a.name) !~* '(^|\.|: )(rv_|realville)';
  if odd is not null then raise exception 'something outside Realville would have changed, so nothing was done: %', odd; end if;
end $$;
commit;
select 'added: ' || string_agg(tablename, ', ') from pg_tables where schemaname = 'public' and tablename like 'rv\_%' and rowsecurity;
SQL
} | live -At || die "nothing has been changed: it was all undone."
echo "Done. The notes are exactly as they were. Next: members.sh"
