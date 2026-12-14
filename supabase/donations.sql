-- =====================================================================
-- Goshi MV — "Support Goshi MV" donations
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again.
-- =====================================================================
create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  name text,                                 -- empty = anonymous
  phone text,
  amount numeric(10,2) not null check (amount > 0),
  message text,
  show_name boolean not null default false,  -- may we thank them by name?
  slip_path text not null,                   -- receipt in the private "receipts" bucket
  slip_mime text,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists donations_created_idx on public.donations(created_at desc);

-- Only the website server (secret key) can read or write donations.
alter table public.donations enable row level security;
