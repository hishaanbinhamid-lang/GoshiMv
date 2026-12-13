-- =====================================================================
-- Tulip — Temu ordering service (a local partner business on Goshi MV)
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again: it only adds what is missing.
-- =====================================================================

-- New staff role for Tulip's own login.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('super_admin','manager','order_staff','delivery','shop_staff','tulip_staff'));

create sequence if not exists public.tulip_no_seq start 1001;

create table if not exists public.tulip_requests (
  id uuid primary key default gen_random_uuid(),
  request_no text not null unique default ('TL-' || nextval('public.tulip_no_seq')),
  access_token uuid not null default gen_random_uuid(),
  status text not null default 'requested'
    check (status in ('requested','quoted','slip_uploaded','paid','ordered','arrived','delivered','cancelled')),
  customer_name text not null,
  phone text not null,
  island text not null,
  address text not null,
  notes text,
  items_total numeric(10,2),
  shipping_fee numeric(10,2),
  service_fee numeric(10,2),
  total numeric(10,2),
  quoted_at timestamptz,
  paid_at timestamptz,
  eta text,                                 -- expected arrival, set by Tulip
  slip_note text,                           -- why a receipt was not accepted
  cancel_reason text,
  customer_note text,                       -- shown to customer
  internal_note text,                       -- Tulip staff only
  telegram_chat_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tulip_requests_status_idx on public.tulip_requests(status);
create index if not exists tulip_requests_created_idx on public.tulip_requests(created_at desc);
create index if not exists tulip_requests_phone_idx on public.tulip_requests(phone);

create table if not exists public.tulip_items (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.tulip_requests(id) on delete cascade,
  sort_order int not null default 0,
  link text not null,
  quantity int not null default 1 check (quantity > 0),
  size text,
  color text,
  notes text,
  image_path text,                          -- photo in the private "tulip" bucket
  unit_price numeric(10,2),                 -- set by Tulip when quoting (MVR)
  available boolean not null default true
);
create index if not exists tulip_items_request_idx on public.tulip_items(request_id);

create table if not exists public.tulip_slips (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.tulip_requests(id) on delete cascade,
  path text not null,
  mime text,
  size_bytes int,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.tulip_log (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.tulip_requests(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists tulip_log_request_idx on public.tulip_log(request_id);

drop trigger if exists tulip_requests_touch on public.tulip_requests;
create trigger tulip_requests_touch before update on public.tulip_requests
  for each row execute function public.touch_updated_at();

-- Only the website server (secret key) can read or write these.
alter table public.tulip_requests enable row level security;
alter table public.tulip_items enable row level security;
alter table public.tulip_slips enable row level security;
alter table public.tulip_log enable row level security;

-- Private storage for item photos and payment receipts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tulip', 'tulip', false, 10485760, array['image/webp','image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;

-- Tulip's own settings (bank accounts etc.), edited by Tulip staff in the admin panel.
insert into public.settings (key, value) values
  ('tulip', '{"is_open": true, "bank_accounts": [], "note": ""}')
on conflict (key) do nothing;
