-- =====================================================================
-- Goshi MV — add the "Shop Staff" role
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again: it only adds what is missing.
-- =====================================================================

-- Link a Shop Staff account to the one shop / café they manage.
alter table public.profiles
  add column if not exists vendor_id uuid references public.vendors(id) on delete set null;

-- Allow the new role.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('super_admin','manager','order_staff','delivery','shop_staff'));
