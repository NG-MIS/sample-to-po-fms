-- The concept picture of a sample can be replaced from the opened sample, by authority All only.
-- (Before: only through the Edit form of the sample.)
create function public.set_sample_concept_image(p_sample_id uuid, p_file_path text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_path text := nullif(btrim(p_file_path), '');
begin
  if private.current_app_user_id() is null then
    raise exception 'You are not signed in';
  end if;
  if not private.is_admin() then
    raise exception 'Only people with authority All can change the concept picture';
  end if;
  if v_path is null then
    raise exception 'A picture is required';
  end if;
  update public.samples set concept_image_path = v_path where id = p_sample_id;
  if not found then
    raise exception 'Sample not found';
  end if;
end $$;
revoke all on function public.set_sample_concept_image(uuid, text) from public, anon;
grant execute on function public.set_sample_concept_image(uuid, text) to authenticated;
