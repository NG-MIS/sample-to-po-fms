-- A PO is either primary or secondary, never both: every line of a PO that names a
-- level (primary or secondary) names the same one. Checked when the change is complete,
-- so a PO whose lines are replaced in one go is judged by its final lines.
create or replace function private.po_lines_one_level() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(distinct item_type) from public.po_lines where po_id = new.po_id and item_type is not null) > 1 then
    raise exception 'A PO is either primary or secondary. Raise one PO for the primary materials and another for the secondary ones.';
  end if;
  return null;
end $$;

create constraint trigger po_lines_one_level
  after insert or update of item_type, po_id on public.po_lines
  deferrable initially deferred
  for each row execute function private.po_lines_one_level();
