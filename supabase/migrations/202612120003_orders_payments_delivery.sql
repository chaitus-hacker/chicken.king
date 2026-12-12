-- Addresses and customer settings
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  house text not null,
  area text not null,
  landmark text,
  pincode text not null,
  latitude double precision,
  longitude double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.settings (
  id boolean primary key default true,
  shop_name text not null default 'Bismillah Fresh Chicken Center',
  shop_phone text not null default '9912367575',
  shop_address text,
  shop_upi_id text,
  shop_upi_mobile text,
  payee_name text,
  static_qr_path text,
  delivery_radius_km double precision not null default 10,
  porter_fare_guide jsonb not null default '[]'::jsonb,
  packing_fee_paise integer not null default 0,
  order_cutoff_time time,
  shop_latitude double precision,
  shop_longitude double precision,
  updated_at timestamptz not null default now()
);

insert into public.settings(id) values(true) on conflict do nothing;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references public.profiles(id),
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment','payment_submitted','paid','preparing','ready','out_for_delivery','delivered','cancelled','expired','refunded')),
  payment_status text not null default 'awaiting'
    check (payment_status in ('awaiting','submitted','confirmed','rejected','refunded')),
  item_total_paise integer not null check (item_total_paise >= 0),
  packing_fee_paise integer not null default 0,
  total_payable_paise integer not null check (total_payable_paise >= 0),
  address_snapshot jsonb not null,
  accepted_porter_terms boolean not null default false,
  accepted_porter_terms_at timestamptz,
  expires_at timestamptz not null,
  assigned_worker_id uuid references public.profiles(id),
  locked_by uuid references public.profiles(id),
  locked_at timestamptz,
  customer_note text,
  cancellation_reason text,
  refund_status text not null default 'none'
    check (refund_status in ('none','requested','sent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  product_name text not null,
  weight_grams integer not null check (weight_grams > 0),
  quantity integer not null default 1 check (quantity > 0),
  cut_preference text,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  notes text
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  amount_paise integer not null check (amount_paise >= 0),
  utr text,
  screenshot_path text,
  submitted_at timestamptz,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  status text not null default 'awaiting'
    check (status in ('awaiting','submitted','confirmed','rejected')),
  reject_reason text,
  unique(order_id),
  unique(utr)
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  refund_utr text,
  note text,
  sent_at timestamptz not null default now(),
  created_by uuid references public.profiles(id)
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  driver_name text,
  driver_phone text,
  ride_id text,
  porter_fare_paise integer check (porter_fare_paise >= 0),
  porter_fare_paid boolean,
  booked_at timestamptz,
  delivered_at timestamptz
);

create table public.order_status_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id),
  note text,
  created_at timestamptz not null default now()
);

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_path text,
  href text,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.deliveries enable row level security;
alter table public.order_status_log enable row level security;
alter table public.settings enable row level security;
alter table public.banners enable row level security;

create policy "addresses: own read/write" on public.addresses for all to authenticated
  using (user_id = auth.uid() or public.current_user_role() = 'owner')
  with check (user_id = auth.uid() or public.current_user_role() = 'owner');

create policy "orders: customer owns" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.current_user_role() in ('owner','worker'));
create policy "orders: customer create" on public.orders for insert to authenticated
  with check (user_id = auth.uid());
create policy "orders: owner worker update" on public.orders for update to authenticated
  using (public.current_user_role() in ('owner','worker'))
  with check (public.current_user_role() in ('owner','worker'));

create policy "order_items: own or staff" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.current_user_role() in ('owner','worker'))));
create policy "order_items: customer insert" on public.order_items for insert to authenticated
  with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

create policy "payments: own or staff" on public.payments for all to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.current_user_role() in ('owner','worker'))))
  with check (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.current_user_role() in ('owner','worker'))));

create policy "refunds: owner read" on public.refunds for select to authenticated
  using (public.current_user_role() = 'owner' or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "refunds: owner manage" on public.refunds for all to authenticated
  using (public.current_user_role() = 'owner') with check (public.current_user_role() = 'owner');

create policy "deliveries: own or staff" on public.deliveries for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.current_user_role() in ('owner','worker'))));
create policy "deliveries: staff manage" on public.deliveries for all to authenticated
  using (public.current_user_role() in ('owner','worker')) with check (public.current_user_role() in ('owner','worker'));

create policy "status log: own or staff" on public.order_status_log for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.current_user_role() in ('owner','worker'))));

create policy "settings: public read" on public.settings for select using (true);
create policy "settings: owner manage" on public.settings for all to authenticated
  using (public.current_user_role() = 'owner') with check (public.current_user_role() = 'owner');
create policy "banners: public active read" on public.banners for select using (is_active or public.current_user_role() = 'owner');
create policy "banners: owner manage" on public.banners for all to authenticated
  using (public.current_user_role() = 'owner') with check (public.current_user_role() = 'owner');

insert into storage.buckets (id, name, public) values ('payment-screenshots','payment-screenshots',false)
on conflict (id) do nothing;

alter table public.profiles add column if not exists can_verify_payments boolean not null default false;

create policy "payment screenshots: owner and permitted staff download"
on storage.objects for select to authenticated using (
  bucket_id = 'payment-screenshots'
  and (
    public.current_user_role() = 'owner'
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'worker'
        and p.can_verify_payments = true
    )
  )
);

create policy "payment screenshots: customer own download"
on storage.objects for select to authenticated using (
  bucket_id = 'payment-screenshots'
  and (storage.foldername(name))[1] = auth.uid()::text
);
