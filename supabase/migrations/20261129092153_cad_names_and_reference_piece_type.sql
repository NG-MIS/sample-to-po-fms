-- A CAD drawing gets a name (need not be different from other drawings), and a reference
-- says whether the physical piece is present or it is only a concept.

alter table public.cads
  add column name text constraint cads_name_length check (name is null or char_length(name) between 1 and 80);

alter table public.sample_reference_options
  add column piece_type text constraint sample_reference_options_piece_type_check
    check (piece_type is null or piece_type = any (array['physical'::text, 'concept'::text]));
grant select, insert, update (piece_type) on public.sample_reference_options to authenticated;

-- save_cad takes the drawing name as one more value. A call without it keeps the name as it is.
do $do$
declare
  def text := pg_get_functiondef('public.save_cad(uuid,uuid,uuid,jsonb)'::regprocedure);
  parts text[][] := array[
    ['p_rows jsonb)', 'p_rows jsonb, p_name text DEFAULT NULL::text)'],
    [E'  v_seq integer;\n', E'  v_seq integer;\n  v_cad_name text := nullif(btrim(regexp_replace(coalesce(p_name, \'\'), \'\\s+\', \' \', \'g\')), \'\');\n'],
    [E'  if p_rows is null or jsonb_typeof(p_rows)', E'  if char_length(v_cad_name) > 80 then\n    raise exception \'The drawing name can be at most 80 characters long\';\n  end if;\n  if p_rows is null or jsonb_typeof(p_rows)'],
    [E'insert into public.cads (cad_no, sample_id, seq, size_ratio_id, created_by)\n    values (v_sample.sample_no || \'-CAD-\' || v_seq, v_sample.id, v_seq, p_size_ratio_id, v_me)',
     E'insert into public.cads (cad_no, sample_id, seq, size_ratio_id, name, created_by)\n    values (v_sample.sample_no || \'-CAD-\' || v_seq, v_sample.id, v_seq, p_size_ratio_id, v_cad_name, v_me)'],
    ['update public.cads set size_ratio_id = p_size_ratio_id, updated_at', 'update public.cads set size_ratio_id = p_size_ratio_id, name = coalesce(v_cad_name, name), updated_at']
  ];
  i integer;
begin
  for i in 1 .. array_length(parts, 1) loop
    if position(parts[i][1] in def) = 0 then
      raise exception 'save_cad has changed: part % not found', i;
    end if;
    def := replace(def, parts[i][1], parts[i][2]);
  end loop;
  drop function public.save_cad(uuid, uuid, uuid, jsonb);
  execute def;
end
$do$;
revoke all on function public.save_cad(uuid, uuid, uuid, jsonb, text) from public, anon;
grant execute on function public.save_cad(uuid, uuid, uuid, jsonb, text) to authenticated;
