-- 1. Default promise days: one number for each kind of PO, 7 to begin with. A PO line
--    saved with no promise days takes the number of its kind, so every line has a
--    promised date.
alter table public.purchase_settings
  add column promise_days_primary_fabric integer not null default 7 check (promise_days_primary_fabric between 0 and 999),
  add column promise_days_secondary_fabric integer not null default 7 check (promise_days_secondary_fabric between 0 and 999),
  add column promise_days_primary_accessory integer not null default 7 check (promise_days_primary_accessory between 0 and 999),
  add column promise_days_secondary_accessory integer not null default 7 check (promise_days_secondary_accessory between 0 and 999),
  add column promise_days_open_fabric integer not null default 7 check (promise_days_open_fabric between 0 and 999),
  add column promise_days_open_accessory integer not null default 7 check (promise_days_open_accessory between 0 and 999);

grant update (promise_days_primary_fabric, promise_days_secondary_fabric, promise_days_primary_accessory,
              promise_days_secondary_accessory, promise_days_open_fabric, promise_days_open_accessory)
  on public.purchase_settings to authenticated;

do $$
declare
  v_def text := pg_get_functiondef('public.save_purchase_order(uuid,jsonb)'::regprocedure);
  v_old text := $q$v_days := nullif(btrim(e ->> 'promise_days'), '')::integer;$q$;
  v_new text := $q$v_days := coalesce(
      nullif(btrim(e ->> 'promise_days'), '')::integer,
      (select case
                when v_item.id is null then case when v_kind = 'fabric' then s.promise_days_open_fabric else s.promise_days_open_accessory end
                when v_kind = 'fabric' then case when v_type = 'secondary' then s.promise_days_secondary_fabric else s.promise_days_primary_fabric end
                else case when v_type = 'secondary' then s.promise_days_secondary_accessory else s.promise_days_primary_accessory end
              end
       from public.purchase_settings s limit 1));$q$;
begin
  if position(v_old in v_def) = 0 then raise exception 'save_purchase_order: promise days line not found'; end if;
  execute replace(v_def, v_old, v_new);
end $$;

-- 2. Wash types: a master, and what a piece sent to a wash is to get. Two wash types
--    (the second optional) and optional remarks on any sending.
create table public.wash_types (
  id uuid primary key default gen_random_uuid(),
  sl_no bigint generated always as identity unique,
  name text not null check (btrim(name) <> ''),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references public.app_users(id)
);
create unique index wash_types_name_key on public.wash_types (lower(btrim(name)));
create index wash_types_created_by_idx on public.wash_types (created_by);
alter table public.wash_types enable row level security;
create policy "Signed-in people can view" on public.wash_types for select to authenticated using ((select private.current_app_user_id()) is not null);
create policy "Authority All can add" on public.wash_types for insert to authenticated with check ((select private.is_admin()));
create policy "Authority All can change" on public.wash_types for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create trigger stamp_row before insert on public.wash_types for each row execute function private.stamp_row();
revoke all on public.wash_types from anon, authenticated;
grant select on public.wash_types to authenticated;
grant insert (name, is_active), update (name, is_active) on public.wash_types to authenticated;

alter table public.sample_process_entries
  add column wash_type_id uuid references public.wash_types(id),
  add column wash_type_2_id uuid references public.wash_types(id),
  add column remarks text check (remarks is null or (btrim(remarks) <> '' and char_length(remarks) <= 500));
create index sample_process_entries_wash_type_idx on public.sample_process_entries (wash_type_id);
create index sample_process_entries_wash_type_2_idx on public.sample_process_entries (wash_type_2_id);

-- A wash is any process with "wash" in its name.
create function private.is_wash_process(p_process_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.processes where id = p_process_id and name ~* 'wash');
$$;
revoke all on function private.is_wash_process(uuid) from public, anon;

-- Checks the wash types of a sending and gives back the two to store.
create function private.checked_wash_types(p_process_id uuid, p_wash_type_id uuid, p_wash_type_2_id uuid, p_active_only boolean, out wash_1 uuid, out wash_2 uuid)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_wash_process(p_process_id) then
    return; -- not a wash: no wash type is kept
  end if;
  if p_wash_type_id is null then
    raise exception 'Choose the wash type';
  end if;
  if not exists (select 1 from public.wash_types where id = p_wash_type_id and (is_active or not p_active_only)) then
    raise exception 'Choose an active wash type';
  end if;
  if p_wash_type_2_id is not null then
    if p_wash_type_2_id = p_wash_type_id then
      raise exception 'The second wash type must be different from the first';
    end if;
    if not exists (select 1 from public.wash_types where id = p_wash_type_2_id and (is_active or not p_active_only)) then
      raise exception 'Choose an active second wash type';
    end if;
  end if;
  wash_1 := p_wash_type_id;
  wash_2 := p_wash_type_2_id;
end $$;
revoke all on function private.checked_wash_types(uuid, uuid, uuid, boolean) from public, anon;

-- Sending a piece, with wash types and remarks. (send_sample_process stays for the
-- screens published before this; it keeps no wash type or remarks.)
create function public.send_sample_to_process(
  p_sample_id uuid, p_piece smallint, p_process_id uuid, p_vendor_id uuid, p_sent_date date,
  p_wash_type_id uuid default null, p_wash_type_2_id uuid default null, p_remarks text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_wash record;
  v_remarks text := nullif(btrim(p_remarks), '');
begin
  if char_length(v_remarks) > 500 then
    raise exception 'Remarks can be up to 500 letters';
  end if;
  v_id := public.send_sample_process(p_sample_id, p_piece, p_process_id, p_vendor_id, p_sent_date);
  select * into v_wash from private.checked_wash_types(p_process_id, p_wash_type_id, p_wash_type_2_id, true);
  update public.sample_process_entries
  set wash_type_id = v_wash.wash_1, wash_type_2_id = v_wash.wash_2, remarks = v_remarks
  where id = v_id;
  return v_id;
end $$;
revoke all on function public.send_sample_to_process(uuid, smallint, uuid, uuid, date, uuid, uuid, text) from public, anon;
grant execute on function public.send_sample_to_process(uuid, smallint, uuid, uuid, date, uuid, uuid, text) to authenticated;

-- Correcting an entry (authority All), with wash types and remarks.
create function public.correct_sample_entry(
  p_entry_id uuid, p_piece smallint, p_process_id uuid, p_vendor_id uuid, p_sent_date date, p_received_date date,
  p_wash_type_id uuid default null, p_wash_type_2_id uuid default null, p_remarks text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_wash record;
  v_remarks text := nullif(btrim(p_remarks), '');
begin
  if char_length(v_remarks) > 500 then
    raise exception 'Remarks can be up to 500 letters';
  end if;
  perform public.correct_sample_process(p_entry_id, p_piece, p_process_id, p_vendor_id, p_sent_date, p_received_date);
  select * into v_wash from private.checked_wash_types(p_process_id, p_wash_type_id, p_wash_type_2_id, false);
  update public.sample_process_entries
  set wash_type_id = v_wash.wash_1, wash_type_2_id = v_wash.wash_2, remarks = v_remarks
  where id = p_entry_id;
end $$;
revoke all on function public.correct_sample_entry(uuid, smallint, uuid, uuid, date, date, uuid, uuid, text) from public, anon;
grant execute on function public.correct_sample_entry(uuid, smallint, uuid, uuid, date, date, uuid, uuid, text) to authenticated;

-- Adding a wash type on the spot, by a person who may send that sample to a process.
-- Gives back the wash type of that name if it is already there.
create function public.add_wash_type(p_name text, p_sample_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.current_app_user_id();
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_row public.wash_types;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  if not (private.is_admin() or private.can_work_on_sample(p_sample_id)) then
    raise exception 'Only a person who can send this sample to a process can add a wash type';
  end if;
  if v_name = '' then
    raise exception 'Type the name of the wash type';
  end if;
  if char_length(v_name) > 80 then
    raise exception 'The name of a wash type can be up to 80 letters';
  end if;
  select * into v_row from public.wash_types where lower(btrim(name)) = lower(v_name);
  if found then
    if not v_row.is_active then
      raise exception 'Wash type "%" is switched off in Masters', v_row.name;
    end if;
    return v_row.id;
  end if;
  insert into public.wash_types (name) values (v_name) returning * into v_row;
  return v_row.id;
end $$;
revoke all on function public.add_wash_type(text, uuid) from public, anon;
grant execute on function public.add_wash_type(text, uuid) to authenticated;
