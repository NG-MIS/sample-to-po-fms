-- Import old designs: a sample that is still running (no design number) may come in without a
-- collection. Nihal's history has 233 such samples with no collection recorded: "where collection
-- is blank let it be blank, can be changed manually later". Denim type and product type are still
-- needed. The routine is changed in place: only this one check.
do $do$
declare
  v_def text := pg_get_functiondef('public.import_old_sample(jsonb)'::regprocedure);
  v_old text := E'    if v_denim is null or v_type is null or v_coll is null then\n      raise exception ''DENIM / NON DENIM, PRODUCT TYPE and COLLECTION are required for a sample that is still running'';';
  v_new text := E'    if v_denim is null or v_type is null then\n      raise exception ''DENIM / NON DENIM and PRODUCT TYPE are required for a sample that is still running'';';
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'import_old_sample is not shaped as expected; nothing was changed';
  end if;
  execute replace(v_def, v_old, v_new);
end
$do$;
