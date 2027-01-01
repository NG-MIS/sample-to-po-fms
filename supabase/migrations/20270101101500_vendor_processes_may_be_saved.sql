-- The Vendors screen may save the two new things on a vendor: the processes and in-house or out-house.
-- (Who may do it is unchanged: authority All only, by the existing rules on the table.)
grant insert (process_ids, place), update (process_ids, place) on public.vendors to authenticated;
