-- 1 Jan 2027. (1) Vendors are tied to the processes they do (one vendor can do several), and are
-- marked in-house or out-house. (2) A sample can be sent to a process for the 1st piece, the 2nd
-- piece, or both at once.
alter table public.vendors add column if not exists process_ids uuid[] not null default '{}';
alter table public.vendors add column if not exists place text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'vendors_place_check') then
    alter table public.vendors add constraint vendors_place_check check (place is null or place in ('inhouse', 'outhouse'));
  end if;
end $$;

-- a vendor keeps only processes that exist, each once
create or replace function private.tidy_vendor_processes() returns trigger language plpgsql set search_path to '' as $f$
begin
  new.process_ids := coalesce((select array_agg(distinct p.id) from public.processes p where p.id = any (new.process_ids)), '{}');
  return new;
end $f$;
drop trigger if exists b_tidy_processes on public.vendors;
create trigger b_tidy_processes before insert or update of process_ids on public.vendors for each row execute function private.tidy_vendor_processes();

-- A vendor with processes ticked can be given only those processes. A vendor with none ticked
-- can still be given any process, so nobody is blocked while the master is being filled.
create or replace function private.check_vendor_does(p_vendor_id uuid, p_process_id uuid) returns void language plpgsql stable security definer set search_path to '' as $f$
declare v_name text; v_process text;
begin
  select v.name into v_name from public.vendors v
  where v.id = p_vendor_id and cardinality(v.process_ids) > 0 and not (p_process_id = any (v.process_ids));
  if found then
    select name into v_process from public.processes where id = p_process_id;
    raise exception '% is not tied to the process % in the Vendors master', v_name, coalesce(v_process, '');
  end if;
end $f$;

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
  perform private.check_vendor_does(p_vendor_id, p_process_id);
  v_ids := private.checked_wash_list(p_process_id, p_wash_type_ids, p_wash_type_id, p_wash_type_2_id, true);
  update public.sample_process_entries
  set wash_type_ids = v_ids, wash_type_id = v_ids[1], wash_type_2_id = case when cardinality(v_ids) > 0 then p_wash_type_2_id end, remarks = v_remarks
  where id = v_id;
  return v_id;
end $function$;

create or replace function public.correct_sample_entry(p_entry_id uuid, p_piece smallint, p_process_id uuid, p_vendor_id uuid, p_sent_date date, p_received_date date, p_wash_type_id uuid default null, p_wash_type_2_id uuid default null, p_remarks text default null, p_wash_type_ids uuid[] default null)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_ids uuid[];
  v_remarks text := nullif(btrim(p_remarks), '');
  v_changed boolean;
begin
  if char_length(v_remarks) > 500 then
    raise exception 'Remarks can be up to 500 letters';
  end if;
  -- an entry keeps its vendor and process when neither is changed, also if the master was changed since
  select (e.process_id is distinct from p_process_id or e.vendor_id is distinct from p_vendor_id) into v_changed
  from public.sample_process_entries e where e.id = p_entry_id;
  perform public.correct_sample_process(p_entry_id, p_piece, p_process_id, p_vendor_id, p_sent_date, p_received_date);
  if v_changed then
    perform private.check_vendor_does(p_vendor_id, p_process_id);
  end if;
  v_ids := private.checked_wash_list(p_process_id, p_wash_type_ids, p_wash_type_id, p_wash_type_2_id, false);
  update public.sample_process_entries
  set wash_type_ids = v_ids, wash_type_id = v_ids[1], wash_type_2_id = case when cardinality(v_ids) > 0 then p_wash_type_2_id end, remarks = v_remarks
  where id = p_entry_id;
end $function$;

-- Both pieces (or one) in one go: one entry per piece, all saved together or none.
create or replace function public.send_sample_pieces_to_process(p_sample_id uuid, p_pieces smallint[], p_process_id uuid, p_vendor_id uuid, p_sent_date date, p_wash_type_ids uuid[] default null, p_wash_type_2_id uuid default null, p_remarks text default null)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_piece smallint;
  v_count integer := 0;
begin
  if p_pieces is null or cardinality(p_pieces) = 0 then
    raise exception 'Choose the piece: 1st sample, 2nd sample, or both';
  end if;
  for v_piece in select distinct x from unnest(p_pieces) as x order by 1 loop
    perform public.send_sample_to_process(p_sample_id, v_piece, p_process_id, p_vendor_id, p_sent_date, null, p_wash_type_2_id, p_remarks, p_wash_type_ids);
    v_count := v_count + 1;
  end loop;
  return v_count;
end $function$;
revoke all on function public.send_sample_pieces_to_process(uuid, smallint[], uuid, uuid, date, uuid[], uuid, text) from public, anon;
grant execute on function public.send_sample_pieces_to_process(uuid, smallint[], uuid, uuid, date, uuid[], uuid, text) to authenticated, service_role;

-- A first guess of who does what, for Nihal to correct in the master: a vendor gets the process
-- whose name is in its own name (… WASH, … STICKER), and every process it was already sent.
update public.vendors v set process_ids = g.ids
from (
  select v2.id, array_agg(distinct p.id) ids
  from public.vendors v2
  join public.processes p on v2.name ilike '%' || p.name || '%'
     or exists (select 1 from public.sample_process_entries e where e.vendor_id = v2.id and e.process_id = p.id)
  group by v2.id
) g
where g.id = v.id and v.process_ids = '{}';

-- Google Sheet copy, tab "11 Masters": a vendor's CODE column says in-house or out-house and
-- its processes. Same columns, so the script does not need copying again.
do $$
declare
  v_def text := pg_get_viewdef('sheet."11 Masters"'::regclass, true);
  v_pattern text := 'vendors\.name,\s+NULL::text AS text,\s+vendors\.is_active';
  v_new text := 'vendors.name, NULLIF(concat_ws('' · ''::text, CASE vendors.place WHEN ''inhouse''::text THEN ''In-house''::text WHEN ''outhouse''::text THEN ''Out-house''::text ELSE NULL::text END, ( SELECT string_agg(p.name, '', ''::text ORDER BY p.name) FROM public.processes p WHERE p.id = ANY (vendors.process_ids))), ''''::text) AS text, vendors.is_active';
begin
  if regexp_count(v_def, v_pattern) <> 1 then
    raise exception 'The Masters tab of the sheet copy is not as expected: the Vendors part was not found exactly once';
  end if;
  execute 'create or replace view sheet."11 Masters" as ' || regexp_replace(v_def, v_pattern, v_new);
end $$;

notify pgrst, 'reload schema';
