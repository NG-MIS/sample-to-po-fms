-- 31 Dec 2026. Rule: every master name is stored in capitals, with single spaces, wherever it is
-- typed (a master screen, a "new" entry inside a form, an import). The database does it, so
-- nothing can get round it. Covered: fabrics, accessories, colours, tags, components, product
-- types, collections, particulars, vendors and their codes, processes, wash types, Mumbai sample
-- references, sizes and ratios, series names and prefixes, drawing names, and person names.
-- Not covered: remarks and other free text, emails, and the built-in names the app depends on
-- (departments, roles, designations).
create or replace function private.caps(p_text text)
returns text language sql immutable set search_path to '' as $f$
  select upper(btrim(regexp_replace(p_text, '\s+', ' ', 'g')))
$f$;

create or replace function private.caps_name() returns trigger language plpgsql set search_path to '' as $f$
begin
  if new.name is not null then new.name := private.caps(new.name); end if;
  return new;
end $f$;
create or replace function private.caps_name_code() returns trigger language plpgsql set search_path to '' as $f$
begin
  if new.name is not null then new.name := private.caps(new.name); end if;
  if new.code is not null then new.code := private.caps(new.code); end if;
  return new;
end $f$;
create or replace function private.caps_name_prefix() returns trigger language plpgsql set search_path to '' as $f$
begin
  if new.name is not null then new.name := private.caps(new.name); end if;
  if new.prefix is not null then new.prefix := private.caps(new.prefix); end if;
  return new;
end $f$;
create or replace function private.caps_size_ratio() returns trigger language plpgsql set search_path to '' as $f$
begin
  if new.size is not null then new.size := private.caps(new.size); end if;
  if new.ratio is not null then new.ratio := private.caps(new.ratio); end if;
  return new;
end $f$;

do $$
declare t text;
begin
  -- "a_caps" comes first by name, so every other rule of the table sees the name in capitals
  foreach t in array array['fabrics','accessories','colours','tags','components','product_types','collections','cad_particulars','vendors','processes','wash_types','sample_reference_options','cads','app_users'] loop
    execute format('drop trigger if exists a_caps on public.%I', t);
    execute format('create trigger a_caps before insert or update of name on public.%I for each row execute function private.caps_name()', t);
  end loop;
  foreach t in array array['fabric_vendors','accessory_vendors'] loop
    execute format('drop trigger if exists a_caps on public.%I', t);
    execute format('create trigger a_caps before insert or update of name, code on public.%I for each row execute function private.caps_name_code()', t);
  end loop;
  foreach t in array array['sample_series','lot_series'] loop
    execute format('drop trigger if exists a_caps on public.%I', t);
    execute format('create trigger a_caps before insert or update of name, prefix on public.%I for each row execute function private.caps_name_prefix()', t);
  end loop;
  drop trigger if exists a_caps on public.size_ratios;
  create trigger a_caps before insert or update of size, ratio on public.size_ratios for each row execute function private.caps_size_ratio();
end $$;

-- A name typed as "new" inside a form passes through this: capitals there too (it also tidies the
-- colours written on a PO line, which are kept as text).
create or replace function private.tidy_name(p_text text)
returns text language sql immutable set search_path to '' as $function$
  select upper(btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g')))
$function$;

-- The names already there. A tag typed with commas ("embroideried, top") becomes one tag per
-- name, each put on the samples that had the combined tag; the combined tag is then removed.
do $$
declare t text; r record; v_part text; v_tag uuid;
begin
  for r in select id, name from public.tags where name like '%,%' loop
    foreach v_part in array regexp_split_to_array(r.name, ',') loop
      v_part := private.caps(v_part);
      continue when v_part = '';
      select id into v_tag from public.tags where lower(btrim(name)) = lower(v_part) and id <> r.id;
      if v_tag is null then
        insert into public.tags (name) values (v_part) returning id into v_tag;
      end if;
      insert into public.sample_tags (sample_id, tag_id)
      select st.sample_id, v_tag from public.sample_tags st
      where st.tag_id = r.id and not exists (select 1 from public.sample_tags x where x.sample_id = st.sample_id and x.tag_id = v_tag);
    end loop;
    delete from public.sample_tags where tag_id = r.id;
    delete from public.tags where id = r.id;
  end loop;
  foreach t in array array['fabrics','accessories','colours','tags','components','product_types','collections','cad_particulars','vendors','processes','wash_types','sample_reference_options','cads','app_users','fabric_vendors','accessory_vendors','sample_series','lot_series'] loop
    execute format('update public.%I set name = name where name is distinct from private.caps(name)', t);
  end loop;
  update public.fabric_vendors set code = code where code is distinct from private.caps(code);
  update public.accessory_vendors set code = code where code is distinct from private.caps(code);
  update public.size_ratios set size = size where size is distinct from private.caps(size) or ratio is distinct from private.caps(ratio);
end $$;

notify pgrst, 'reload schema';
