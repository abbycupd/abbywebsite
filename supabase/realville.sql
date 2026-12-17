-- ============================================================================
-- Realville (/kerrie) private storage.
--
-- Safe to run in the same Supabase project as the notes CMS: it only adds
-- things whose names start with rv_, and touches nothing that already exists.
-- Safe to re-run.
--
-- Who may come in is decided by one table, rv_members, with room for exactly
-- two rows. Nothing in the website can write to it. Being signed in is not
-- enough, and being the notes admin is not enough either. Equally, a Realville
-- member gets nothing in the notes CMS: that has its own is_admin flag.
--
-- After running this, create the two logins (Authentication > Users > Add
-- user), then run the snippet at the bottom once with the real email addresses.
-- Never commit them.
-- ============================================================================

create table if not exists public.rv_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  person text not null unique check (person in ('abby', 'kerrie')),
  added_at timestamptz not null default now()
);

create table if not exists public.rv_records (
  collection text not null,
  id text not null check (char_length(id) between 1 and 120),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 4000000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  created_by text,
  changed_at timestamptz not null default now(),
  changed_by text,
  deleted_at timestamptz,
  primary key (collection, id)
);
alter table public.rv_records drop constraint if exists rv_records_collection_check;
alter table public.rv_records add constraint rv_records_collection_check check (collection in (
  'quotes', 'places', 'memories', 'wishes', 'establishments', 'cafeVisits', 'cookies', 'bakeries', 'outings',
  'words', 'dates', 'landmarks', 'lexicon', 'songs', 'screenings', 'links', 'outfits', 'bakes',
  'features', 'books', 'passages', 'scores', 'matches', 'quiz', 'trips', 'beaches', 'dips', 'foods', 'recipes',
  'magnets', 'plans', 'decor', 'letters', 'artwork'
));
create index if not exists rv_records_changed_idx on public.rv_records (changed_at);

-- One banger each per day.
create unique index if not exists rv_one_song_a_day on public.rv_records ((data ->> 'person'), (data ->> 'date'))
  where collection = 'songs' and deleted_at is null;

-- Which member is asking? Null for everybody else in the world.
create or replace function public.rv_person() returns text
language sql stable security definer set search_path = ''
as $$ select m.person from public.rv_members m where m.user_id = auth.uid() $$;
revoke all on function public.rv_person() from public, anon;
grant execute on function public.rv_person() to authenticated;

-- ---------------------------------------------------------------------------
-- House rules, applied to every write however it arrives.
-- ---------------------------------------------------------------------------
create or replace function public.rv_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  me text := public.rv_person();
  theirs text;
  was jsonb;
begin
  -- The SQL editor has no signed-in user: that's how backups are restored.
  if auth.uid() is null then
    if tg_op = 'UPDATE' then new.version := old.version + 1; new.changed_at := clock_timestamp(); end if;
    return new;
  end if;
  if me is null then
    raise exception 'not a member' using errcode = '42501';
  end if;

  -- Signatures are written here, never taken from the browser.
  new.changed_by := me;
  new.changed_at := clock_timestamp();
  if tg_op = 'INSERT' then
    new.created_by := me;
    new.created_at := clock_timestamp();
    new.version := 1;
  else
    if new.collection <> old.collection or new.id <> old.id then
      raise exception 'records cannot be renamed' using errcode = '42501';
    end if;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.version := old.version + 1;
  end if;

  was := case when tg_op = 'UPDATE' then old.data else '{}'::jsonb end;

  -- Ratings out of ten, and favourite books, are each person's own.
  foreach theirs in array (case when me = 'abby' then array['scoreKerrie', 'favouriteKerrie'] else array['scoreAbby', 'favouriteAbby'] end) loop
    if coalesce(nullif(new.data -> theirs, 'false'::jsonb), 'null'::jsonb) <> coalesce(nullif(was -> theirs, 'false'::jsonb), 'null'::jsonb) then
      raise exception 'that rating belongs to the other person' using errcode = '42501';
    end if;
  end loop;

  -- You dress yourself and you bake your own cookies.
  if new.collection in ('outfits', 'bakes') and new.id <> me then
    raise exception 'that one belongs to the other person' using errcode = '42501';
  end if;

  if new.collection = 'bakes' then
    if jsonb_typeof(new.data -> 'total') is distinct from 'number'
      or jsonb_typeof(new.data -> 'weekTotal') is distinct from 'number'
      or (new.data ->> 'weekTotal')::numeric > (new.data ->> 'total')::numeric
      or (new.data ->> 'weekTotal')::numeric < 0 then
      raise exception 'that score does not add up' using errcode = '22023';
    end if;
    if new.deleted_at is not null then
      raise exception 'scores cannot be deleted' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' then
      if (new.data ->> 'total')::numeric < (old.data ->> 'total')::numeric then
        raise exception 'a newer score is already saved' using errcode = '22023';
      end if;
    end if;
  end if;

  -- High scores: your own line on the board, and it only ever goes up.
  if new.collection = 'scores' then
    if new.id <> (new.data ->> 'game') || ':' || me or (new.data ->> 'person') is distinct from me then
      raise exception 'that score belongs to the other person' using errcode = '42501';
    end if;
    if new.deleted_at is not null then
      raise exception 'scores cannot be deleted' using errcode = '42501';
    end if;
    foreach theirs in array array['best', 'plays', 'wins'] loop
      if jsonb_typeof(new.data -> theirs) is distinct from 'number' or (new.data ->> theirs)::numeric < 0 then
        raise exception 'that score does not add up' using errcode = '22023';
      end if;
      if (new.data ->> theirs)::numeric < coalesce((was ->> theirs)::numeric, 0) then
        raise exception 'a newer score is already saved' using errcode = '22023';
      end if;
    end loop;
    if (new.data ->> 'wins')::numeric > (new.data ->> 'plays')::numeric then
      raise exception 'that score does not add up' using errcode = '22023';
    end if;
  end if;

  -- Games by post: you can only move when it's your go, and a finished game stays finished.
  if new.collection = 'matches' then
    if tg_op = 'INSERT' then
      if (new.data ->> 'startedBy') is distinct from me then
        raise exception 'you can only start your own game' using errcode = '42501';
      end if;
    elsif new.data <> old.data then
      if (old.data ->> 'turn') is distinct from me then
        raise exception 'that isn''t your go yet' using errcode = '42501';
      end if;
      if (new.data ->> 'startedBy') is distinct from (old.data ->> 'startedBy') or (new.data ->> 'game') is distinct from (old.data ->> 'game') then
        raise exception 'that game has already started' using errcode = '42501';
      end if;
      if (old.data ->> 'game') in ('noughts', 'connect4') and not starts_with(coalesce(new.data ->> 'moves', ''), coalesce(old.data ->> 'moves', '')) then
        raise exception 'that would rewrite the game' using errcode = '42501';
      end if;
    end if;
  end if;

  -- Letters: you sign your own, and only the person it's for can open it.
  if new.collection = 'letters' then
    if tg_op = 'INSERT' then
      if (new.data ->> 'from') is distinct from me or (new.data ->> 'to') is not distinct from me then
        raise exception 'you can only post your own letters' using errcode = '42501';
      end if;
      if coalesce(new.data ->> 'openedAt', '') <> '' then
        raise exception 'that hasn''t been opened yet' using errcode = '42501';
      end if;
    else
      if (new.data ->> 'from') is distinct from (old.data ->> 'from') or (new.data ->> 'to') is distinct from (old.data ->> 'to') then
        raise exception 'that letter belongs to the other person' using errcode = '42501';
      end if;
      if (old.data ->> 'from') = me then
        if (new.data -> 'openedAt') is distinct from (old.data -> 'openedAt') or (new.data -> 'kept') is distinct from (old.data -> 'kept') then
          raise exception 'that one isn''t yours to open' using errcode = '42501';
        end if;
        if coalesce(old.data ->> 'openedAt', '') <> '' and (new.data - 'updatedAt') <> (old.data - 'updatedAt') then
          raise exception 'that letter has been opened already' using errcode = '42501';
        end if;
      elsif (new.data - array['openedAt', 'kept', 'updatedAt']) <> (old.data - array['openedAt', 'kept', 'updatedAt']) or new.deleted_at is distinct from old.deleted_at then
        raise exception 'that letter belongs to the other person' using errcode = '42501';
      end if;
    end if;
  end if;

  -- A song belongs to whoever put it on. The other person may star or crown it.
  if new.collection = 'songs' then
    if tg_op = 'INSERT' then
      if (new.data ->> 'person') is distinct from me then
        raise exception 'you can only put on your own song' using errcode = '42501';
      end if;
    else
      if (new.data ->> 'person') is distinct from (old.data ->> 'person') or (new.data ->> 'date') is distinct from (old.data ->> 'date') then
        raise exception 'a song stays on its day' using errcode = '42501';
      end if;
      if (old.data ->> 'person') is distinct from me and (
        new.deleted_at is distinct from old.deleted_at
        or (new.data - array['favourite', 'monthPick', 'updatedAt']) <> (old.data - array['favourite', 'monthPick', 'updatedAt'])
      ) then
        raise exception 'that song belongs to the other person' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.rv_guard() from public, anon, authenticated;

drop trigger if exists rv_guard on public.rv_records;
create trigger rv_guard before insert or update on public.rv_records for each row execute function public.rv_guard();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.rv_members enable row level security;
alter table public.rv_records enable row level security;
revoke all on public.rv_members, public.rv_records from public, anon, authenticated;
grant select on public.rv_members to authenticated;
grant select, insert, update on public.rv_records to authenticated; -- no delete: removing is a soft delete

drop policy if exists "Members can see their own membership" on public.rv_members;
create policy "Members can see their own membership" on public.rv_members
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Members can read" on public.rv_records;
create policy "Members can read" on public.rv_records
 for select to authenticated using (
    (select public.rv_person()) is not null
    -- a letter marked "not before" stays in the sorting office until its day
    and not (
      collection = 'letters'
      and data ->> 'to' = (select public.rv_person())
      and coalesce(data ->> 'openOn', '') > to_char(now() at time zone 'Europe/London', 'YYYY-MM-DD')
    )
  );
drop policy if exists "Members can add" on public.rv_records;
create policy "Members can add" on public.rv_records
  for insert to authenticated with check ((select public.rv_person()) is not null);
drop policy if exists "Members can change" on public.rv_records;
create policy "Members can change" on public.rv_records
  for update to authenticated using ((select public.rv_person()) is not null) with check ((select public.rv_person()) is not null);

-- ---------------------------------------------------------------------------
-- Saving. Only the fields that changed are sent, and they're merged here, so
-- two people editing different parts of the same thing both keep their edit.
-- items: [{ "id": "...", "set": {...}, "drop": ["field"], "full": true|false }]
-- All of it is saved or none of it is. Runs with the caller's own permissions.
-- ---------------------------------------------------------------------------
create or replace function public.rv_save(p_collection text, p_items jsonb) returns setof public.rv_records
language plpgsql security invoker set search_path = ''
as $$
declare
  item jsonb;
  hit public.rv_records;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 1000 then
    raise exception 'bad request' using errcode = '22023';
  end if;
  for item in select * from jsonb_array_elements(p_items) loop
    update public.rv_records r
      set data = (r.data || (item -> 'set')) - coalesce(array(select jsonb_array_elements_text(item -> 'drop')), '{}'),
          deleted_at = case when coalesce((item ->> 'full')::boolean, false) then null else r.deleted_at end
      where r.collection = p_collection and r.id = item ->> 'id'
      returning * into hit;
    if not found then
      if not coalesce((item ->> 'full')::boolean, false) then
        raise exception 'that has gone' using errcode = 'P0002';
      end if;
      insert into public.rv_records (collection, id, data) values (p_collection, item ->> 'id', item -> 'set') returning * into hit;
    end if;
    return next hit;
  end loop;
end $$;
revoke all on function public.rv_save(text, jsonb) from public, anon;
grant execute on function public.rv_save(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Photos and character artwork: a private bucket. Policies on storage.objects
-- are shared by the whole project, so every one here names this bucket.
-- Nothing in it has a public address.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('realville', 'realville', false, 8388608, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Realville members can see pictures" on storage.objects;
create policy "Realville members can see pictures" on storage.objects
  for select to authenticated using (bucket_id = 'realville' and (select public.rv_person()) is not null);
drop policy if exists "Realville members can add pictures" on storage.objects;
create policy "Realville members can add pictures" on storage.objects
  for insert to authenticated with check (bucket_id = 'realville' and (select public.rv_person()) is not null);
drop policy if exists "Realville members can remove their own pictures" on storage.objects;
create policy "Realville members can remove their own pictures" on storage.objects
  for delete to authenticated using (bucket_id = 'realville' and owner_id = (select auth.uid())::text and (select public.rv_person()) is not null);

-- ---------------------------------------------------------------------------
-- Run once by hand, with the real addresses, in the SQL editor:
--
--   insert into public.rv_members (user_id, person)
--   select id, 'abby' from auth.users where email = 'FIRST_LOGIN_EMAIL'
--   union all
--   select id, 'kerrie' from auth.users where email = 'SECOND_LOGIN_EMAIL';
-- ---------------------------------------------------------------------------
