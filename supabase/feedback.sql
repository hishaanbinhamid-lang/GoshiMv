-- =====================================================================
-- Goshi MV — customer feedback after delivery
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again.
-- =====================================================================
create table if not exists public.order_feedback (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
create index if not exists order_feedback_created_idx on public.order_feedback(created_at desc);

-- Only the website server (secret key) can read or write feedback.
alter table public.order_feedback enable row level security;
