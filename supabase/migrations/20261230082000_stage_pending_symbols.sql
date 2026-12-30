-- 30 Dec 2026. Mark completed tab: one sign for the stage a sample waits at. Two new entries in
-- the Symbols master, so authority All can change the sign and colour: a circle while both
-- pieces are pending, a triangle when only the 2nd piece is pending (Nihal's choice).
insert into public.status_symbols (key, position, meaning, symbol, colour) values
  ('stage_first_pending', 23, 'Mark completed: both pieces pending (1st pending)', '◯', '#7c3aed'),
  ('stage_second_pending', 24, 'Mark completed: only the 2nd piece pending', '▲', '#7c3aed')
on conflict (key) do nothing;
