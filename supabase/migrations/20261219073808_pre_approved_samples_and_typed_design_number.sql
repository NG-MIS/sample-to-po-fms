-- Pre-approved samples, and a design number that can be typed.
--
-- 1. A person with authority All can create a sample as "pre-approved": it is saved as final
--    approved with both pieces completed and its design number given in the same step, so it
--    skips the making and approving steps. Everything after approval works as for any sample.
-- 2. A design number is no longer only "the next one": the next free number is suggested and
--    the person may type another. A typed number must not be in use.

alter table public.samples add column is_pre_approved boolean not null default false;
comment on column public.samples.is_pre_approved is
  'Created as already approved by a person with authority All: no process, piece or approval steps were done in the app.';

-- The next free design number, without taking it. Null until the starting number is set.
create or replace function public.next_design_number()
returns text
language plpgsql
stable
security definer
set search_path to ''
as $function$
declare
  v_number bigint;
begin
  if private.current_app_user_id() is null then
    raise exception 'You are not signed in';
  end if;
  select coalesce(last_number, start_number - 1) + 1 into v_number
  from public.design_series
  where start_number is not null;
  if v_number is null then
    return null;
  end if;
  while exists (select 1 from public.samples where design_no = v_number::text) loop
    v_number := v_number + 1;
  end loop;
  return v_number::text;
end
$function$;
revoke all on function public.next_design_number() from public, anon;
grant execute on function public.next_design_number() to authenticated, service_role;

-- Writes the design number on a sample. Blank, or the same as the suggestion: the next free
-- number is taken from the running series. Anything else: that number as typed, if it is free.
-- Who may do this is checked by the callers.
create or replace function private.give_design_number(p_sample_id uuid, p_design_no text)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  v_typed text := nullif(btrim(regexp_replace(coalesce(p_design_no, ''), '\s+', ' ', 'g')), '');
  v_number bigint;
  v_taken text;
  v_result text;
begin
  if v_typed is not null and v_typed = public.next_design_number() then
    v_typed := null;
  end if;

  if v_typed is null then
    loop
      update public.design_series
      set last_number = coalesce(last_number, start_number - 1) + 1
      where start_number is not null
      returning last_number into v_number;
      if v_number is null then
        raise exception 'Set the starting design number in Masters, under Numbering, first';
      end if;
      exit when not exists (select 1 from public.samples where design_no = v_number::text);
    end loop;
    v_result := v_number::text;
  else
    if char_length(v_typed) > 40 then
      raise exception 'A design number can be at most 40 characters long';
    end if;
    if v_typed !~ '^[A-Za-z0-9][A-Za-z0-9 ./_-]*$' then
      raise exception 'A design number can have letters, numbers, spaces, dashes, dots and slashes only';
    end if;
    select sample_no into v_taken from public.samples where lower(design_no) = lower(v_typed) limit 1;
    if v_taken is not null then
      raise exception 'Design number % is already used by sample %', v_typed, v_taken;
    end if;
    v_result := v_typed;
  end if;

  update public.samples
  set design_no = v_result, design_no_at = now(), design_no_by = v_me
  where id = p_sample_id;
  return v_result;
end
$function$;
revoke all on function private.give_design_number(uuid, text) from public, anon, authenticated;

-- Give a design number: now with an optional typed number, and it answers with the number as text.
drop function public.assign_design_number(uuid);
create function public.assign_design_number(p_sample_id uuid, p_design_no text default null)
returns text
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  v_sample public.samples;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  select * into v_sample from public.samples where id = p_sample_id for update;
  if not found then
    raise exception 'Sample not found';
  end if;
  if not private.can_work_on_sample(p_sample_id) then
    raise exception 'Only the designer of this sample, or a person with department authority over Sample, can give it a design number';
  end if;
  if v_sample.design_no is not null then
    raise exception 'This sample already has design number %', v_sample.design_no;
  end if;
  if not exists (
    select 1 from public.sample_approvals
    where sample_id = p_sample_id and stage = 'final' and decision = 'yes'
  ) then
    raise exception 'A design number can be given only after the final approval is Yes';
  end if;
  return private.give_design_number(p_sample_id, p_design_no);
end
$function$;
revoke all on function public.assign_design_number(uuid, text) from public, anon;
grant execute on function public.assign_design_number(uuid, text) to authenticated, service_role;

-- Create a pre-approved sample: the usual new sample, then final approval, both pieces and the
-- design number in the same step. Authority All only.
create or replace function public.save_pre_approved_sample(
  p_series_id uuid, p_creation_date date, p_designer_id uuid, p_concept_image_path text,
  p_reference_ids uuid[], p_remarks jsonb, p_component_ids uuid[], p_denim_type text,
  p_product_type_id uuid, p_collection_id uuid, p_tag_ids uuid[], p_new_tags text[],
  p_fabrics jsonb, p_accessories jsonb, p_reference_sample_ids uuid[] default null,
  p_design_no text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  v_no text;
  v_id uuid;
  v_design text;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  if not private.is_admin() then
    raise exception 'Only a person with authority All can create a pre-approved sample';
  end if;

  v_no := public.save_sample_with_materials(
    null, p_series_id, p_creation_date, p_designer_id, p_concept_image_path, p_reference_ids, p_remarks,
    p_component_ids, p_denim_type, p_product_type_id, p_collection_id, p_tag_ids, p_new_tags,
    p_fabrics, p_accessories, p_reference_sample_ids
  );
  select id into v_id from public.samples where sample_no = v_no;

  update public.samples set is_pre_approved = true where id = v_id;

  insert into public.sample_piece_completions (sample_id, piece, completed_by)
  values (v_id, 1, v_me), (v_id, 2, v_me);

  insert into public.sample_approvals (sample_id, stage, round, decision, remarks, decided_by)
  values (v_id, 'final', 1, 'yes', 'Pre-approved at creation', v_me);
  insert into public.sample_approval_history (sample_id, stage, round, decision, remarks, action, changed_by)
  values (v_id, 'final', 1, 'yes', 'Pre-approved at creation', 'given', v_me);

  v_design := private.give_design_number(v_id, p_design_no);
  return jsonb_build_object('sample_no', v_no, 'design_no', v_design);
end
$function$;
revoke all on function public.save_pre_approved_sample(uuid, date, uuid, text, uuid[], jsonb, uuid[], text, uuid, uuid, uuid[], text[], jsonb, jsonb, uuid[], text) from public, anon;
grant execute on function public.save_pre_approved_sample(uuid, date, uuid, text, uuid[], jsonb, uuid[], text, uuid, uuid, uuid[], text[], jsonb, jsonb, uuid[], text) to authenticated, service_role;

-- Google Sheet copy: the Samples tab gets a PRE-APPROVED column at the end.
do $do$
declare
  v_def text := pg_get_viewdef('sheet."01 Samples"'::regclass, true);
  v_old text := E'END AS "OLD DESIGN"\n   FROM samples s';
  v_new text := E'END AS "OLD DESIGN",\n        CASE\n            WHEN s.is_pre_approved THEN ''Yes''::text\n            ELSE ''No''::text\n        END AS "PRE-APPROVED"\n   FROM samples s';
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'The Samples tab is not shaped as expected; nothing was changed';
  end if;
  execute 'create or replace view sheet."01 Samples" as ' || replace(v_def, v_old, v_new);
end
$do$;

notify pgrst, 'reload schema';
