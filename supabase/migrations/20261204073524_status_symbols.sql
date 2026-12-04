-- The symbols that say where a list stands (ordered, received), each with its colour.
-- Shown on the wishlist; kept in a master so the sign and its colour can be changed.

create table public.status_symbols (
  key text primary key,
  position integer not null,
  meaning text not null,
  symbol text not null constraint status_symbols_symbol_length check (char_length(symbol) between 1 and 4),
  colour text not null constraint status_symbols_colour_hex check (colour ~ '^#[0-9a-fA-F]{6}$'),
  updated_at timestamptz,
  updated_by uuid references public.app_users (id)
);

insert into public.status_symbols (key, position, meaning, symbol, colour) values
  ('order_full', 1, 'Order: everything on the list is ordered', '✔', '#7c3aed'),
  ('order_part', 2, 'Order: partly ordered', '■', '#7c3aed'),
  ('order_pending', 3, 'Order: the list is made, nothing is ordered yet', '◯', '#7c3aed'),
  ('order_none', 4, 'Order: the list is not made yet', '✖', '#7c3aed'),
  ('order_na', 5, 'Order: not applicable', '—', '#7c3aed'),
  ('receive_full', 6, 'Receive: everything ordered has been received', '✔', '#7c3aed'),
  ('receive_part', 7, 'Receive: partly received, some still due', '■', '#7c3aed'),
  ('receive_due', 8, 'Receive: ordered, nothing received yet', '◯', '#7c3aed'),
  ('receive_na', 9, 'Receive: not applicable', '—', '#7c3aed');

alter table public.status_symbols enable row level security;
create policy "Signed-in people can view" on public.status_symbols
  for select to authenticated using ((select private.current_app_user_id()) is not null);
create policy "Authority All can change" on public.status_symbols
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
revoke all on public.status_symbols from anon, authenticated;
grant select on public.status_symbols to authenticated;
grant update (symbol, colour, updated_at, updated_by) on public.status_symbols to authenticated;
