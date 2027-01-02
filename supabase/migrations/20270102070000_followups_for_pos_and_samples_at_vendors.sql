-- Follow-ups, 2 Jan 2027.
-- 1. PO follow-ups: a date to follow up again; anyone who can see the PO may add one
--    (before: only the store people and the people who raise POs); authority All can remove a wrong one.
-- 2. Follow-ups for a sample piece that is out at a process vendor (new), built the same way.
-- 3. Google Sheet copy: the PO follow-ups tab gets the new date, and a new tab "Sample follow-ups".
-- Nothing is removed from the data.

-- ---------- 1. PO follow-ups ----------
alter table public.po_followups add column next_date date;

drop function public.add_po_followup(uuid, date, text, date);
create function public.add_po_followup(p_po_id uuid, p_date date, p_remark text, p_promised_date date, p_next_date date default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.current_app_user_id();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_po public.purchase_orders;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  select * into v_po from public.purchase_orders where id = p_po_id;
  if not found then
    raise exception 'PO not found';
  end if;
  -- everyone who can see the PO: an open order, or a PO of a sample the person can see
  if v_po.sample_id is not null and not exists (
    select 1 from public.samples s where s.id = v_po.sample_id and private.can_see_sample(s.created_by, s.designer_id)
  ) then
    raise exception 'You cannot see this PO';
  end if;
  if v_po.status <> 'raised' then
    raise exception 'This PO is cancelled';
  end if;
  if p_date is null then
    raise exception 'Enter the follow-up date';
  end if;
  if p_date > v_today then
    raise exception 'Follow-up date cannot be in the future';
  end if;
  if btrim(coalesce(p_remark, '')) = '' then
    raise exception 'Write what the vendor said';
  end if;
  if p_next_date is not null and p_next_date <= p_date then
    raise exception 'The date to follow up again must be after the follow-up date';
  end if;
  insert into public.po_followups (po_id, followup_date, remark, promised_date, next_date, created_by)
  values (p_po_id, p_date, btrim(p_remark), p_promised_date, p_next_date, v_me);
end $$;
revoke all on function public.add_po_followup(uuid, date, text, date, date) from public, anon;
grant execute on function public.add_po_followup(uuid, date, text, date, date) to authenticated;

create function public.delete_po_followup(p_followup_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only authority All can remove a follow-up';
  end if;
  delete from public.po_followups where id = p_followup_id;
  if not found then
    raise exception 'Follow-up not found';
  end if;
end $$;
revoke all on function public.delete_po_followup(uuid) from public, anon;
grant execute on function public.delete_po_followup(uuid) to authenticated;

-- ---------- 2. Follow-ups for a piece that is out at a process vendor ----------
create table public.sample_process_followups (
  id uuid primary key default gen_random_uuid(),
  sl_no bigint not null unique,
  entry_id uuid not null references public.sample_process_entries(id) on delete cascade,
  followup_date date not null,
  remark text not null check (btrim(remark) <> ''),
  promised_date date,
  next_date date,
  created_at timestamptz not null default now(),
  created_by uuid references public.app_users(id)
);
create index sample_process_followups_entry on public.sample_process_followups (entry_id);
alter table public.sample_process_followups enable row level security;
create policy "People see follow-ups of process entries they can see" on public.sample_process_followups
  for select to authenticated
  using (exists (select 1 from public.sample_process_entries e where e.id = sample_process_followups.entry_id));
revoke all on table public.sample_process_followups from anon, authenticated;
grant select on table public.sample_process_followups to authenticated;
create trigger running_sl_no before insert on public.sample_process_followups
  for each row execute function private.set_running_sl_no();
create trigger close_sl_no_gaps after delete on public.sample_process_followups
  for each statement execute function private.close_sl_no_gaps();

create function public.add_process_followup(p_entry_id uuid, p_date date, p_remark text, p_promised_date date default null, p_next_date date default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.current_app_user_id();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_entry public.sample_process_entries;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  select * into v_entry from public.sample_process_entries where id = p_entry_id;
  if not found then
    raise exception 'Process entry not found';
  end if;
  -- everyone who can see the sample
  if not exists (
    select 1 from public.samples s where s.id = v_entry.sample_id and private.can_see_sample(s.created_by, s.designer_id)
  ) then
    raise exception 'You cannot see this sample';
  end if;
  if v_entry.received_date is not null then
    raise exception 'This piece has already been received back';
  end if;
  if p_date is null then
    raise exception 'Enter the follow-up date';
  end if;
  if p_date > v_today then
    raise exception 'Follow-up date cannot be in the future';
  end if;
  if p_date < v_entry.sent_date then
    raise exception 'Follow-up date cannot be before the piece was sent';
  end if;
  if btrim(coalesce(p_remark, '')) = '' then
    raise exception 'Write what the vendor said';
  end if;
  if p_next_date is not null and p_next_date <= p_date then
    raise exception 'The date to follow up again must be after the follow-up date';
  end if;
  insert into public.sample_process_followups (entry_id, followup_date, remark, promised_date, next_date, created_by)
  values (p_entry_id, p_date, btrim(p_remark), p_promised_date, p_next_date, v_me);
end $$;
revoke all on function public.add_process_followup(uuid, date, text, date, date) from public, anon;
grant execute on function public.add_process_followup(uuid, date, text, date, date) to authenticated;

create function public.delete_process_followup(p_followup_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only authority All can remove a follow-up';
  end if;
  delete from public.sample_process_followups where id = p_followup_id;
  if not found then
    raise exception 'Follow-up not found';
  end if;
end $$;
revoke all on function public.delete_process_followup(uuid) from public, anon;
grant execute on function public.delete_process_followup(uuid) to authenticated;

-- ---------- 3. Google Sheet copy ----------
create or replace view sheet."10 PO follow-ups" as
select
  p.po_no as "PO NO",
  coalesce(fv.code, av.code) as "VENDOR CODE",
  fu.followup_date as "FOLLOW-UP ON",
  fu.remark as "REMARK",
  fu.promised_date as "NEW PROMISED DATE",
  cu.name as "BY",
  fu.next_date as "FOLLOW UP AGAIN ON"
from public.po_followups fu
join public.purchase_orders p on p.id = fu.po_id
left join public.fabric_vendors fv on fv.id = p.fabric_vendor_id
left join public.accessory_vendors av on av.id = p.accessory_vendor_id
left join public.app_users cu on cu.id = fu.created_by
order by fu.sl_no;

create view sheet."101 Sample follow-ups" as
select
  s.sample_no as "SAMPLE NO",
  s.design_no as "DESIGN NO",
  case e.piece when 1 then '1st sample' else '2nd sample' end as "PIECE",
  p.name as "PROCESS",
  v.name as "VENDOR",
  e.sent_date as "SENT ON",
  fu.followup_date as "FOLLOW-UP ON",
  fu.remark as "REMARK",
  fu.promised_date as "NEW PROMISED DATE",
  fu.next_date as "FOLLOW UP AGAIN ON",
  case when e.received_date is null then 'At vendor' else 'Received' end as "STATUS",
  cu.name as "BY"
from public.sample_process_followups fu
join public.sample_process_entries e on e.id = fu.entry_id
join public.samples s on s.id = e.sample_id
left join public.processes p on p.id = e.process_id
left join public.vendors v on v.id = e.vendor_id
left join public.app_users cu on cu.id = fu.created_by
order by fu.sl_no;
