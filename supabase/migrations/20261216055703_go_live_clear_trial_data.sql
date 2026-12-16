-- Go live, 16 Dec 2026 (Nihal: "clear all the data except user... we are starting this from today as live system").
-- Clears every sample, wishlist item, CAD, material list, PO and every master list filled during the trial.
-- Keeps: people, sign-ins, departments, designations, roles, column choices, the numbering series (set back
-- to their starting numbers), purchase settings, the signs, and the Google Sheet key.
-- A copy of everything cleared is kept in the schema backup_20261216 (not reachable from the app).
-- Stored pictures and voice notes are NOT touched here: the file store refuses deletes made from SQL.
do $$
declare
  keep text[] := array['departments','designations','roles','app_users','user_roles','user_authority_departments',
                       'user_preferences','purchase_settings','status_symbols','sample_series','design_series','lot_series'];
  clear text[];
  t text;
  n_before bigint;
  n_copy bigint;
  n_after bigint;
  people_before bigint; people_after bigint;
  logins_before bigint; logins_after bigint;
  roles_before bigint;  roles_after bigint;
begin
  select array_agg(c.relname::text order by c.relname) into clear
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname::text <> all (keep);

  if coalesce(array_length(clear, 1), 0) <> 43 then
    raise exception 'Expected 43 lists to clear, found %: stopping', coalesce(array_length(clear, 1), 0);
  end if;

  select count(*) into people_before from public.app_users;
  select count(*) into logins_before from auth.users;
  select count(*) into roles_before from public.user_roles;

  -- 1. The copy
  create schema backup_20261216;
  comment on schema backup_20261216 is 'Trial data as it stood before go-live on 16 Dec 2026. Not used by the app.';
  foreach t in array clear loop
    execute format('create table backup_20261216.%I as select * from public.%I', t, t);
    execute format('select count(*) from public.%I', t) into n_before;
    execute format('select count(*) from backup_20261216.%I', t) into n_copy;
    if n_before <> n_copy then
      raise exception 'Copy of % is not complete (% of %): stopping', t, n_copy, n_before;
    end if;
  end loop;
  create table backup_20261216.sample_series as select * from public.sample_series;
  create table backup_20261216.design_series as select * from public.design_series;
  create table backup_20261216.purchase_settings as select * from public.purchase_settings;
  create table backup_20261216.stored_files as
    select bucket_id, name, metadata, created_at from storage.objects where bucket_id = 'samples';

  -- 2. Clear, and start every SL NO from 1 again
  execute 'truncate table '
    || (select string_agg(format('public.%I', x), ', ') from unnest(clear) x)
    || ' restart identity';

  -- 3. Numbering back to the starting numbers (this also unlocks the starting numbers in Masters > Numbering)
  update public.sample_series set last_number = null;
  update public.design_series set last_number = null;
  update public.purchase_settings set po_last_number = null;

  -- 4. Checks: nothing left in what was cleared, nobody lost
  foreach t in array clear loop
    execute format('select count(*) from public.%I', t) into n_after;
    if n_after <> 0 then
      raise exception '% still has % rows: stopping', t, n_after;
    end if;
  end loop;
  select count(*) into people_after from public.app_users;
  select count(*) into logins_after from auth.users;
  select count(*) into roles_after from public.user_roles;
  if people_after <> people_before or logins_after <> logins_before or roles_after <> roles_before then
    raise exception 'People, sign-ins or roles changed (% -> %, % -> %, % -> %): stopping',
      people_before, people_after, logins_before, logins_after, roles_before, roles_after;
  end if;
end
$$;
