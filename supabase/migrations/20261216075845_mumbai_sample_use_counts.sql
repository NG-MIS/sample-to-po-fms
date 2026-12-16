-- 16 Dec 2026: how many times each Mumbai sample is used as a reference, counted over every
-- sample (also the ones the person asking cannot open), with the sample numbers.
-- Nihal: "in reference, please add how many time used, so we can check".
create function public.mumbai_sample_use()
returns table (reference_id uuid, times_used bigint, sample_nos text[])
language sql
stable
security definer
set search_path to ''
as $$
  select sr.reference_id,
         count(*),
         array_agg(s.sample_no order by s.sl_no)
  from public.sample_references sr
  join public.samples s on s.id = sr.sample_id
  where (select private.current_app_user_id()) is not null
  group by sr.reference_id
$$;
revoke all on function public.mumbai_sample_use() from public, anon;
grant execute on function public.mumbai_sample_use() to authenticated;
