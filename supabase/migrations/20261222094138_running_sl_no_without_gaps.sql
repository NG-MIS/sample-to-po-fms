-- SL NO is a running count with no gaps, on every list.
--
-- Before: SL NO came from a counter that only moves forward. A number was used up whenever a save
-- failed, was undone, or was skipped because the entry already existed (the old-designs import did
-- this for components), and whenever an entry was deleted. So lists showed 8 and then 18.
--
-- Now: a new entry takes the highest SL NO in its list plus one, worked out at the moment it is
-- saved, so nothing is used up by a save that does not happen. When an entry is deleted, the
-- entries after it move up. Every list is renumbered once here, keeping its order.
--
-- A new table with an sl_no column needs the same two triggers (see the loop below).

create or replace function private.set_running_sl_no()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_next bigint;
begin
  -- one at a time per list, so two people saving together cannot get the same number
  perform pg_advisory_xact_lock(hashtextextended('sl_no:' || tg_table_schema || '.' || tg_table_name, 0));
  execute format('select coalesce(max(sl_no), 0) + 1 from %I.%I', tg_table_schema, tg_table_name) into v_next;
  new.sl_no := v_next;
  return new;
end
$function$;

create or replace function private.close_sl_no_gaps()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_gap boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended('sl_no:' || tg_table_schema || '.' || tg_table_name, 0));
  execute format('select coalesce(max(sl_no), 0) <> count(*) from %I.%I', tg_table_schema, tg_table_name) into v_gap;
  if v_gap then
    -- in two steps (through negative numbers) so no two entries ever hold the same number
    execute format(
      'update %1$I.%2$I t set sl_no = -x.rn from (select id, row_number() over (order by sl_no) as rn from %1$I.%2$I) x where t.id = x.id and t.sl_no <> x.rn',
      tg_table_schema, tg_table_name);
    execute format('update %1$I.%2$I set sl_no = -sl_no where sl_no < 0', tg_table_schema, tg_table_name);
  end if;
  return null;
end
$function$;

revoke all on function private.set_running_sl_no() from public, anon, authenticated;
revoke all on function private.close_sl_no_gaps() from public, anon, authenticated;

do $do$
declare
  r record;
  v_tables int := 0;
  v_bad text;
begin
  for r in
    select c.table_name::text as t, c.is_identity = 'YES' as is_identity
    from information_schema.columns c
    join information_schema.tables tb
      on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'sl_no'
    order by 1
  loop
    v_tables := v_tables + 1;
    if r.is_identity then
      execute format('alter table public.%I alter column sl_no drop identity', r.t);
    end if;
    execute format('drop trigger if exists running_sl_no on public.%I', r.t);
    execute format('create trigger running_sl_no before insert on public.%I for each row execute function private.set_running_sl_no()', r.t);
    execute format('drop trigger if exists close_sl_no_gaps on public.%I', r.t);
    execute format('create trigger close_sl_no_gaps after delete on public.%I for each statement execute function private.close_sl_no_gaps()', r.t);
    -- renumber once, keeping the order
    execute format(
      'update public.%1$I t set sl_no = -x.rn from (select id, row_number() over (order by sl_no) as rn from public.%1$I) x where t.id = x.id and t.sl_no <> x.rn', r.t);
    execute format('update public.%I set sl_no = -sl_no where sl_no < 0', r.t);
    execute format('select %L where (select coalesce(max(sl_no), 0) <> count(*) or coalesce(min(sl_no), 1) <> 1 from public.%I)', r.t, r.t) into v_bad;
    if v_bad is not null then
      raise exception 'SL NO of % did not come out as a running count; nothing was changed', v_bad;
    end if;
  end loop;
  if v_tables <> 31 then
    raise exception 'Expected 31 lists with an SL NO, found %; nothing was changed', v_tables;
  end if;
end
$do$;
