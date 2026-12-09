-- The Wishlist status tab follows the Wishlist screen exactly on which lists need
-- nothing: secondary fabric when the item's drawing has no secondary fabric row,
-- primary accessory when the CAD team marked the sample and size as having none,
-- secondary accessory when the list was marked not required; primary fabric never.
-- And its rows come in the order of the screen: by sample, then by wishlist item.
do $$
declare
  v_def text := pg_get_functiondef('private.list_state(uuid,text)'::regprocedure);
  v_old text := $q$exists (select 1 from public.material_lists ml where ml.wishlist_entry_id = p_entry and ml.kind = p_kind and ml.not_required_at is not null) as list_skipped,$q$;
  v_new text := $q$case p_kind
        when 'secondary_accessory' then exists (select 1 from public.material_lists ml where ml.wishlist_entry_id = p_entry and ml.kind = p_kind and ml.not_required_at is not null)
        when 'primary_accessory' then exists (select 1 from public.primary_accessory_none pn join public.wishlist_entries w on w.id = p_entry where pn.sample_id = w.sample_id and pn.size_ratio_id = w.size_ratio_id)
        when 'secondary_fabric' then (
          with sized as (
            select c.id, c.sl_no from public.cads c join public.wishlist_entries w on w.id = p_entry
            where c.sample_id = w.sample_id and c.size_ratio_id = w.size_ratio_id
          ),
          used as (
            -- the drawing the primary fabric list was made from
            select s.id from sized s
            where exists (select 1 from public.cad_rows r join public.material_items m on m.cad_row_id = r.id
                          where r.cad_id = s.id and m.wishlist_entry_id = p_entry and m.kind = 'primary_fabric')
            order by s.sl_no limit 1
          ),
          drawings as (
            select id from used union all select id from sized where not exists (select 1 from used)
          )
          select count(*) > 0 and not exists (select 1 from drawings d join public.cad_rows r on r.cad_id = d.id where r.fabric_type = 'secondary')
          from drawings)
        else false end as list_skipped,$q$;
  v_view text := pg_get_viewdef('sheet."051 Wishlist status"'::regclass, true);
begin
  if position(v_old in v_def) = 0 then raise exception 'list_state: the not required line was not found'; end if;
  execute replace(v_def, v_old, v_new);
  if position('ORDER BY w.sl_no' in v_view) = 0 then raise exception 'Wishlist status: the order line was not found'; end if;
  execute 'create or replace view sheet."051 Wishlist status" as ' || replace(v_view, 'ORDER BY w.sl_no', 'ORDER BY s.sl_no, w.sl_no');
end $$;
