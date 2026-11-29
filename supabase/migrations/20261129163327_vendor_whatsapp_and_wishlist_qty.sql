-- A vendor can have a WhatsApp number, so a PO can be sent to it directly.
-- The people who raise the POs of a sample can change the quantity of its wishlist item.

alter table public.fabric_vendors
  add column whatsapp text constraint fabric_vendors_whatsapp_check check (whatsapp is null or whatsapp ~ '^[0-9]{10,15}$');
alter table public.accessory_vendors
  add column whatsapp text constraint accessory_vendors_whatsapp_check check (whatsapp is null or whatsapp ~ '^[0-9]{10,15}$');
grant select, insert, update (whatsapp) on public.fabric_vendors to authenticated;
grant select, insert, update (whatsapp) on public.accessory_vendors to authenticated;

create function public.set_wishlist_qty(p_id uuid, p_qty integer)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := private.current_app_user_id();
  v_old public.wishlist_entries;
begin
  if v_me is null then
    raise exception 'You are not signed in';
  end if;
  select * into v_old from public.wishlist_entries where id = p_id for update;
  if not found then
    raise exception 'Wishlist entry not found';
  end if;
  if not private.can_work_on_sample(v_old.sample_id) then
    raise exception 'Only the designer of this sample, or a person with department authority over Sample, can change its wishlist quantity';
  end if;
  perform private.check_wishlist_values(v_old.size_ratio_id, p_qty, v_old.size_ratio_id);
  if p_qty is distinct from v_old.qty then
    update public.wishlist_entries set qty = p_qty, updated_at = now(), updated_by = v_me where id = p_id;
  end if;
end
$function$;
revoke all on function public.set_wishlist_qty(uuid, integer) from public, anon;
grant execute on function public.set_wishlist_qty(uuid, integer) to authenticated;
