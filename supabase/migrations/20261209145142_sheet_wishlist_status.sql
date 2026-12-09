-- A tab of the Google Sheet copy that reads like the Wishlist screen: each item with
-- the sign of where the ordering and the receiving of its four lists stand.

-- Where one list of a wishlist item stands; the same rules as the Wishlist screen.
--   order_state:   na | none | pending | part | full
--   receive_state: na | due | part | full
create function private.list_state(p_entry uuid, p_kind text, out order_state text, out receive_state text)
language sql stable security definer set search_path = '' as $$
  with share as (
    select coalesce((select s.receive_allowance from public.purchase_settings s limit 1), 0) / 100.0 as part
  ),
  items as (
    select m.id, m.not_required is not null as skipped
    from public.material_items m where m.wishlist_entry_id = p_entry and m.kind = p_kind
  ),
  lines as (
    -- every line of a raised PO for these materials: has all of it come (or was it closed short), has any of it come
    select l.material_item_id, l.po_id,
      (l.completed_at is not null or not exists (
         select 1
         from generate_series(1, greatest(cardinality(l.colours), 1)) as no
         cross join lateral (
           select case when cardinality(l.colours) = 0 then l.total_qty
                       when cardinality(string_to_array(l.qty_text, '+')) = 1 then (string_to_array(l.qty_text, '+'))[1]::numeric
                       else coalesce((string_to_array(l.qty_text, '+'))[no]::numeric, 0) end as ordered,
                  coalesce((select sum(ri.qty) from public.po_receipt_items ri where ri.po_line_id = l.id and ri.colour_no = no), 0) as came
         ) q
         where q.came <= 0 or q.came < q.ordered * (1 - (select part from share)) - 0.000000001
       )) as done,
      exists (select 1 from public.po_receipt_items ri where ri.po_line_id = l.id) as started
    from public.po_lines l
    join public.purchase_orders p on p.id = l.po_id and p.status = 'raised'
    join items i on i.id = l.material_item_id
  ),
  orders as (
    select material_item_id, po_id, bool_and(done) as received, bool_or(started) as started from lines group by material_item_id, po_id
  ),
  facts as (
    select
      (select count(*) from items) as n,
      (select count(*) from items i where not i.skipped and exists (select 1 from orders o where o.material_item_id = i.id)) as ordered,
      (select count(*) from items i where i.skipped) as skipped,
      (select count(*) from orders) as n_orders,
      (select count(*) from orders o where o.received) as n_received,
      (select count(*) from orders o where o.received or o.started) as n_started,
      exists (select 1 from public.material_lists ml where ml.wishlist_entry_id = p_entry and ml.kind = p_kind and ml.not_required_at is not null) as list_skipped,
      exists (select 1 from public.material_lists ml where ml.wishlist_entry_id = p_entry and ml.kind = p_kind and ml.confirmed_at is not null) as confirmed
  )
  select
    case when f.list_skipped and f.n = 0 then 'na'
         when not f.confirmed then 'none'
         when f.ordered + f.skipped < f.n then case when f.ordered + f.skipped > 0 then 'part' else 'pending' end
         when f.ordered > 0 then 'full'
         else 'na' end,
    case when f.n_orders = 0 then 'na'
         when f.n_received = f.n_orders then 'full'
         when f.n_started > 0 then 'part'
         else 'due' end
  from facts f;
$$;
revoke all on function private.list_state(uuid, text) from public, anon, authenticated;

-- The sign of a state with its colour, as "sign|#colour", from the Symbols master.
create function private.sign_of(p_key text) returns text
language sql stable security definer set search_path = '' as $$
  select s.symbol || '|' || s.colour from public.status_symbols s where s.key = p_key;
$$;
revoke all on function private.sign_of(text) from public, anon, authenticated;

create view sheet."051 Wishlist status" as
select
  coalesce(s.design_no::text, s.sample_no) as "DESIGN / SAMPLE NO",
  private.file_link(coalesce(
    (select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'photoshoot'),
    (select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'second'),
    (select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'first'),
    s.concept_image_path)) as "PICTURE",
  case when coalesce(w.repeat_no, 0) = 0 then 'New' else 'Repeat' end as "TYPE",
  sr.size as "SIZE",
  sr.ratio as "RATIO",
  w.qty as "QTY (PCS)",
  case when exists (select 1 from public.primary_accessory_lines pl where pl.sample_id = w.sample_id and pl.size_ratio_id = w.size_ratio_id) then 'Yes' else 'No' end as "CAD ACC. LIST",
  private.sign_of('order_' || pf.order_state) as "PRI. FABRIC ORDER",
  private.sign_of('receive_' || pf.receive_state) as "PRI. FABRIC RECD",
  private.sign_of('order_' || pa.order_state) as "PRI. ACC. ORDER",
  private.sign_of('receive_' || pa.receive_state) as "PRI. ACC. RECD",
  private.sign_of('order_' || sf.order_state) as "SEC. FABRIC ORDER",
  private.sign_of('receive_' || sf.receive_state) as "SEC. FABRIC RECD",
  private.sign_of('order_' || sa.order_state) as "SEC. ACC. ORDER",
  private.sign_of('receive_' || sa.receive_state) as "SEC. ACC. RECD",
  w.wishlist_no as "WISHLIST ID",
  s.sample_no as "SAMPLE NO"
from public.wishlist_entries w
join public.samples s on s.id = w.sample_id
left join public.size_ratios sr on sr.id = w.size_ratio_id
cross join lateral private.list_state(w.id, 'primary_fabric') pf
cross join lateral private.list_state(w.id, 'primary_accessory') pa
cross join lateral private.list_state(w.id, 'secondary_fabric') sf
cross join lateral private.list_state(w.id, 'secondary_accessory') sa
order by w.sl_no;

create or replace view sheet."11 Masters" as
select master as "MASTER", name as "NAME", code as "CODE", case when is_active then 'Yes' else 'No' end as "IN USE", private.file_link(image_path) as "PICTURE"
from (
  select 1 as at, 'Fabrics' as master, sl_no, name, null::text as code, is_active, null::text as image_path from public.fabrics
  union all select 2, 'Fabric vendors', sl_no, name, code, is_active, null from public.fabric_vendors
  union all select 3, 'Accessories', sl_no, name, case when is_primary then 'Primary' end, is_active, null from public.accessories
  union all select 4, 'Accessory vendors', sl_no, name, code, is_active, null from public.accessory_vendors
  union all select 5, 'Vendors', sl_no, name, null, is_active, null from public.vendors
  union all select 6, 'Processes', sl_no, name, null, is_active, null from public.processes
  union all select 7, 'Wash types', sl_no, name, null, is_active, null from public.wash_types
  union all select 8, 'Colours', sl_no, name, null, is_active, null from public.colours
  union all select 9, 'Components', sl_no, name, null, is_active, null from public.components
  union all select 10, 'Product types', sl_no, name, null, is_active, null from public.product_types
  union all select 11, 'Collections', sl_no, name, null, is_active, null from public.collections
  union all select 12, 'Tags', sl_no, name, null, is_active, null from public.tags
  union all select 13, 'References', sl_no, name, initcap(piece_type), is_active, image_path from public.sample_reference_options
  union all select 14, 'CAD particulars', sl_no, name, null, is_active, null from public.cad_particulars
  union all select 15, 'Sizes and ratios', sl_no, concat_ws(' ', size, ratio), pieces_per_set || ' pcs per set', is_active, null from public.size_ratios
  union all select 16, 'Departments', sl_no, name, null, is_active, null from public.departments
  union all select 17, 'Designations', sl_no, name, null, is_active, null from public.designations
  union all select 18, 'Symbols', position, meaning, symbol, true, null from public.status_symbols
) m
order by at, sl_no;

-- What the sheet's script asks for: every tab, with its headings, the kind of each
-- column (text, number, date, link for a picture, or sign for a symbol with its colour) and its rows. Needs the key; reads only.
create or replace function public.sheet_export(p_key text) returns json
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
           json_agg(case when a.attname ~ '(PICTURE|PHOTO)$' then 'link'
                         when a.attname ~ ' (ORDER|RECD)$' then 'sign'
                         when a.atttypid = 'date'::regtype then 'date'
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
