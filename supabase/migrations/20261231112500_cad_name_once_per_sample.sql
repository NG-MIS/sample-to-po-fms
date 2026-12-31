-- 31 Dec 2026. Two drawings of one sample cannot have the same name (letter case and extra
-- spaces do not make a name different). Checked when a drawing is added or changed; drawings
-- saved before this keep their names until they are changed.
do $$
declare
  v_def text := pg_get_functiondef((select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'save_cad'));
  v_old text := E'  if p_id is null then\n    select coalesce(max(seq), 0) + 1 into v_seq from public.cads where sample_id = v_sample.id;';
  v_new text := E'  if v_cad_name is not null and exists (\n    select 1 from public.cads c\n    where c.sample_id = v_sample.id and c.id is distinct from p_id and lower(btrim(c.name)) = lower(v_cad_name)\n  ) then\n    raise exception ''This sample already has a drawing named %. Give this drawing another name'', v_cad_name;\n  end if;\n\n' || v_old;
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'save_cad is not as expected: the place for the name check does not occur exactly once';
  end if;
  execute replace(v_def, v_old, v_new);
end
$$;

notify pgrst, 'reload schema';
