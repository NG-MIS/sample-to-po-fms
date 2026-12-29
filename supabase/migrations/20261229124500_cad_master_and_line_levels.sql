-- 29 Dec 2026.
-- (1) Every wishlist entry is given to a CAD master: an active person of department CAD with
--     the designation "CAD master". Required on a new entry once at least one CAD master exists.
-- (2) The designer's fabric and accessory lines of a sample can be marked Primary or Secondary
--     (optional); the material lists offer the marked ones as suggestions.
-- Only additions: no existing entry is changed.

alter table public.wishlist_entries add column cad_master_id uuid references public.app_users (id);
create index wishlist_entries_cad_master_id_idx on public.wishlist_entries (cad_master_id);
alter table public.sample_fabrics add column level text check (level in ('primary', 'secondary'));
alter table public.sample_accessories add column level text check (level in ('primary', 'secondary'));

-- The designation the system depends on, like the department CAD.
insert into public.designations (name) values ('CAD master') on conflict (lower(btrim(name))) do nothing;

create or replace function private.guard_system_names()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if (tg_table_name = 'departments' and lower(btrim(old.name)) in ('sample', 'management', 'cad', 'fabric store', 'accessory store'))
     or (tg_table_name = 'roles' and lower(btrim(old.name)) = 'designer')
     or (tg_table_name = 'designations' and lower(btrim(old.name)) = 'cad master')
  then
    if lower(btrim(new.name)) <> lower(btrim(old.name)) or not new.is_active then
      raise exception '"%" is used by the system to decide who may do what, so it cannot be renamed or switched inactive', old.name;
    end if;
  end if;
  return new;
end
$function$;
create trigger guard_system_names before update on public.designations
  for each row execute function private.guard_system_names();

create or replace function private.is_cad_master(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from public.app_users u
    join public.departments d on d.id = u.department_id and lower(btrim(d.name)) = 'cad'
    join public.designations g on g.id = u.designation_id and lower(btrim(g.name)) = 'cad master'
    where u.is_active and (p_id is null or u.id = p_id)
  )
$function$;
revoke all on function private.is_cad_master(uuid) from public, anon;

-- p_id null asks "is a CAD master needed": it is, once there is one to choose.
-- p_old is the CAD master the entry already has, which may stay even if no longer one.
create or replace function private.check_cad_master(p_id uuid, p_old uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if p_id is null then
    if private.is_cad_master(null) then
      raise exception 'Choose the CAD master of every wishlist entry';
    end if;
    return;
  end if;
  if p_id is not distinct from p_old then
    return;
  end if;
  if not private.is_cad_master(p_id) then
    raise exception 'The CAD master must be an active person of department CAD with the designation CAD master';
  end if;
end
$function$;
revoke all on function private.check_cad_master(uuid, uuid) from public, anon;

-- Changes one piece of a routine or view, and refuses unless that piece is there exactly once.
create function pg_temp.swap(p_def text, p_old text, p_new text) returns text language plpgsql as $swap$
begin
  if (length(p_def) - length(replace(p_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'Not shaped as expected, nothing was changed: %', left(p_old, 60);
  end if;
  return replace(p_def, p_old, p_new);
end
$swap$;

do $do$
declare
  v text;
begin
  -- adding to the wishlist takes the CAD master of each entry
  v := pg_get_functiondef('public.add_wishlist_entries(uuid, jsonb)'::regprocedure);
  v := pg_temp.swap(v, E'  v_qty integer;\n', E'  v_qty integer;\n  v_cad_master uuid;\n');
  v := pg_temp.swap(v, E'    perform private.check_wishlist_values(v_size_ratio_id, v_qty, null);\n',
    E'    perform private.check_wishlist_values(v_size_ratio_id, v_qty, null);\n    v_cad_master := nullif(e ->> ''cad_master_id'', '''')::uuid;\n    perform private.check_cad_master(v_cad_master, null);\n');
  v := pg_temp.swap(v, '(wishlist_no, sample_id, repeat_no, size_ratio_id, qty, created_by)', '(wishlist_no, sample_id, repeat_no, size_ratio_id, qty, cad_master_id, created_by)');
  v := pg_temp.swap(v, 'values (v_no, p_sample_id, v_next, v_size_ratio_id, v_qty, v_me)', 'values (v_no, p_sample_id, v_next, v_size_ratio_id, v_qty, v_cad_master, v_me)');
  execute v;

  -- the designer's fabric lines keep Primary or Secondary; a caller that does not send it leaves it as it is
  v := pg_get_functiondef('private.write_sample_fabrics(uuid, jsonb)'::regprocedure);
  v := pg_temp.swap(v, E'  v_rate numeric;\n', E'  v_rate numeric;\n  v_level text;\n');
  v := pg_temp.swap(v, E'    if v_fabric_id is null and v_name <> '''' then\n',
    E'    v_level := case when e ? ''level'' then nullif(e ->> ''level'', '''') else v_old.level end;\n    if v_level is not null and v_level not in (''primary'', ''secondary'') then\n      raise exception ''A fabric is Primary or Secondary'';\n    end if;\n\n    if v_fabric_id is null and v_name <> '''' then\n');
  v := pg_temp.swap(v, '(sample_id, fabric_id, vendor_id, rate, created_by)', '(sample_id, fabric_id, vendor_id, rate, level, created_by)');
  v := pg_temp.swap(v, 'values (p_sample_id, v_fabric_id, v_vendor_id, v_rate, v_me)', 'values (p_sample_id, v_fabric_id, v_vendor_id, v_rate, v_level, v_me)');
  v := pg_temp.swap(v, '(v_old.fabric_id, v_old.vendor_id, v_old.rate) is distinct from (v_fabric_id, v_vendor_id, round(v_rate, 2))',
    '(v_old.fabric_id, v_old.vendor_id, v_old.rate, v_old.level) is distinct from (v_fabric_id, v_vendor_id, round(v_rate, 2), v_level)');
  v := pg_temp.swap(v, 'vendor_id = v_vendor_id, rate = v_rate, updated_at', 'vendor_id = v_vendor_id, rate = v_rate, level = v_level, updated_at');
  execute v;

  -- the same for the accessory lines
  v := pg_get_functiondef('private.write_sample_accessories(uuid, jsonb)'::regprocedure);
  v := pg_temp.swap(v, E'  v_remarks text;\n', E'  v_remarks text;\n  v_level text;\n');
  v := pg_temp.swap(v, E'    if v_accessory_id is null and v_name <> '''' then\n',
    E'    v_level := case when e ? ''level'' then nullif(e ->> ''level'', '''') else v_old.level end;\n    if v_level is not null and v_level not in (''primary'', ''secondary'') then\n      raise exception ''An accessory is Primary or Secondary'';\n    end if;\n\n    if v_accessory_id is null and v_name <> '''' then\n');
  v := pg_temp.swap(v, '(sample_id, accessory_id, qty_type, qty, breadth, vendor_id, rate, remarks, created_by)', '(sample_id, accessory_id, qty_type, qty, breadth, vendor_id, rate, remarks, level, created_by)');
  v := pg_temp.swap(v, 'values (p_sample_id, v_accessory_id, v_type, v_qty, v_breadth, v_vendor_id, v_rate, v_remarks, v_me)', 'values (p_sample_id, v_accessory_id, v_type, v_qty, v_breadth, v_vendor_id, v_rate, v_remarks, v_level, v_me)');
  v := pg_temp.swap(v, '(v_old.accessory_id, v_old.qty_type, v_old.qty, v_old.breadth, v_old.vendor_id, v_old.rate, v_old.remarks)', '(v_old.accessory_id, v_old.qty_type, v_old.qty, v_old.breadth, v_old.vendor_id, v_old.rate, v_old.remarks, v_old.level)');
  v := pg_temp.swap(v, 'is distinct from (v_accessory_id, v_type, v_qty, v_breadth, v_vendor_id, v_rate, v_remarks) then', 'is distinct from (v_accessory_id, v_type, v_qty, v_breadth, v_vendor_id, v_rate, v_remarks, v_level) then');
  v := pg_temp.swap(v, 'rate = v_rate, remarks = v_remarks, updated_at', 'rate = v_rate, remarks = v_remarks, level = v_level, updated_at');
  execute v;

  -- Google Sheet copy: one new column at the end of three tabs (the script adds it by itself)
  v := pg_get_viewdef('sheet."05 Wishlist"'::regclass, true);
  v := pg_temp.swap(v, 'AS "ADDED ON"', E'AS "ADDED ON",\n    ( SELECT u.name FROM public.app_users u WHERE u.id = w.cad_master_id) AS "CAD MASTER"');
  execute 'create or replace view sheet."05 Wishlist" as ' || v;
  v := pg_get_viewdef('sheet."03 Sample fabrics"'::regclass, true);
  v := pg_temp.swap(v, 'sf.rate AS "RATE"', E'sf.rate AS "RATE",\n    initcap(sf.level) AS "TYPE"');
  execute 'create or replace view sheet."03 Sample fabrics" as ' || v;
  v := pg_get_viewdef('sheet."04 Sample accessories"'::regclass, true);
  v := pg_temp.swap(v, 'sa.remarks AS "REMARKS"', E'sa.remarks AS "REMARKS",\n    initcap(sa.level) AS "TYPE"');
  execute 'create or replace view sheet."04 Sample accessories" as ' || v;
end
$do$;

-- Authority All can also change the CAD master of an entry (left as it is when not given).
drop function public.correct_wishlist_entry(uuid, uuid, integer);
create function public.correct_wishlist_entry(p_id uuid, p_size_ratio_id uuid, p_qty integer, p_cad_master_id uuid default null)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  v_old public.wishlist_entries;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  if not private.is_admin() then
    raise exception 'Only a person with authority All can change a wishlist entry';
  end if;
  select * into v_old from public.wishlist_entries where id = p_id for update;
  if not found then
    raise exception 'Wishlist entry not found';
  end if;
  perform private.check_wishlist_values(p_size_ratio_id, p_qty, v_old.size_ratio_id);
  if p_cad_master_id is not null then
    perform private.check_cad_master(p_cad_master_id, v_old.cad_master_id);
  end if;
  update public.wishlist_entries
  set size_ratio_id = p_size_ratio_id, qty = p_qty, cad_master_id = coalesce(p_cad_master_id, cad_master_id), updated_at = now(), updated_by = v_me
  where id = p_id;
end
$function$;
revoke all on function public.correct_wishlist_entry(uuid, uuid, integer, uuid) from public, anon;
grant execute on function public.correct_wishlist_entry(uuid, uuid, integer, uuid) to authenticated, service_role;

notify pgrst, 'reload schema';
