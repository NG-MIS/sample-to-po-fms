-- 29 Dec 2026. A final approval can be changed back to initial by the people who approve
-- (department Management, authority All), at any time. The final approval is taken off; the
-- sample shows as initial approval Yes with the final approval still to give. Whatever the
-- sample already has (design number, wishlist items, CADs, material lists, POs) stays, and
-- work on it carries on. Not for old designs or pre-approved samples.

-- The approval history also keeps a final approval that was taken back.
alter table public.sample_approval_history drop constraint sample_approval_history_action_check;
alter table public.sample_approval_history
  add constraint sample_approval_history_action_check check (action = any (array['given'::text, 'changed'::text, 'taken_back'::text]));

create or replace function public.take_back_final_approval(p_sample_id uuid, p_remarks text default null)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  v_remarks text := nullif(btrim(p_remarks), '');
  v_sample public.samples;
  v_final public.sample_approvals;
  v_initial public.sample_approvals;
  v_round integer;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  if not private.is_management() then
    raise exception 'Only people in department Management can change a final approval back to initial';
  end if;
  if length(coalesce(v_remarks, '')) > 1000 then
    raise exception 'Remarks can be at most 1000 letters';
  end if;
  select * into v_sample from public.samples where id = p_sample_id for update;
  if not found then
    raise exception 'Sample not found';
  end if;
  if v_sample.is_old then
    raise exception 'An old design came in already approved, so its final approval cannot be changed back to initial';
  end if;
  if v_sample.is_pre_approved then
    raise exception 'A pre-approved sample did not go through approval here, so its final approval cannot be changed back to initial';
  end if;

  select * into v_final
  from public.sample_approvals
  where sample_id = p_sample_id and stage = 'final'
  order by round desc
  limit 1
  for update;
  if v_final.id is null then
    raise exception 'This sample has no final approval to change back';
  end if;

  select * into v_initial
  from public.sample_approvals
  where sample_id = p_sample_id and stage = 'initial'
  order by round desc
  limit 1;

  delete from public.sample_approvals where sample_id = p_sample_id and stage = 'final';
  insert into public.sample_approval_history (sample_id, stage, round, decision, remarks, action, changed_by)
  values (p_sample_id, 'final', v_final.round, v_final.decision, v_remarks, 'taken_back', v_me);

  -- A sample final approved directly (or after a Maybe) gets its initial approval Yes now,
  -- in the name of the person changing it back.
  if v_initial.id is null or v_initial.decision <> 'yes' then
    v_round := coalesce(v_initial.round, 0) + 1;
    insert into public.sample_approvals (sample_id, stage, round, decision, remarks, decided_by)
    values (p_sample_id, 'initial', v_round, 'yes', 'Final approval changed back to initial', v_me);
    insert into public.sample_approval_history (sample_id, stage, round, decision, remarks, action, changed_by)
    values (p_sample_id, 'initial', v_round, 'yes', 'Final approval changed back to initial', 'given', v_me);
  end if;

  -- Work carries on: a sample that is already a design, in the wishlist or drawn stays with
  -- the CAD team, as a sample sent to CAD before its final approval does.
  if v_sample.sent_to_cad_at is null and (
    v_sample.design_no is not null
    or exists (select 1 from public.wishlist_entries where sample_id = p_sample_id)
    or exists (select 1 from public.cads where sample_id = p_sample_id)
  ) then
    update public.samples set sent_to_cad_at = now(), sent_to_cad_by = v_me where id = p_sample_id;
  end if;
end
$function$;
revoke all on function public.take_back_final_approval(uuid, text) from public, anon;
grant execute on function public.take_back_final_approval(uuid, text) to authenticated, service_role;

-- Work carries on for the wishlist too: a sample that is already in the wishlist can get
-- further entries (repeats) while its final approval is taken back. A first entry still
-- needs the final approval Yes.
do $do$
declare
  v_def text := pg_get_functiondef('public.add_wishlist_entries(uuid, jsonb)'::regprocedure);
  v_old text := E'  if not exists (\n    select 1 from public.sample_approvals\n    where sample_id = p_sample_id and stage = ''final'' and decision = ''yes''\n  ) then\n    raise exception ''A sample can be added to the wishlist only after its final approval is Yes'';';
  v_new text := E'  if not exists (\n    select 1 from public.sample_approvals\n    where sample_id = p_sample_id and stage = ''final'' and decision = ''yes''\n  ) and not exists (select 1 from public.wishlist_entries where sample_id = p_sample_id) then\n    raise exception ''A sample can be added to the wishlist only after its final approval is Yes'';';
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'add_wishlist_entries is not shaped as expected; nothing was changed';
  end if;
  execute replace(v_def, v_old, v_new);
end
$do$;

notify pgrst, 'reload schema';
