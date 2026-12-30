-- 30 Dec 2026. The designer of a sample can mark its pieces completed too (their own samples
-- only), besides the people who look after the Sample department.
do $$
declare
  v_def text := pg_get_functiondef('public.complete_sample_piece(uuid, smallint)'::regprocedure);
  v_old text := E'  if not private.manages_samples() then\n    raise exception ''Only a person with Department(s) authority that includes Sample can mark a piece completed'';\n  end if;';
  v_new text := E'  if not private.manages_samples()\n     and not exists (select 1 from public.samples where id = p_sample_id and designer_id = v_me) then\n    raise exception ''Only the designer of the sample, or a person with Department(s) authority that includes Sample, can mark a piece completed'';\n  end if;';
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'complete_sample_piece is not as expected: the piece to change does not occur exactly once';
  end if;
  execute replace(v_def, v_old, v_new);
end
$$;

notify pgrst, 'reload schema';
