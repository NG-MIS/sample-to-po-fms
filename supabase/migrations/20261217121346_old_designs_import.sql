-- 17 Dec 2026: old designs and samples still running in the earlier system can be brought in.
-- Nihal: "as the mumbai samples i want to upload all our historical designs", "i want 2, so that
-- we can create wishlist".
--   * a design number may hold letters (it was a plain number)
--   * an old design (it comes with its design number) need not have a date, designer, concept
--     picture, components, product type, collection or denim type
--   * new sample numbers and new design numbers skip a number that is already taken
--   * import_old_sample() brings in one row of the import file
--   * Google Sheet copy: the Samples tab gets BRAND and OLD DESIGN at the end

-- 1. Samples: the old mark, and what may be empty on an old design
alter table public.samples
  add column is_old boolean not null default false,
  add column imported_at timestamptz;
alter table public.samples
  alter column creation_date drop not null,
  alter column designer_id drop not null,
  alter column concept_image_path drop not null,
  alter column series_number drop not null;
alter table public.samples
  add constraint samples_required_unless_old
    check (is_old or (creation_date is not null and designer_id is not null and concept_image_path is not null)),
  add constraint samples_number_unless_imported check (series_number is not null or imported_at is not null),
  add constraint samples_old_is_imported check (not is_old or imported_at is not null);
comment on column public.samples.is_old is 'An old design brought in with its design number. It stays off the waiting lists.';
comment on column public.samples.imported_at is 'Set on every sample brought in by import_old_sample, old design or still running.';

create function private.is_old_sample(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select coalesce((select s.is_old from public.samples s where s.id = p_id), false)
$$;
revoke all on function private.is_old_sample(uuid) from public, anon;
grant execute on function private.is_old_sample(uuid) to authenticated;

-- used only while this change is applied: replaces a piece of text that must be there exactly once
create function private.swap_once(p_text text, p_old text, p_new text)
returns text
language plpgsql
as $$
declare
  v_at integer := position(p_old in p_text);
begin
  if v_at = 0 then
    raise exception 'Expected text not found: %', left(p_old, 70);
  end if;
  if position(p_old in substr(p_text, v_at + length(p_old))) > 0 then
    raise exception 'Expected text found more than once: %', left(p_old, 70);
  end if;
  return replace(p_text, p_old, p_new);
end
$$;

-- 2. The design number becomes text. The nine tabs of the sheet copy that show it are taken
--    down and put back exactly as they were; the Samples tab gets two more columns at the end.
do $do$
declare
  v record;
  v_defs jsonb := '[]'::jsonb;
  v_name text;
  v_def text;
  v_new text;
begin
  for v in
    select c.oid, c.relname
    from pg_class c
    where c.relnamespace = 'sheet'::regnamespace
      and c.relkind = 'v'
      and exists (
        select 1
        from pg_depend dep
        join pg_rewrite r on r.oid = dep.objid
        where r.ev_class = c.oid
          and dep.refobjid = 'public.samples'::regclass
          and dep.refobjsubid = (select attnum from pg_attribute where attrelid = 'public.samples'::regclass and attname = 'design_no')
      )
    order by c.relname
  loop
    v_defs := v_defs || jsonb_build_object('name', v.relname, 'def', pg_get_viewdef(v.oid, true));
  end loop;
  if jsonb_array_length(v_defs) <> 9 then
    raise exception 'Expected 9 tabs of the sheet copy that show the design number, found %', jsonb_array_length(v_defs);
  end if;

  for v in select e.value from jsonb_array_elements(v_defs) e loop
    execute format('drop view sheet.%I', v.value ->> 'name');
  end loop;
  drop function public.sample_reference_choices();

  alter table public.samples alter column design_no type text using design_no::text;

  for v in select e.value from jsonb_array_elements(v_defs) e loop
    v_name := v.value ->> 'name';
    v_def := v.value ->> 'def';
    if v_name = '01 Samples' then
      v_new := regexp_replace(
        v_def,
        '(AS "PHOTOSHOOT PICTURE")(\s+FROM )',
        E'\\1,\n    ( SELECT x.name FROM public.sample_series x WHERE x.id = s.series_id) AS "BRAND",\n    CASE WHEN s.is_old THEN ''Yes''::text ELSE ''No''::text END AS "OLD DESIGN"\\2'
      );
      if v_new = v_def then
        raise exception 'The Samples tab of the sheet copy could not be given its BRAND column';
      end if;
      v_def := v_new;
    end if;
    execute format('create view sheet.%I as %s', v_name, v_def);
  end loop;
end
$do$;

create function public.sample_reference_choices()
returns table (id uuid, sample_no text, design_no text, image_path text)
language sql
stable
security definer
set search_path to ''
as $$
  select s.id,
         s.sample_no,
         s.design_no,
         coalesce(
           (select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'photoshoot'),
           (select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'second'),
           (select i.file_path from public.sample_stage_images i where i.sample_id = s.id and i.stage = 'first'),
           s.concept_image_path
         )
  from public.samples s
  where (select private.current_app_user_id()) is not null
  order by s.sl_no desc
$$;
revoke all on function public.sample_reference_choices() from public, anon;
grant execute on function public.sample_reference_choices() to authenticated;

-- 3. Saving a sample: an old design may be changed without filling what it never had, and a new
--    sample number skips one that is already taken. Giving a design number skips a taken one too.
do $do$
declare
  f text;
begin
  f := pg_get_functiondef('public.save_sample(uuid,uuid,date,uuid,text,uuid[],jsonb,uuid[],text,uuid,uuid,uuid[],text[])'::regprocedure);
  f := private.swap_once(f, 'if p_creation_date is null then', 'if p_creation_date is null and not private.is_old_sample(p_id) then');
  f := private.swap_once(f, 'if p_designer_id is null then', 'if p_designer_id is null and not private.is_old_sample(p_id) then');
  f := private.swap_once(f, 'if v_concept is null then', 'if v_concept is null and not private.is_old_sample(p_id) then');
  f := private.swap_once(f, 'if p_denim_type is null or p_denim_type not in (''denim'', ''non_denim'') then',
                            'if (p_denim_type is null and not private.is_old_sample(p_id)) or p_denim_type not in (''denim'', ''non_denim'') then');
  f := private.swap_once(f, 'if p_product_type_id is null then', 'if p_product_type_id is null and not private.is_old_sample(p_id) then');
  f := private.swap_once(f, 'if p_collection_id is null then', 'if p_collection_id is null and not private.is_old_sample(p_id) then');
  f := private.swap_once(f, 'if cardinality(v_components) = 0 then', 'if cardinality(v_components) = 0 and not private.is_old_sample(p_id) then');
  f := private.swap_once(f, E'if v_active is null then\n    raise exception ''The chosen product type does not exist''',
                            E'if v_active is null and p_product_type_id is not null then\n    raise exception ''The chosen product type does not exist''');
  f := private.swap_once(f, E'if v_active is null then\n    raise exception ''The chosen collection does not exist''',
                            E'if v_active is null and p_collection_id is not null then\n    raise exception ''The chosen collection does not exist''');
  f := private.swap_once(f, E'    update public.sample_series\n', E'    loop\n    update public.sample_series\n');
  f := private.swap_once(f, E'    v_no := v_prefix || ''-'' || v_number;\n',
                            E'    v_no := v_prefix || ''-'' || v_number;\n    exit when not exists (select 1 from public.samples where sample_no = v_no);\n    end loop;\n');
  execute f;

  f := pg_get_functiondef('public.assign_design_number(uuid)'::regprocedure);
  f := private.swap_once(f, E'  update public.design_series\n', E'  loop\n  update public.design_series\n');
  f := private.swap_once(f, E'    raise exception ''Set the starting design number in Masters, under Numbering, first'';\n  end if;\n',
                            E'    raise exception ''Set the starting design number in Masters, under Numbering, first'';\n  end if;\n  exit when not exists (select 1 from public.samples where design_no = v_number::text);\n  end loop;\n');
  f := private.swap_once(f, 'set design_no = v_number,', 'set design_no = v_number::text,');
  execute f;
end
$do$;
drop function private.swap_once(text, text, text);

-- 4. One row of the import file
create function public.import_old_sample(p jsonb)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_no text := btrim(coalesce(p ->> 'sample_no', ''));
  v_design text := nullif(btrim(coalesce(p ->> 'design_no', '')), '');
  v_brand text := btrim(coalesce(p ->> 'brand', ''));
  v_date date := nullif(p ->> 'creation_date', '')::date;
  v_designer_name text := nullif(btrim(regexp_replace(coalesce(p ->> 'designer', ''), '\s+', ' ', 'g')), '');
  v_denim text := nullif(p ->> 'denim_type', '');
  v_type_name text := nullif(btrim(regexp_replace(coalesce(p ->> 'product_type', ''), '\s+', ' ', 'g')), '');
  v_coll_name text := nullif(btrim(regexp_replace(coalesce(p ->> 'collection', ''), '\s+', ' ', 'g')), '');
  v_approval text := nullif(lower(btrim(coalesce(p ->> 'approval', ''))), '');
  v_piece1 boolean := coalesce((p ->> 'piece1_done')::boolean, false);
  v_piece2 boolean := coalesce((p ->> 'piece2_done')::boolean, false);
  v_concept text := nullif(btrim(coalesce(p ->> 'concept_path', '')), '');
  v_first text := nullif(btrim(coalesce(p ->> 'first_path', '')), '');
  v_second text := nullif(btrim(coalesce(p ->> 'second_path', '')), '');
  v_shoot text := nullif(btrim(coalesce(p ->> 'photoshoot_path', '')), '');
  v_old boolean;
  v_series uuid;
  v_designer uuid;
  v_type uuid;
  v_coll uuid;
  v_components uuid[] := '{}';
  v_component uuid;
  v_name text;
  v_id uuid;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  if not private.is_admin() then
    raise exception 'Only a person with authority All can import old designs';
  end if;
  if v_no = '' then
    raise exception 'SAMPLE NO is empty';
  end if;
  if char_length(v_no) > 40 or char_length(coalesce(v_design, '')) > 40 then
    raise exception 'A sample number or design number can be at most 40 characters long';
  end if;
  if exists (select 1 from public.samples where lower(sample_no) = lower(v_no)) then
    raise exception 'Sample number % is already in the system', v_no;
  end if;
  if v_design is not null and exists (select 1 from public.samples where lower(design_no) = lower(v_design)) then
    raise exception 'Design number % is already in the system', v_design;
  end if;
  select id into v_series from public.sample_series where lower(btrim(name)) = lower(v_brand);
  if v_series is null then
    raise exception 'BRAND "%" is not a series in Masters, under Numbering', v_brand;
  end if;

  -- a row with a design number is an old design; one without is a sample still running
  v_old := v_design is not null;
  if v_old then
    v_approval := 'full';
  end if;
  if v_approval is not null and v_approval not in ('full', 'partial') then
    raise exception 'APPROVAL must be Full, Partial or blank';
  end if;
  if v_denim is not null and v_denim not in ('denim', 'non_denim') then
    raise exception 'DENIM / NON DENIM must be Denim or Non denim';
  end if;
  if v_date > v_today then
    raise exception 'DATE OF CREATION cannot be in the future';
  end if;

  -- components, product type and collection: a name that is not in its master is added first
  for v_name in
    select distinct on (lower(n)) n
    from (
      select btrim(regexp_replace(x, '\s+', ' ', 'g')) as n
      from jsonb_array_elements_text(coalesce(p -> 'components', '[]'::jsonb)) as x
    ) as tidy
    where n <> ''
    order by lower(n), n
  loop
    insert into public.components (name) values (v_name)
    on conflict (lower(btrim(name))) do nothing;
    select id into v_component from public.components where lower(btrim(name)) = lower(v_name);
    v_components := v_components || v_component;
  end loop;
  if v_type_name is not null then
    insert into public.product_types (name) values (v_type_name)
    on conflict (lower(btrim(name))) do nothing;
    select id into v_type from public.product_types where lower(btrim(name)) = lower(v_type_name);
  end if;
  if v_coll_name is not null then
    insert into public.collections (name) values (v_coll_name)
    on conflict (lower(btrim(name))) do nothing;
    select id into v_coll from public.collections where lower(btrim(name)) = lower(v_coll_name);
  end if;

  -- designer: the person of that name; a name that is not in the user master is added as an
  -- inactive person with no sign-in
  if v_designer_name is not null then
    select u.id into v_designer
    from public.app_users u
    where lower(btrim(regexp_replace(u.name, '\s+', ' ', 'g'))) = lower(v_designer_name)
    order by private.is_sample_designer(u.id) desc, u.is_active desc, u.sl_no
    limit 1;
    if v_designer is null then
      insert into public.app_users (name, authority, is_active, can_sign_in)
      values (v_designer_name, 'self', false, false)
      returning id into v_designer;
    end if;
  end if;

  -- a sample still running goes on with its work here, so it needs what any sample needs
  if not v_old then
    if v_date is null then
      raise exception 'DATE OF CREATION is required for a sample that is still running (no design number)';
    end if;
    if v_designer is null or not private.is_sample_designer(v_designer) then
      raise exception 'For a sample that is still running, DESIGNER must be an active person in department Sample with the role Designer';
    end if;
    if cardinality(v_components) = 0 then
      raise exception 'COMPONENTS is required for a sample that is still running';
    end if;
    if v_denim is null or v_type is null or v_coll is null then
      raise exception 'DENIM / NON DENIM, PRODUCT TYPE and COLLECTION are required for a sample that is still running';
    end if;
    if v_concept is null then
      raise exception 'CONCEPT PICTURE LINK is required for a sample that is still running';
    end if;
    if v_piece2 and not v_piece1 then
      raise exception 'The 2nd piece cannot be done before the 1st';
    end if;
  end if;

  insert into public.samples
    (sample_no, series_id, series_number, creation_date, designer_id, concept_image_path,
     denim_type, product_type_id, collection_id, created_by,
     design_no, design_no_at, design_no_by, is_old, imported_at)
  values
    (v_no, v_series, null, v_date, v_designer, v_concept,
     v_denim, v_type, v_coll, v_me,
     v_design, case when v_design is not null then now() end, case when v_design is not null then v_me end, v_old, now())
  returning id into v_id;

  insert into public.sample_components (sample_id, component_id)
  select v_id, c from unnest(v_components) as c;

  insert into public.sample_stage_images (sample_id, stage, file_path, created_by)
  select v_id, x.stage, x.path, v_me
  from (values ('first', v_first), ('second', v_second), ('photoshoot', v_shoot)) as x (stage, path)
  where x.path is not null;

  -- an old design has both pieces completed; a running one as the file says
  insert into public.sample_piece_completions (sample_id, piece, completed_by)
  select v_id, x.piece, v_me
  from (values (1, v_old or v_piece1), (2, v_old or v_piece2)) as x (piece, done)
  where x.done;

  if v_approval is not null then
    insert into public.sample_approvals (sample_id, stage, round, decision, remarks, decided_by)
    values (v_id, case v_approval when 'full' then 'final' else 'initial' end, 1, 'yes', 'Imported', v_me);
    insert into public.sample_approval_history (sample_id, stage, round, decision, remarks, action, changed_by)
    values (v_id, case v_approval when 'full' then 'final' else 'initial' end, 1, 'yes', 'Imported', 'given', v_me);
  end if;

  return v_no;
end
$function$;
revoke all on function public.import_old_sample(jsonb) from public, anon;
grant execute on function public.import_old_sample(jsonb) to authenticated;
