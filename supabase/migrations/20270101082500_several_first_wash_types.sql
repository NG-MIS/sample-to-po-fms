-- 1 Jan 2027. Sending a sample to a wash: the first wash type can be several (a tick list).
-- They are kept in a new list on the entry, in the order ticked; the old single value stays as
-- the first of them, so nothing that reads it breaks. The second wash type is unchanged.
alter table public.sample_process_entries add column if not exists wash_type_ids uuid[] not null default '{}';
update public.sample_process_entries set wash_type_ids = array[wash_type_id] where wash_type_id is not null and wash_type_ids = '{}';

-- The first wash types of an entry, checked: for a wash process at least one, each one known
-- (and active, when sending), none twice, and the second wash type not among them. For a
-- process that is not a wash the list is empty. p_wash_type_id is what a screen that still
-- sends one wash type gives.
create or replace function private.checked_wash_list(p_process_id uuid, p_wash_type_ids uuid[], p_wash_type_id uuid, p_wash_type_2_id uuid, p_active_only boolean)
returns uuid[]
language plpgsql
stable security definer
set search_path to ''
as $function$
declare
  v_ids uuid[];
  v_wash record;
begin
  if p_wash_type_ids is not null and cardinality(p_wash_type_ids) > 0 then
    select coalesce(array_agg(d.x order by d.ord), '{}') into v_ids
    from (select u.x, min(u.ord) as ord from unnest(p_wash_type_ids) with ordinality as u(x, ord) where u.x is not null group by u.x) d;
  else
    v_ids := case when p_wash_type_id is null then '{}'::uuid[] else array[p_wash_type_id] end;
  end if;
  -- the first of them and the second wash type are checked as before
  select * into v_wash from private.checked_wash_types(p_process_id, v_ids[1], p_wash_type_2_id, p_active_only);
  if v_wash.wash_1 is null then
    return '{}';
  end if;
  if exists (
    select 1 from unnest(v_ids) as x
    where not exists (select 1 from public.wash_types w where w.id = x and (w.is_active or not p_active_only))
  ) then
    raise exception 'Choose active wash types';
  end if;
  if p_wash_type_2_id = any (v_ids) then
    raise exception 'The second wash type must be different from the first ones';
  end if;
  return v_ids;
end $function$;

drop function if exists public.send_sample_to_process(uuid, smallint, uuid, uuid, date, uuid, uuid, text);
create or replace function public.send_sample_to_process(p_sample_id uuid, p_piece smallint, p_process_id uuid, p_vendor_id uuid, p_sent_date date, p_wash_type_id uuid default null, p_wash_type_2_id uuid default null, p_remarks text default null, p_wash_type_ids uuid[] default null)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
  v_ids uuid[];
  v_remarks text := nullif(btrim(p_remarks), '');
begin
  if char_length(v_remarks) > 500 then
    raise exception 'Remarks can be up to 500 letters';
  end if;
  v_id := public.send_sample_process(p_sample_id, p_piece, p_process_id, p_vendor_id, p_sent_date);
  v_ids := private.checked_wash_list(p_process_id, p_wash_type_ids, p_wash_type_id, p_wash_type_2_id, true);
  update public.sample_process_entries
  set wash_type_ids = v_ids, wash_type_id = v_ids[1], wash_type_2_id = case when cardinality(v_ids) > 0 then p_wash_type_2_id end, remarks = v_remarks
  where id = v_id;
  return v_id;
end $function$;
revoke all on function public.send_sample_to_process(uuid, smallint, uuid, uuid, date, uuid, uuid, text, uuid[]) from public, anon;
grant execute on function public.send_sample_to_process(uuid, smallint, uuid, uuid, date, uuid, uuid, text, uuid[]) to authenticated, service_role;

drop function if exists public.correct_sample_entry(uuid, smallint, uuid, uuid, date, date, uuid, uuid, text);
create or replace function public.correct_sample_entry(p_entry_id uuid, p_piece smallint, p_process_id uuid, p_vendor_id uuid, p_sent_date date, p_received_date date, p_wash_type_id uuid default null, p_wash_type_2_id uuid default null, p_remarks text default null, p_wash_type_ids uuid[] default null)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_ids uuid[];
  v_remarks text := nullif(btrim(p_remarks), '');
begin
  if char_length(v_remarks) > 500 then
    raise exception 'Remarks can be up to 500 letters';
  end if;
  perform public.correct_sample_process(p_entry_id, p_piece, p_process_id, p_vendor_id, p_sent_date, p_received_date);
  v_ids := private.checked_wash_list(p_process_id, p_wash_type_ids, p_wash_type_id, p_wash_type_2_id, false);
  update public.sample_process_entries
  set wash_type_ids = v_ids, wash_type_id = v_ids[1], wash_type_2_id = case when cardinality(v_ids) > 0 then p_wash_type_2_id end, remarks = v_remarks
  where id = p_entry_id;
end $function$;
revoke all on function public.correct_sample_entry(uuid, smallint, uuid, uuid, date, date, uuid, uuid, text, uuid[]) from public, anon;
grant execute on function public.correct_sample_entry(uuid, smallint, uuid, uuid, date, date, uuid, uuid, text, uuid[]) to authenticated, service_role;

-- Google Sheet copy, tab "02 Process log": WASH TYPE names every first wash type, with commas,
-- then " + " and the second. Same columns, so the script does not need copying again.
do $$
declare
  v_def text := pg_get_viewdef('sheet."02 Process log"'::regclass, true);
  v_old text := 'concat_ws('' + ''::text, w1.name, w2.name) AS "WASH TYPE"';
  v_new text := 'concat_ws('' + ''::text, ( SELECT string_agg(w.name, '', ''::text ORDER BY o.ord) FROM unnest(e.wash_type_ids) WITH ORDINALITY o(id, ord) JOIN public.wash_types w ON w.id = o.id), w2.name) AS "WASH TYPE"';
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'The Process log tab of the sheet copy is not as expected: the WASH TYPE column was not found exactly once';
  end if;
  execute 'create or replace view sheet."02 Process log" as ' || replace(v_def, v_old, v_new);
end $$;

notify pgrst, 'reload schema';
