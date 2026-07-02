alter table public.profiles
  add column if not exists plus_order_id text,
  add column if not exists shopier_payment_id text,
  add column if not exists plus_payment_status text;

create index if not exists profiles_plus_order_id_idx
  on public.profiles(plus_order_id)
  where plus_order_id is not null;

create index if not exists profiles_shopier_payment_id_idx
  on public.profiles(shopier_payment_id)
  where shopier_payment_id is not null;
