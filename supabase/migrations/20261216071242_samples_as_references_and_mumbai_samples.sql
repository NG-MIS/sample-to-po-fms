-- 16 Dec 2026: a sample can take earlier samples as references, beside the Mumbai samples
-- (the list in Masters that was called References).
-- Nihal: "the reference can be taken from previous samples too, so can search design number,
-- sample number and mumbai sample all there".

-- 1. Which earlier samples a sample refers to
create table public.sample_sample_references (
  sample_id uuid not null references public.samples (id) on delete cascade,
  reference_sample_id uuid not null references public.samples (id),
  primary key (sample_id, reference_sample_id),
  constraint sample_sample_references_not_itself check (sample_id <> reference_sample_id)
);
create index sample_sample_references_reference_sample_id_idx
  on public.sample_sample_references (reference_sample_id);
comment on table public.sample_sample_references is
  'The earlier samples a sample takes as references. Written only through save_sample_with_materials.';

alter table public.sample_sample_references enable row level security;
revoke all on table public.sample_sample_references from anon, authenticated;
grant select on table public.sample_sample_references to authenticated;
create policy "People see sample references of samples they can see"
  on public.sample_sample_references for select to authenticated
  using (exists (select 1 from public.samples s where s.id = sample_sample_references.sample_id));

-- 2. Every sample can be picked as a reference, also one the person cannot open.
--    Only its number, design number and current picture are given out.
create function public.sample_reference_choices()
returns table (id uuid, sample_no text, design_no bigint, image_path text)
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

-- 3. The picture of a sample can be viewed by every signed-in person, since any sample can be a reference
create function private.is_sample_picture(p_name text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (select 1 from public.samples s where s.concept_image_path = p_name)
      or exists (select 1 from public.sample_stage_images i where i.file_path = p_name)
$$;
revoke all on function private.is_sample_picture(text) from public, anon;
grant execute on function private.is_sample_picture(text) to authenticated;

create policy "Signed-in people can view the pictures of samples"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'samples'
    and (select private.current_app_user_id()) is not null
    and (select private.is_sample_picture(name))
  );

-- 4. Saving a sample also saves the earlier samples it refers to.
--    p_reference_sample_ids left out (null) keeps them as they are, so a screen that does not
--    know about them yet changes nothing.
drop function public.save_sample_with_materials(uuid, uuid, date, uuid, text, uuid[], jsonb, uuid[], text, uuid, uuid, uuid[], text[], jsonb, jsonb);

create function public.save_sample_with_materials(
  p_id uuid,
  p_series_id uuid,
  p_creation_date date,
  p_designer_id uuid,
  p_concept_image_path text,
  p_reference_ids uuid[],
  p_remarks jsonb,
  p_component_ids uuid[],
  p_denim_type text,
  p_product_type_id uuid,
  p_collection_id uuid,
  p_tag_ids uuid[],
  p_new_tags text[],
  p_fabrics jsonb,
  p_accessories jsonb,
  p_reference_sample_ids uuid[] default null
)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_no text;
  v_id uuid;
  v_samples uuid[];
begin
  v_no := public.save_sample(
    p_id, p_series_id, p_creation_date, p_designer_id, p_concept_image_path, p_reference_ids, p_remarks,
    p_component_ids, p_denim_type, p_product_type_id, p_collection_id, p_tag_ids, p_new_tags
  );
  select id into v_id from public.samples where sample_no = v_no;

  if p_reference_sample_ids is not null then
    select coalesce(array_agg(distinct r), '{}') into v_samples
    from unnest(p_reference_sample_ids) as r
    where r is not null;
    if v_id = any (v_samples) then
      raise exception 'A sample cannot be its own reference';
    end if;
    if (select count(*) from public.samples where id = any (v_samples)) <> cardinality(v_samples) then
      raise exception 'A sample chosen as a reference does not exist';
    end if;
    delete from public.sample_sample_references
    where sample_id = v_id and reference_sample_id <> all (v_samples);
    insert into public.sample_sample_references (sample_id, reference_sample_id)
    select v_id, r from unnest(v_samples) as r
    on conflict do nothing;
  end if;

  if (p_fabrics is not null or p_accessories is not null) and private.is_sample_closed(v_id) then
    raise exception 'This sample is closed because its initial approval is No. Its fabric and accessory lists cannot be changed';
  end if;
  if p_fabrics is not null then
    perform private.write_sample_fabrics(v_id, p_fabrics);
  end if;
  if p_accessories is not null then
    perform private.write_sample_accessories(v_id, p_accessories);
  end if;

  -- A component taken off the sample is also taken off its fabric lines.
  delete from public.sample_fabric_components fc
  using public.sample_fabrics f
  where f.id = fc.sample_fabric_id
    and f.sample_id = v_id
    and not exists (
      select 1 from public.sample_components sc
      where sc.sample_id = v_id and sc.component_id = fc.component_id
    );

  return v_no;
end
$function$;
revoke all on function public.save_sample_with_materials(uuid, uuid, date, uuid, text, uuid[], jsonb, uuid[], text, uuid, uuid, uuid[], text[], jsonb, jsonb, uuid[]) from public, anon;
grant execute on function public.save_sample_with_materials(uuid, uuid, date, uuid, text, uuid[], jsonb, uuid[], text, uuid, uuid, uuid[], text[], jsonb, jsonb, uuid[]) to authenticated;

-- 5. Google Sheet copy
--    Samples tab: REFERENCES names the Mumbai samples and the sample numbers together.
--    Masters tab: the master called References is now Mumbai samples.
create function private.sample_reference_text(p_sample_id uuid)
returns text
language sql
stable
set search_path to ''
as $$
  select string_agg(x.name, ', ' order by x.name)
  from (
    select o.name
    from public.sample_references sr
    join public.sample_reference_options o on o.id = sr.reference_id
    where sr.sample_id = p_sample_id
    union all
    select s.sample_no
    from public.sample_sample_references ss
    join public.samples s on s.id = ss.reference_sample_id
    where ss.sample_id = p_sample_id
  ) x
$$;

do $do$
declare
  v_old text;
  v_new text;
begin
  v_old := pg_get_viewdef('sheet."01 Samples"'::regclass, true);
  v_new := regexp_replace(
    v_old,
    $re$\(\s*SELECT string_agg\(r\.name, ', '::text ORDER BY r\.name\) AS string_agg\s+FROM (public\.)?sample_references sr\s+JOIN (public\.)?sample_reference_options r ON r\.id = sr\.reference_id\s+WHERE sr\.sample_id = s\.id\)$re$,
    'private.sample_reference_text(s.id)'
  );
  if v_new = v_old or position('sample_reference_options' in v_new) > 0 then
    raise exception 'The Samples tab of the sheet copy could not be changed: its REFERENCES column was not found as expected';
  end if;
  execute 'create or replace view sheet."01 Samples" as ' || v_new;

  v_old := pg_get_viewdef('sheet."11 Masters"'::regclass, true);
  v_new := replace(v_old, $t$'References'::text$t$, $t$'Mumbai samples'::text$t$);
  if v_new = v_old then
    raise exception 'The Masters tab of the sheet copy could not be changed: References was not found as expected';
  end if;
  execute 'create or replace view sheet."11 Masters" as ' || v_new;
end
$do$;
