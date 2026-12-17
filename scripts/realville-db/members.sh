#!/usr/bin/env bash
# Step 3. Gives two logins a key to Realville. Make the logins first, in
# Supabase under Authentication > Users. Addresses typed here go to the
# database and nowhere else.
source "$(dirname "$0")/lib.sh"
connect
read -r -p "Abby's login email: " A
read -r -p "Kerrie's login email: " K
live -At -v a="$A" -v k="$K" <<'SQL' || die "nothing has been changed."
set client_min_messages = warning;
begin;
create temp table want on commit drop as
  select id, 'abby' as person from auth.users where lower(email) = lower(trim(:'a'))
  union all select id, 'kerrie' from auth.users where lower(email) = lower(trim(:'k'));
do $$
begin
  if (select count(distinct id) from want) <> 2 or (select count(distinct person) from want) <> 2 then
    raise exception 'couldn''t find two different logins with those addresses';
  end if;
  if exists (select 1 from want w join public.profiles p on p.id = w.id where w.person = 'kerrie' and p.is_admin) then
    raise exception 'Kerrie''s login is a Notes administrator; it should only open Realville';
  end if;
end $$;
delete from public.rv_members;
insert into public.rv_members (user_id, person) select id, person from want;
commit;
select person || ': has a key' || case when p.is_admin then ' (also the Notes administrator)' else '' end from public.rv_members m left join public.profiles p on p.id = m.user_id order by 1;
SQL
