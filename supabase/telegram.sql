-- =====================================================================
-- Goshi MV — Telegram notifications
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Safe to run again: it only adds what is missing.
-- =====================================================================

-- Customer's Telegram chat for order updates (set when they tap "Get updates on Telegram").
alter table public.orders add column if not exists telegram_chat_id bigint;

-- Staff Telegram chat for alerts, and the one-time code used to connect it.
alter table public.profiles add column if not exists telegram_chat_id bigint;
alter table public.profiles add column if not exists telegram_code text;
