-- =====================================================================
-- Goshi MV: Giveaway (free pre-loved items: clothes, toys, books and more)
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again.
-- =====================================================================
create table if not exists public.giveaways (
  id uuid primary key default gen_random_uuid(),
  item_no bigint generated always as identity (start with 1001) unique,
  title text not null,
  category text not null default 'other',
  condition text,                             -- like_new / good / used
  size text,                                  -- e.g. clothes size or age
  description text,
  photos text[] not null default '{}',        -- paths in the private "giveaway" bucket
  island text not null default 'Hdh. Nellaidhoo',
  giver_name text not null,
  giver_phone text not null,                  -- never shown on the website
  pickup_note text,
  status text not null default 'pending'
    check (status in ('pending','available','reserved','given','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  given_at timestamptz
);
create index if not exists giveaways_status_idx on public.giveaways(status, created_at desc);

-- People asking for an item. The giver's phone stays private: Goshi MV connects them.
create table if not exists public.giveaway_requests (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways(id) on delete cascade,
  name text not null,
  phone text not null,
  message text,
  status text not null default 'new' check (status in ('new','contacted','chosen')),
  created_at timestamptz not null default now()
);
create index if not exists giveaway_requests_item_idx on public.giveaway_requests(giveaway_id, created_at);

-- Only the website server (secret key) can read or write these.
alter table public.giveaways enable row level security;
alter table public.giveaway_requests enable row level security;

-- Private storage for item photos (the website shows them with short-lived links).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('giveaway', 'giveaway', false, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;
