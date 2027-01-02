-- =====================================================================
-- Goshi MV: Marketplace (people selling their own items) + Pre-orders
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again. Does not change any existing table.
-- =====================================================================

-- ---------- Marketplace ----------
create table if not exists public.market_listings (
  id uuid primary key default gen_random_uuid(),
  listing_no bigint generated always as identity (start with 2001) unique,
  title text not null,
  category text not null default 'other',
  kind text not null default 'used' check (kind in ('new','used','handmade')),
  price numeric(12,2) not null check (price >= 0),
  negotiable boolean not null default false,
  quantity int not null default 1 check (quantity > 0),
  description text,
  photos text[] not null default '{}',          -- paths in the private "market" bucket
  island text not null default 'Hdh. Nellaidhoo',
  seller_name text not null,
  seller_phone text not null,                   -- never shown on the website
  status text not null default 'pending'
    check (status in ('pending','available','reserved','sold','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  sold_at timestamptz
);
create index if not exists market_listings_status_idx on public.market_listings(status, created_at desc);

create table if not exists public.market_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.market_listings(id) on delete cascade,
  name text not null,
  phone text not null,
  message text,
  status text not null default 'new' check (status in ('new','contacted','chosen')),
  created_at timestamptz not null default now()
);
create index if not exists market_requests_listing_idx on public.market_requests(listing_id, created_at);

-- ---------- Pre-orders ----------
create table if not exists public.preorder_items (
  id uuid primary key default gen_random_uuid(),
  item_no bigint generated always as identity (start with 3001) unique,
  title text not null,
  description text,
  photos text[] not null default '{}',
  price numeric(12,2) not null check (price > 0),
  arrives text,                                 -- e.g. "End of February"
  closes_on date,                               -- last day to pre-order
  max_qty int check (max_qty is null or max_qty > 0),
  island text not null default 'Hdh. Nellaidhoo',
  seller_name text not null,
  seller_phone text not null,                   -- never shown on the website
  status text not null default 'pending'
    check (status in ('pending','open','closed','arrived','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
create index if not exists preorder_items_status_idx on public.preorder_items(status, created_at desc);

create table if not exists public.preorder_orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity (start with 5001) unique,
  item_id uuid not null references public.preorder_items(id) on delete restrict,
  qty int not null check (qty > 0),
  amount numeric(12,2) not null,
  name text not null,
  phone text not null,
  island text,
  address text,
  note text,
  slip_path text not null,                      -- payment receipt in the "market" bucket
  status text not null default 'checking'
    check (status in ('checking','confirmed','arrived','delivered','cancelled')),
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists preorder_orders_item_idx on public.preorder_orders(item_id, created_at);
create index if not exists preorder_orders_status_idx on public.preorder_orders(status, created_at desc);

-- Only the website server (secret key) can read or write these.
alter table public.market_listings enable row level security;
alter table public.market_requests enable row level security;
alter table public.preorder_items enable row level security;
alter table public.preorder_orders enable row level security;

-- Private storage for listing photos, pre-order photos and payment receipts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('market', 'market', false, 5242880, array['image/webp','image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;
