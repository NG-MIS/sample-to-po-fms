-- Import old designs: a sample that is still running (no design number) may come in with a
-- designer who is not a current designer. Nihal's history has 109 such samples by people who have
-- left or are not designers; he agreed that the name is accepted as it is and the person is added
-- as inactive, as for old designs. A designer name is still needed on these rows.
-- The routine is changed in place: only this one check.
do $do$
declare
  v_def text := pg_get_functiondef('public.import_old_sample(jsonb)'::regprocedure);
  v_old text := E'    if v_designer is null or not private.is_sample_designer(v_designer) then\n      raise exception ''For a sample that is still running, DESIGNER must be an active person in department Sample with the role Designer'';';
  v_new text := E'    if v_designer is null then\n      raise exception ''DESIGNER is required for a sample that is still running (no design number)'';';
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'import_old_sample is not shaped as expected; nothing was changed';
  end if;
  execute replace(v_def, v_old, v_new);
end
$do$;
