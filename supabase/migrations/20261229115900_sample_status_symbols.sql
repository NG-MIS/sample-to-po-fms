-- 29 Dec 2026. The statuses on a sample bar are shown as signs, like the Order and Received
-- signs of the wishlist. Their sign and colour are kept in the same Symbols master, so
-- authority All can change them. Only new entries are added; purple to start, like the others.
insert into public.status_symbols (key, position, meaning, symbol, colour) values
  ('sample_open', 10, 'Sample: open', '◯', '#7c3aed'),
  ('sample_closed', 11, 'Sample: closed, its initial approval is No', '✖', '#7c3aed'),
  ('piece_pending', 12, 'Piece: pending', '◯', '#7c3aed'),
  ('piece_at_vendor', 13, 'Piece: at vendor', '■', '#7c3aed'),
  ('piece_completed', 14, 'Piece: completed', '✔', '#7c3aed'),
  ('approval_yes', 15, 'Approval: Yes', '✔', '#7c3aed'),
  ('approval_maybe', 16, 'Approval: Maybe, changes asked for', '▲', '#7c3aed'),
  ('approval_no', 17, 'Approval: No', '✖', '#7c3aed'),
  ('fabric_pending', 18, 'Sample fabric: pending, no fabric yet', '✖', '#7c3aed'),
  ('fabric_incomplete', 19, 'Sample fabric: incomplete, a component has no fabric', '■', '#7c3aed'),
  ('fabric_completed', 20, 'Sample fabric: completed', '✔', '#7c3aed'),
  ('accessory_pending', 21, 'Sample accessories: pending', '✖', '#7c3aed'),
  ('accessory_added', 22, 'Sample accessories: added', '✔', '#7c3aed')
on conflict (key) do nothing;
