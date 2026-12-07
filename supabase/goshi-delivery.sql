-- =====================================================================
-- Goshi Delivery — pick up an item anywhere and deliver it anywhere
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again: it only adds what is missing.
-- =====================================================================

create sequence if not exists public.delivery_no_seq start 1001;

create table if not exists public.delivery_requests (
  id uuid primary key default gen_random_uuid(),
  request_no text not null unique default ('GD-' || nextval('public.delivery_no_seq')),
  access_token uuid not null default gen_random_uuid(),
  status text not null default 'requested'
    check (status in ('requested','accepted','picked_up','delivered','completed','cancelled')),
  customer_name text not null,
  phone text not null,
  item_description text not null,
  item_size text,
  pickup_island text not null,
  pickup_address text not null,
  pickup_contact_name text,
  pickup_contact_phone text,
  dropoff_island text not null,
  dropoff_address text not null,
  dropoff_contact_name text not null,
  dropoff_contact_phone text not null,
  preferred_time text,
  notes text,
  delivery_fee numeric(10,2),              -- set by staff; null = not set yet
  fee_set_at timestamptz,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','slip_uploaded','paid')),
  paid_method text check (paid_method in ('transfer','cash')),
  paid_at timestamptz,
  cancel_reason text,
  customer_note text,                      -- shown to customer (e.g. boat / timing info)
  internal_note text,                      -- staff only
  telegram_chat_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists delivery_requests_status_idx on public.delivery_requests(status);
create index if not exists delivery_requests_created_idx on public.delivery_requests(created_at desc);
create index if not exists delivery_requests_phone_idx on public.delivery_requests(phone);

create table if not exists public.delivery_request_log (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.delivery_requests(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists delivery_request_log_req_idx on public.delivery_request_log(request_id);

create table if not exists public.delivery_slips (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.delivery_requests(id) on delete cascade,
  path text not null,
  mime text,
  size_bytes int,
  uploaded_at timestamptz not null default now()
);

drop trigger if exists delivery_requests_touch on public.delivery_requests;
create trigger delivery_requests_touch before update on public.delivery_requests
  for each row execute function public.touch_updated_at();

-- Only the website server (secret key) can read or write these.
alter table public.delivery_requests enable row level security;
alter table public.delivery_request_log enable row level security;
alter table public.delivery_slips enable row level security;
