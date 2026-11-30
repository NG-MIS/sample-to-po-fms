-- A wishlist quantity is always full sets of its size and ratio: a quantity that is
-- not is raised to the next full set (1000 with 9 pcs in a set becomes 1008).
-- Entries saved before this stay as they are until their quantity or size is changed.

create function private.wishlist_qty_to_full_sets()
returns trigger
language plpgsql
set search_path to ''
as $function$
declare
  v_set integer;
begin
  select pieces_per_set into v_set from public.size_ratios where id = new.size_ratio_id;
  if v_set > 0 and new.qty > 0 and new.qty % v_set <> 0 then
    new.qty := (new.qty / v_set + 1) * v_set;
  end if;
  return new;
end
$function$;

create trigger wishlist_entries_full_sets
before insert or update of qty, size_ratio_id on public.wishlist_entries
for each row execute function private.wishlist_qty_to_full_sets();
