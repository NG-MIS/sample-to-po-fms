-- A copy of the data for a Google Sheet. The sheet's script asks for it with a key;
-- it can only read, and only what the views below show. One view = one tab of the
-- sheet; the columns of a view are the headings of its tab.
create schema sheet;
revoke all on schema sheet from public, anon, authenticated;

create view sheet."01 Samples" as
select
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  s.creation_date as "CREATED ON",
  d.name as "DESIGNER",
  pt.name as "PRODUCT TYPE",
  col.name as "COLLECTION",
  case s.denim_type when 'denim' then 'Denim' when 'non_denim' then 'Non denim' end as "DENIM / NON DENIM",
  (select string_agg(c.name, ', ' order by c.name) from public.sample_components sc join public.components c on c.id = sc.component_id where sc.sample_id = s.id) as "COMPONENTS",
  (select string_agg(t.name, ', ' order by t.name) from public.sample_tags st join public.tags t on t.id = st.tag_id where st.sample_id = s.id) as "TAGS",
  (select string_agg(r.name, ', ' order by r.name) from public.sample_references sr join public.sample_reference_options r on r.id = sr.reference_id where sr.sample_id = s.id) as "REFERENCES",
  case when exists (select 1 from public.sample_piece_completions c where c.sample_id = s.id and c.piece = 1) then 'Completed'
       when exists (select 1 from public.sample_process_entries e where e.sample_id = s.id and e.piece = 1 and e.received_date is null) then 'At vendor' else 'Pending' end as "1ST PIECE",
  case when exists (select 1 from public.sample_piece_completions c where c.sample_id = s.id and c.piece = 2) then 'Completed'
       when exists (select 1 from public.sample_process_entries e where e.sample_id = s.id and e.piece = 2 and e.received_date is null) then 'At vendor' else 'Pending' end as "2ND PIECE",
  (select count(*) from public.sample_process_entries e where e.sample_id = s.id) as "PROCESSES SENT",
  initcap(ia.decision) as "INITIAL APPROVAL",
  (select count(*) from public.sample_approvals a where a.sample_id = s.id and a.stage = 'initial' and a.decision = 'maybe') as "CHANGES REQUESTED",
  initcap(fa.decision) as "FINAL APPROVAL",
  (fa.decided_at at time zone 'Asia/Kolkata')::date as "FINAL APPROVAL ON",
  fu.name as "FINAL APPROVAL BY",
  (s.sent_to_cad_at at time zone 'Asia/Kolkata')::date as "SENT TO CAD ON",
  (select count(*) from public.sample_fabrics f where f.sample_id = s.id) as "FABRICS",
  (select count(*) from public.sample_accessories a where a.sample_id = s.id) as "ACCESSORIES",
  (select count(*) from public.wishlist_entries w where w.sample_id = s.id) as "WISHLIST ITEMS",
  (select count(*) from public.cads c where c.sample_id = s.id) as "CAD DRAWINGS",
  cu.name as "ENTERED BY",
  to_char(s.created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI') as "ENTERED AT"
from public.samples s
left join public.app_users d on d.id = s.designer_id
left join public.product_types pt on pt.id = s.product_type_id
left join public.collections col on col.id = s.collection_id
left join public.app_users cu on cu.id = s.created_by
left join lateral (select a.decision from public.sample_approvals a where a.sample_id = s.id and a.stage = 'initial' order by a.round desc limit 1) ia on true
left join lateral (select a.decision, a.decided_at, a.decided_by from public.sample_approvals a where a.sample_id = s.id and a.stage = 'final' order by a.round desc limit 1) fa on true
left join public.app_users fu on fu.id = fa.decided_by
order by s.sl_no;

create view sheet."02 Process log" as
select
  e.sl_no as "SL NO",
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  case e.piece when 1 then '1st sample' else '2nd sample' end as "PIECE",
  p.name as "PROCESS",
  v.name as "VENDOR",
  concat_ws(' + ', w1.name, w2.name) as "WASH TYPE",
  e.remarks as "REMARKS",
  e.sent_date as "SENT ON",
  e.received_date as "RECEIVED ON",
  case when e.received_date is null then 'At vendor' else 'Received' end as "STATUS",
  coalesce(e.received_date, (now() at time zone 'Asia/Kolkata')::date) - e.sent_date as "DAYS",
  cu.name as "SENT BY",
  ru.name as "RECEIVED BY"
from public.sample_process_entries e
join public.samples s on s.id = e.sample_id
left join public.processes p on p.id = e.process_id
left join public.vendors v on v.id = e.vendor_id
left join public.wash_types w1 on w1.id = e.wash_type_id
left join public.wash_types w2 on w2.id = e.wash_type_2_id
left join public.app_users cu on cu.id = e.created_by
left join public.app_users ru on ru.id = e.received_by
order by e.sl_no;

create view sheet."03 Sample fabrics" as
select
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  f.name as "FABRIC",
  (select string_agg(c.name, ', ' order by c.name) from public.sample_fabric_components fc join public.components c on c.id = fc.component_id where fc.sample_fabric_id = sf.id) as "COMPONENTS",
  v.code as "VENDOR CODE",
  sf.rate as "RATE"
from public.sample_fabrics sf
join public.samples s on s.id = sf.sample_id
left join public.fabrics f on f.id = sf.fabric_id
left join public.fabric_vendors v on v.id = sf.vendor_id
order by s.sl_no, sf.sl_no;

create view sheet."04 Sample accessories" as
select
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  a.name as "ACCESSORY",
  initcap(replace(sa.qty_type, '_', ' ')) as "QTY TYPE",
  sa.qty as "QTY",
  sa.breadth as "BREADTH",
  v.code as "VENDOR CODE",
  sa.rate as "RATE",
  sa.remarks as "REMARKS"
from public.sample_accessories sa
join public.samples s on s.id = sa.sample_id
left join public.accessories a on a.id = sa.accessory_id
left join public.accessory_vendors v on v.id = sa.vendor_id
order by s.sl_no, sa.sl_no;

create view sheet."05 Wishlist" as
select
  w.wishlist_no as "WISHLIST ID",
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  case when coalesce(w.repeat_no, 0) = 0 then 'New' else 'Repeat ' || w.repeat_no end as "TYPE",
  sr.size as "SIZE",
  sr.ratio as "RATIO",
  sr.pieces_per_set as "PCS PER SET",
  w.qty as "QTY",
  round(w.qty::numeric / nullif(sr.pieces_per_set, 0), 2) as "SETS",
  (select count(*) from public.cads c where c.sample_id = w.sample_id and c.size_ratio_id = w.size_ratio_id) as "CAD DRAWINGS",
  cu.name as "ADDED BY",
  (w.created_at at time zone 'Asia/Kolkata')::date as "ADDED ON"
from public.wishlist_entries w
join public.samples s on s.id = w.sample_id
left join public.size_ratios sr on sr.id = w.size_ratio_id
left join public.app_users cu on cu.id = w.created_by
order by w.sl_no;

create view sheet."06 CAD drawings" as
select
  c.cad_no as "CAD NO",
  c.name as "DRAWING NAME",
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  sr.size as "SIZE",
  sr.ratio as "RATIO",
  r.position as "ROW",
  cp.name as "PARTICULAR",
  initcap(r.fabric_type) as "PRIMARY / SECONDARY",
  (select string_agg(x.name, ', ' order by x.name) from public.components x where x.id = any (r.component_ids)) as "COMPONENTS",
  r.msrmnt as "MSRMNT",
  r.paina as "PAINA",
  r.pcs_in_layer as "PCS IN LAYER",
  r.panels as "PANELS",
  r.efficiency as "EFFICIENCY",
  f.name as "FABRIC",
  v.code as "VENDOR CODE",
  r.rate as "RATE",
  cu.name as "ENTERED BY",
  (c.created_at at time zone 'Asia/Kolkata')::date as "ENTERED ON"
from public.cads c
join public.samples s on s.id = c.sample_id
left join public.size_ratios sr on sr.id = c.size_ratio_id
left join public.cad_rows r on r.cad_id = c.id
left join public.cad_particulars cp on cp.id = r.particular_id
left join public.fabrics f on f.id = r.fabric_id
left join public.fabric_vendors v on v.id = r.vendor_id
left join public.app_users cu on cu.id = c.created_by
order by c.sl_no, r.position;

create view sheet."07 Material lists" as
select
  w.wishlist_no as "WISHLIST ID",
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  initcap(replace(m.kind, '_', ' ')) as "LIST",
  m.position as "LINE",
  coalesce(f.name, a.name) as "MATERIAL",
  coalesce(fv.code, av.code) as "VENDOR CODE",
  m.rate as "RATE",
  m.msrmnt as "MSRMNT",
  m.pcs_in_layer as "PCS IN LAYER",
  m.paina as "PAINA",
  case when m.accessory_id is not null then initcap(replace(m.qty_type, '_', ' ')) end as "QTY TYPE",
  case when m.colour_specific then case m.colour_follows when 'neutral' then 'Neutral: ' || coalesce(m.neutral_colour, '') else 'Base colour' end end as "COLOUR FOLLOWS",
  case when m.not_required is not null then 'Yes' end as "NOT REQUIRED",
  m.not_required_remark as "NOT REQUIRED REMARK",
  (ml.confirmed_at at time zone 'Asia/Kolkata')::date as "LIST CONFIRMED ON",
  (select string_agg(distinct p.po_no, ', ') from public.po_lines l join public.purchase_orders p on p.id = l.po_id where l.material_item_id = m.id and p.status = 'raised') as "PO NO",
  (select sum(l.total_qty) from public.po_lines l join public.purchase_orders p on p.id = l.po_id where l.material_item_id = m.id and p.status = 'raised') as "ORDERED QTY"
from public.material_items m
join public.wishlist_entries w on w.id = m.wishlist_entry_id
join public.samples s on s.id = w.sample_id
left join public.material_lists ml on ml.wishlist_entry_id = m.wishlist_entry_id and ml.kind = m.kind
left join public.fabrics f on f.id = m.fabric_id
left join public.accessories a on a.id = m.accessory_id
left join public.fabric_vendors fv on fv.id = m.fabric_vendor_id
left join public.accessory_vendors av on av.id = m.accessory_vendor_id
order by w.sl_no, m.kind, m.position;

create view sheet."08 PO lines" as
select
  p.po_no as "PO NO",
  initcap(p.kind) as "FABRIC / ACCESSORY",
  case when p.is_open then 'Open order' else initcap(coalesce(l.item_type, 'primary')) end as "PRIMARY / SECONDARY",
  initcap(p.status) as "STATUS",
  p.order_date as "ORDER DATE",
  coalesce(fv.code, av.code) as "VENDOR CODE",
  coalesce(fv.name, av.name) as "VENDOR NAME",
  w.wishlist_no as "WISHLIST ID",
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  l.position as "LINE",
  coalesce(f.name, a.name) as "ITEM",
  l.dimension as "DIMENSION",
  array_to_string(l.colours, ', ') as "COLOURS",
  l.qty_text as "QTY AS TYPED",
  l.total_qty as "TOTAL QTY",
  l.unit as "UNIT",
  l.rate as "RATE",
  l.amount as "AMOUNT",
  l.promise_days as "PROMISE DAYS",
  l.promised_date as "PROMISED DATE",
  l.folds as "FOLDS",
  l.paina as "PAINA",
  coalesce(rc.qty, 0) as "RECEIVED QTY",
  greatest(l.total_qty - coalesce(rc.qty, 0), 0) as "PENDING QTY",
  case when l.completed_at is not null then 'Yes' end as "MARKED COMPLETE",
  l.lot_no as "LOT NO",
  p.remarks as "PO REMARKS",
  p.cancel_remarks as "CANCEL REMARKS",
  cu.name as "RAISED BY",
  (p.created_at at time zone 'Asia/Kolkata')::date as "RAISED ON"
from public.purchase_orders p
join public.po_lines l on l.po_id = p.id
left join public.fabric_vendors fv on fv.id = p.fabric_vendor_id
left join public.accessory_vendors av on av.id = p.accessory_vendor_id
left join public.wishlist_entries w on w.id = p.wishlist_entry_id
left join public.samples s on s.id = coalesce(p.sample_id, w.sample_id)
left join public.fabrics f on f.id = l.fabric_id
left join public.accessories a on a.id = l.accessory_id
left join public.app_users cu on cu.id = p.created_by
left join lateral (select sum(ri.qty) as qty from public.po_receipt_items ri where ri.po_line_id = l.id) rc on true
order by p.sl_no, l.position;

create view sheet."09 Receipts" as
select
  p.po_no as "PO NO",
  initcap(p.kind) as "FABRIC / ACCESSORY",
  coalesce(fv.code, av.code) as "VENDOR CODE",
  r.received_date as "RECEIVED ON",
  r.bill_no as "BILL NO",
  r.bill_date as "BILL DATE",
  coalesce(f.name, a.name) as "ITEM",
  l.colours[ri.colour_no] as "COLOUR",
  ri.qty as "QTY",
  l.unit as "UNIT",
  l.lot_no as "LOT NO",
  cu.name as "ENTERED BY"
from public.po_receipts r
join public.purchase_orders p on p.id = r.po_id
join public.po_receipt_items ri on ri.receipt_id = r.id
join public.po_lines l on l.id = ri.po_line_id
left join public.fabric_vendors fv on fv.id = p.fabric_vendor_id
left join public.accessory_vendors av on av.id = p.accessory_vendor_id
left join public.fabrics f on f.id = l.fabric_id
left join public.accessories a on a.id = l.accessory_id
left join public.app_users cu on cu.id = r.created_by
order by r.sl_no, l.position, ri.colour_no;

create view sheet."10 PO follow-ups" as
select
  p.po_no as "PO NO",
  coalesce(fv.code, av.code) as "VENDOR CODE",
  fu.followup_date as "FOLLOW-UP ON",
  fu.remark as "REMARK",
  fu.promised_date as "NEW PROMISED DATE",
  cu.name as "BY"
from public.po_followups fu
join public.purchase_orders p on p.id = fu.po_id
left join public.fabric_vendors fv on fv.id = p.fabric_vendor_id
left join public.accessory_vendors av on av.id = p.accessory_vendor_id
left join public.app_users cu on cu.id = fu.created_by
order by fu.sl_no;

create view sheet."11 Masters" as
select master as "MASTER", name as "NAME", code as "CODE", case when is_active then 'Yes' else 'No' end as "IN USE"
from (
  select 1 as at, 'Fabrics' as master, sl_no, name, null::text as code, is_active from public.fabrics
  union all select 2, 'Fabric vendors', sl_no, name, code, is_active from public.fabric_vendors
  union all select 3, 'Accessories', sl_no, name, case when is_primary then 'Primary' end, is_active from public.accessories
  union all select 4, 'Accessory vendors', sl_no, name, code, is_active from public.accessory_vendors
  union all select 5, 'Vendors', sl_no, name, null, is_active from public.vendors
  union all select 6, 'Processes', sl_no, name, null, is_active from public.processes
  union all select 7, 'Wash types', sl_no, name, null, is_active from public.wash_types
  union all select 8, 'Colours', sl_no, name, null, is_active from public.colours
  union all select 9, 'Components', sl_no, name, null, is_active from public.components
  union all select 10, 'Product types', sl_no, name, null, is_active from public.product_types
  union all select 11, 'Collections', sl_no, name, null, is_active from public.collections
  union all select 12, 'Tags', sl_no, name, null, is_active from public.tags
  union all select 13, 'References', sl_no, name, initcap(piece_type), is_active from public.sample_reference_options
  union all select 14, 'CAD particulars', sl_no, name, null, is_active from public.cad_particulars
  union all select 15, 'Sizes and ratios', sl_no, concat_ws(' ', size, ratio), pieces_per_set || ' pcs per set', is_active from public.size_ratios
  union all select 16, 'Departments', sl_no, name, null, is_active from public.departments
  union all select 17, 'Designations', sl_no, name, null, is_active from public.designations
) m
order by at, sl_no;

create view sheet."12 Users" as
select
  u.name as "NAME",
  d.name as "DEPARTMENT",
  g.name as "DESIGNATION",
  initcap(u.authority) as "AUTHORITY",
  case when u.can_sign_in then 'Yes' else 'No' end as "CAN SIGN IN",
  case when u.is_active then 'Yes' else 'No' end as "IN USE"
from public.app_users u
left join public.departments d on d.id = u.department_id
left join public.designations g on g.id = u.designation_id
order by u.sl_no;

-- The key of the copy. Only its fingerprint is kept, so the key itself is seen once,
-- when it is made.
create table private.sheet_copy (
  id boolean primary key default true check (id),
  key_hash text not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.app_users(id),
  last_run_at timestamptz
);
alter table private.sheet_copy enable row level security;

-- Makes a new key (authority All) and gives it back once. The old key stops working.
create function public.new_sheet_copy_key() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_key text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not private.is_admin() then
    raise exception 'Only people with authority All can make the key of the Google Sheet copy';
  end if;
  insert into private.sheet_copy (id, key_hash, created_at, created_by, last_run_at)
  values (true, encode(sha256(convert_to(v_key, 'UTF8')), 'hex'), now(), private.current_app_user_id(), null)
  on conflict (id) do update set key_hash = excluded.key_hash, created_at = excluded.created_at, created_by = excluded.created_by, last_run_at = null;
  return v_key;
end $$;
revoke all on function public.new_sheet_copy_key() from public, anon;
grant execute on function public.new_sheet_copy_key() to authenticated;

-- Whether a key is there, and when the sheet last asked for the data (authority All).
create function public.sheet_copy_status() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only people with authority All can see the Google Sheet copy';
  end if;
  return coalesce(
    (select json_build_object('has_key', true, 'created_at', c.created_at, 'created_by', u.name, 'last_run_at', c.last_run_at)
     from private.sheet_copy c left join public.app_users u on u.id = c.created_by),
    json_build_object('has_key', false));
end $$;
revoke all on function public.sheet_copy_status() from public, anon;
grant execute on function public.sheet_copy_status() to authenticated;

-- What the sheet's script asks for: every tab, with its headings, the kind of each
-- column (text, number or date) and its rows. Needs the key; reads only.
create function public.sheet_export(p_key text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');
  v record;
  v_cols text;
  v_heads json;
  v_types json;
  v_rows json;
  v_tabs json[] := '{}';
begin
  if not exists (select 1 from private.sheet_copy where key_hash = v_hash) then
    raise exception 'The key of the Google Sheet copy is not right. Make a new key in Masters and put it in the script.';
  end if;
  for v in
    select c.oid, c.relname from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'sheet' and c.relkind = 'v' order by c.relname
  loop
    select string_agg(format('%I', a.attname), ', ' order by a.attnum),
           json_agg(a.attname order by a.attnum),
           json_agg(case when a.atttypid = 'date'::regtype then 'date'
                         when a.atttypid in ('numeric'::regtype, 'integer'::regtype, 'bigint'::regtype, 'smallint'::regtype) then 'number'
                         else 'text' end order by a.attnum)
    into v_cols, v_heads, v_types
    from pg_catalog.pg_attribute a where a.attrelid = v.oid and a.attnum > 0 and not a.attisdropped;
    execute format('select coalesce(json_agg(json_build_array(%s)), ''[]''::json) from sheet.%I', v_cols, v.relname) into v_rows;
    v_tabs := v_tabs || json_build_object('name', regexp_replace(v.relname, '^\d+ ', ''), 'headers', v_heads, 'types', v_types, 'rows', v_rows);
  end loop;
  update private.sheet_copy set last_run_at = now() where id;
  return json_build_object('generated_at', to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI'), 'tabs', array_to_json(v_tabs));
end $$;
revoke all on function public.sheet_export(text) from public;
grant execute on function public.sheet_export(text) to anon, authenticated;
