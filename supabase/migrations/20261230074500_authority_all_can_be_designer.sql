-- 30 Dec 2026. A person with authority All can be chosen as the designer of a sample, besides
-- the active people of department Sample with the role Designer.
create or replace function private.is_sample_designer(p_user_id uuid)
returns boolean
language sql
stable security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from public.app_users p
    join public.departments d on d.id = p.department_id
    join public.user_roles ur on ur.user_id = p.id
    join public.roles r on r.id = ur.role_id
    where p.id = p_user_id
      and p.is_active
      and lower(btrim(d.name)) = 'sample'
      and lower(btrim(r.name)) = 'designer'
  ) or exists (
    select 1 from public.app_users p where p.id = p_user_id and p.is_active and p.authority = 'all'
  )
$function$;

-- The words of the refusal in save_sample say the new rule (they occur twice).
do $$
declare
  v_def text := pg_get_functiondef((select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'save_sample'));
  v_old text := 'The designer must be an active person in department Sample with the role Designer';
  v_new text := 'The designer must be an active person in department Sample with the role Designer, or a person with authority All';
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 2 then
    raise exception 'save_sample is not as expected: the refusal words do not occur exactly twice';
  end if;
  execute replace(v_def, v_old, v_new);
end
$$;

notify pgrst, 'reload schema';

-- Data correction of the same day, at Nihal's word (not repeated by this file): the designer of
-- the four pre-approved samples LB-2497, LB-2498, LB-2499 and LB-2500 was changed from
-- DEEPA MAZUMDER to NIHAL GUPTA (the person with authority All).
