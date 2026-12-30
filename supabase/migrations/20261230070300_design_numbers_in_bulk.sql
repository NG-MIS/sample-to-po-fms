-- 30 Dec 2026. Design numbers for many samples at once, by a person with authority All.
-- For every sample that has no design number and is not rejected (not closed by an initial
-- approval No, final approval not No), whatever its stage: also before the final approval.
-- p_items: [{ "sample_id": uuid, "design_no": text }]. Every number is given as sent, with the
-- same rules as one typed by hand. All are saved together, or none.
create or replace function public.assign_design_numbers_in_bulk(p_items jsonb)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  e jsonb;
  v_id uuid;
  v_no text;
  v_sample public.samples;
  v_count integer := 0;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  if not private.is_admin() then
    raise exception 'Only a person with authority All can assign design numbers in bulk';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tick at least one sample';
  end if;
  if jsonb_array_length(p_items) > 1000 then
    raise exception 'At most 1000 design numbers can be assigned at one time';
  end if;

  for e in select * from jsonb_array_elements(p_items) loop
    v_id := nullif(e ->> 'sample_id', '')::uuid;
    v_no := nullif(btrim(coalesce(e ->> 'design_no', '')), '');
    select * into v_sample from public.samples where id = v_id for update;
    if not found then
      raise exception 'A sample was not found. Reload the screen and try again';
    end if;
    if v_no is null then
      raise exception 'Sample % has no design number typed', v_sample.sample_no;
    end if;
    if v_sample.design_no is not null then
      raise exception 'Sample % already has design number %', v_sample.sample_no, v_sample.design_no;
    end if;
    if private.is_sample_closed(v_id) then
      raise exception 'Sample % is closed because its initial approval is No, so it cannot get a design number', v_sample.sample_no;
    end if;
    if exists (select 1 from public.sample_approvals where sample_id = v_id and stage = 'final' and decision = 'no') then
      raise exception 'Sample % has final approval No, so it cannot get a design number', v_sample.sample_no;
    end if;
    perform private.give_design_number(v_id, v_no);
    v_count := v_count + 1;
  end loop;
  return v_count;
end
$function$;
revoke all on function public.assign_design_numbers_in_bulk(jsonb) from public, anon;
grant execute on function public.assign_design_numbers_in_bulk(jsonb) to authenticated, service_role;

notify pgrst, 'reload schema';
