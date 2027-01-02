-- The code of a fabric vendor and of an accessory vendor is optional (2 Jan 2027).
-- Where a vendor is shown by its code, the full name is shown when there is no code.
alter table public.fabric_vendors alter column code drop not null;
alter table public.accessory_vendors alter column code drop not null;

-- a code typed as spaces only is kept as "no code"
create or replace function private.caps_name_code() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.name is not null then new.name := private.caps(new.name); end if;
  new.code := nullif(private.caps(new.code), '');
  return new;
end $$;

-- Google Sheet copy: the VENDOR CODE column of seven tabs shows the name when the vendor has no code.
-- (The Masters tab keeps the real code, blank when there is none.)
do $$
declare
  v record;
  v_def text;
  v_new text;
begin
  for v in
    select c.oid, c.relname from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'sheet' and c.relkind = 'v'
      and c.relname in ('03 Sample fabrics', '04 Sample accessories', '06 CAD drawings', '07 Material lists', '08 PO lines', '09 Receipts', '10 PO follow-ups')
  loop
    v_def := pg_catalog.pg_get_viewdef(v.oid);
    v_new := regexp_replace(v_def, '\m(v|fv|av)\.code\M', 'COALESCE(\1.code, \1.name)', 'g');
    if v_new = v_def then
      raise exception 'The tab % has no vendor code to change', v.relname;
    end if;
    execute format('create or replace view sheet.%I as %s', v.relname, v_new);
  end loop;
end $$;
