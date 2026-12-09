-- Picture links in the Google Sheet copy. The file store of the app is open to anyone
-- who has the link of a file (Nihal's choice, 9 Dec 2026: links that open with no
-- sign-in), so a link is simply the address of the file.
create function private.file_link(p_path text) returns text
language sql immutable set search_path = '' as $$
  select case when nullif(btrim(p_path), '') is not null
              then 'https://hcddljhrqfblulzjfoby.supabase.co/storage/v1/object/public/samples/' || p_path end;
$$;
revoke all on function private.file_link(text) from public, anon, authenticated;

create or replace view sheet."01 Samples" as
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
  to_char(s.created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI') as "ENTERED AT",
  private.file_link(s.concept_image_path) as "CONCEPT PICTURE",
  private.file_link((select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'first')) as "1ST SAMPLE PICTURE",
  private.file_link((select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'second')) as "2ND SAMPLE PICTURE",
  private.file_link((select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'photoshoot')) as "PHOTOSHOOT PICTURE"
from public.samples s
left join public.app_users d on d.id = s.designer_id
left join public.product_types pt on pt.id = s.product_type_id
left join public.collections col on col.id = s.collection_id
left join public.app_users cu on cu.id = s.created_by
left join lateral (select a.decision from public.sample_approvals a where a.sample_id = s.id and a.stage = 'initial' order by a.round desc limit 1) ia on true
left join lateral (select a.decision, a.decided_at, a.decided_by from public.sample_approvals a where a.sample_id = s.id and a.stage = 'final' order by a.round desc limit 1) fa on true
left join public.app_users fu on fu.id = fa.decided_by
order by s.sl_no;

create or replace view sheet."09 Receipts" as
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
  cu.name as "ENTERED BY",
  private.file_link(r.photo_path) as "BILL PHOTO"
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
) m
order by at, sl_no;

-- What the sheet's script asks for: every tab, with its headings, the kind of each
-- column (text, number, date, or link for a picture) and its rows. Needs the key; reads only.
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
