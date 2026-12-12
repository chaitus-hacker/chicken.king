-- Step 2: catalogue and daily price board.
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  short_description text,
  default_weight_grams integer not null default 500 check (default_weight_grams > 0),
  image_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.daily_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  price_date date not null default current_date,
  price_paise integer not null check (price_paise >= 0),
  compare_at_paise integer check (compare_at_paise is null or compare_at_paise >= price_paise),
  in_stock boolean not null default true,
  cutoff_time time,
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  unique (product_id, price_date)
);

create index daily_prices_date_idx on public.daily_prices(price_date);
create index products_category_idx on public.products(category_id);
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.daily_prices enable row level security;

-- Public menu access is deliberately limited to active products and today's price.
create policy "categories: public active read" on public.categories for select using (is_active or public.current_user_role() = 'owner');
create policy "products: public active read" on public.products for select using (is_active or public.current_user_role() = 'owner');
create policy "prices: public today read" on public.daily_prices for select using (price_date = current_date or public.current_user_role() in ('owner', 'worker'));
create policy "categories: owner manages" on public.categories for all to authenticated using (public.current_user_role() = 'owner') with check (public.current_user_role() = 'owner');
create policy "products: owner manages" on public.products for all to authenticated using (public.current_user_role() = 'owner') with check (public.current_user_role() = 'owner');
create policy "prices: owner manages" on public.daily_prices for all to authenticated using (public.current_user_role() = 'owner') with check (public.current_user_role() = 'owner');

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger prices_updated_at before update on public.daily_prices for each row execute function public.set_updated_at();
