-- =====================================================================
-- Goshi MV — Database schema
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query → paste → Run
-- Then run seed.sql to load the sample shops and products.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Vendors (shops, cafés, Rashu) ----------
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  type text not null check (type in ('shop','cafe','rashu')),
  description text,
  logo_url text,
  cover_url text,
  opens_at time,            -- null = open 24 hours
  closes_at time,
  is_active boolean not null default true,
  is_sample boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Categories ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  parent_id uuid references public.categories(id) on delete set null,
  sort_order int not null default 0
);

-- ---------- Products ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  base_price numeric(10,2) not null default 0 check (base_price >= 0),
  stock int not null default 0,
  has_variants boolean not null default false,
  low_stock_threshold int not null default 5,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  nationwide boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists products_vendor_idx on public.products(vendor_id);
create index if not exists products_category_idx on public.products(category_id);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,                      -- e.g. "1kg" or "Large / Red"
  options jsonb not null default '{}',     -- e.g. {"Weight":"1kg"}
  sku text,
  price numeric(10,2) not null check (price >= 0),
  stock int not null default 0,
  is_active boolean not null default true,
  sort_order int not null default 0
);
create index if not exists variants_product_idx on public.product_variants(product_id);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  thumb_url text,
  path text,          -- storage path (null for external sample images)
  thumb_path text,
  is_primary boolean not null default false,
  sort_order int not null default 0
);
create index if not exists images_product_idx on public.product_images(product_id);

-- ---------- Orders ----------
create sequence if not exists public.order_no_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('GMV-' || nextval('public.order_no_seq')),
  access_token uuid not null default gen_random_uuid(),
  status text not null default 'pending'
    check (status in ('pending','slip_uploaded','approved','rejected','out_for_delivery','delivered')),
  customer_name text not null,
  phone text not null,
  email text,
  delivery_type text not null check (delivery_type in ('doorstep','boat','nationwide')),
  address jsonb not null default '{}',
  subtotal numeric(10,2) not null default 0,
  delivery_fee numeric(10,2),              -- null = nationwide fee not set yet
  total numeric(10,2) not null default 0,
  fee_set_at timestamptz,
  slip_deadline timestamptz,
  rejection_reason text,
  delivery_note text,                      -- shown to customer (e.g. ferry info)
  internal_note text,                      -- staff only
  telegram_chat_id bigint,                 -- customer's Telegram chat for updates
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_created_idx on public.orders(created_at desc);
create index if not exists orders_phone_idx on public.orders(phone);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  vendor_id uuid references public.vendors(id) on delete set null,
  vendor_name text,
  name_snapshot text not null,
  variant_snapshot text,
  unit_price numeric(10,2) not null,
  qty int not null check (qty > 0),
  line_total numeric(10,2) not null
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.payment_slips (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  path text not null,
  mime text,
  size_bytes int,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.order_status_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists status_log_order_idx on public.order_status_log(order_id);

-- ---------- Customer feedback (after delivery) ----------
create table if not exists public.order_feedback (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
create index if not exists order_feedback_created_idx on public.order_feedback(created_at desc);

-- ---------- Admin users ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'order_staff'
    check (role in ('super_admin','manager','order_staff','delivery','shop_staff','tulip_staff')),
  vendor_id uuid references public.vendors(id) on delete set null,  -- Shop Staff: the one shop they manage
  telegram_chat_id bigint,                 -- staff Telegram chat for alerts
  telegram_code text,                      -- one-time code to connect Telegram
  is_active boolean not null default true,
  last_login timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Settings & SMS log ----------
create table if not exists public.settings (
  key text primary key,
  value jsonb not null
);

create table if not exists public.sms_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  phone text,
  template text,
  message text,
  status text,
  provider_response text,
  created_at timestamptz not null default now()
);

-- ---------- updated_at triggers ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- Keep products.stock = total of its variants' stock (for filters & stats)
create or replace function public.sync_variant_stock() returns trigger
language plpgsql as $$
declare pid uuid;
begin
  if tg_op = 'DELETE' then pid := old.product_id; else pid := new.product_id; end if;
  update public.products
     set stock = coalesce((select sum(stock) from public.product_variants
                            where product_id = pid and is_active), 0)
   where id = pid and has_variants;
  return null;
end $$;

drop trigger if exists variants_stock_sync on public.product_variants;
create trigger variants_stock_sync after insert or update or delete on public.product_variants
  for each row execute function public.sync_variant_stock();

-- =====================================================================
-- Row Level Security
-- The public (anon) can only READ the catalogue. Everything else goes
-- through the Next.js server, which uses the secret service key and
-- checks admin roles itself.
-- =====================================================================
alter table public.vendors enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_slips enable row level security;
alter table public.order_status_log enable row level security;
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.sms_log enable row level security;
alter table public.order_feedback enable row level security;

drop policy if exists "public read vendors" on public.vendors;
create policy "public read vendors" on public.vendors for select using (is_active);
drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories for select using (true);
drop policy if exists "public read products" on public.products;
create policy "public read products" on public.products for select using (is_active and deleted_at is null);
drop policy if exists "public read variants" on public.product_variants;
create policy "public read variants" on public.product_variants for select using (is_active);
drop policy if exists "public read images" on public.product_images;
create policy "public read images" on public.product_images for select using (true);
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (auth.uid() = id);

-- =====================================================================
-- Order functions (run inside one transaction each)
-- =====================================================================

-- Place an order: validates stock, hours and nationwide rule, reserves stock.
create or replace function public.place_order(
  p_customer jsonb, p_delivery_type text, p_address jsonb, p_items jsonb
) returns table(out_order_no text, out_token uuid, out_order_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_order_id uuid; v_order_no text; v_token uuid;
  v_item jsonb; v_prod record; v_var record;
  v_qty int; v_price numeric; v_subtotal numeric := 0;
  v_fee numeric; v_timeout int; v_fees jsonb; v_store jsonb;
  v_now time := (now() at time zone 'Indian/Maldives')::time;
  v_open boolean;
begin
  if p_delivery_type not in ('doorstep','boat','nationwide') then
    raise exception 'Please choose a delivery type.';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  select value into v_store from settings where key = 'store';
  if coalesce((v_store->>'is_open')::boolean, true) = false then
    raise exception 'Goshi MV is not taking orders right now. Please try again later.';
  end if;
  select value into v_fees from settings where key = 'delivery_fees';
  select (value #>> '{}')::int into v_timeout from settings where key = 'slip_timeout_minutes';
  v_timeout := coalesce(v_timeout, 60);

  insert into orders (customer_name, phone, email, delivery_type, address)
  values (trim(p_customer->>'name'), p_customer->>'phone',
          nullif(trim(coalesce(p_customer->>'email','')), ''),
          p_delivery_type, coalesce(p_address, '{}'::jsonb))
  returning id, order_no, access_token into v_order_id, v_order_no, v_token;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 then
      raise exception 'Invalid quantity in cart.';
    end if;

    select p.id, p.name, p.base_price, p.stock, p.has_variants, p.is_active, p.deleted_at, p.nationwide,
           v.id as vendor_id, v.name as vendor_name, v.type as vendor_type,
           v.opens_at, v.closes_at, v.is_active as vendor_active
      into v_prod
      from products p join vendors v on v.id = p.vendor_id
     where p.id = (v_item->>'product_id')::uuid
       for update of p;

    if not found or not v_prod.is_active or v_prod.deleted_at is not null or not v_prod.vendor_active then
      raise exception 'A product in your cart is no longer available. Please refresh your cart.';
    end if;

    if p_delivery_type = 'nationwide' and not (v_prod.vendor_type = 'rashu' and v_prod.nationwide) then
      raise exception '"%" can only be delivered on Nellaidhoo. Please remove it from your cart for nationwide delivery.', v_prod.name;
    end if;

    if v_prod.opens_at is not null and v_prod.closes_at is not null then
      if v_prod.opens_at < v_prod.closes_at then
        v_open := v_now >= v_prod.opens_at and v_now < v_prod.closes_at;
      else
        v_open := v_now >= v_prod.opens_at or v_now < v_prod.closes_at;
      end if;
      if not v_open then
        raise exception '% is closed right now. Please remove its items or order during opening hours.', v_prod.vendor_name;
      end if;
    end if;

    if v_prod.has_variants then
      if coalesce(v_item->>'variant_id', '') = '' then
        raise exception 'Please choose an option for "%".', v_prod.name;
      end if;
      select * into v_var from product_variants
       where id = (v_item->>'variant_id')::uuid and product_id = v_prod.id
         for update;
      if not found or not v_var.is_active then
        raise exception 'An option of "%" is no longer available.', v_prod.name;
      end if;
      if v_var.stock < v_qty then
        raise exception 'Only % left of "% (%)".', v_var.stock, v_prod.name, v_var.name;
      end if;
      update product_variants set stock = stock - v_qty where id = v_var.id;
      v_price := v_var.price;
      insert into order_items (order_id, product_id, variant_id, vendor_id, vendor_name,
                               name_snapshot, variant_snapshot, unit_price, qty, line_total)
      values (v_order_id, v_prod.id, v_var.id, v_prod.vendor_id, v_prod.vendor_name,
              v_prod.name, v_var.name, v_price, v_qty, v_price * v_qty);
    else
      if v_prod.stock < v_qty then
        raise exception 'Only % left of "%".', v_prod.stock, v_prod.name;
      end if;
      update products set stock = stock - v_qty where id = v_prod.id;
      v_price := v_prod.base_price;
      insert into order_items (order_id, product_id, vendor_id, vendor_name,
                               name_snapshot, unit_price, qty, line_total)
      values (v_order_id, v_prod.id, v_prod.vendor_id, v_prod.vendor_name,
              v_prod.name, v_price, v_qty, v_price * v_qty);
    end if;

    v_subtotal := v_subtotal + v_price * v_qty;
  end loop;

  if v_subtotal < coalesce((v_store->>'min_order')::numeric, 0) then
    raise exception 'The minimum order is MVR %.', (v_store->>'min_order');
  end if;

  if p_delivery_type = 'nationwide' then
    v_fee := null;          -- set later by staff, based on freight
  else
    v_fee := coalesce((v_fees->>p_delivery_type)::numeric, 0);
  end if;

  update orders set
    subtotal = v_subtotal,
    delivery_fee = v_fee,
    total = v_subtotal + coalesce(v_fee, 0),
    fee_set_at = case when v_fee is not null then now() end,
    slip_deadline = case when v_fee is not null then now() + make_interval(mins => v_timeout) end
  where id = v_order_id;

  insert into order_status_log (order_id, to_status, note) values (v_order_id, 'pending', 'Order placed');

  return query select v_order_no, v_token, v_order_id;
end $$;

-- Reject an order and give the stock back.
create or replace function public.reject_order(p_order_id uuid, p_reason text, p_by uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  select status into v_status from orders where id = p_order_id for update;
  if v_status is null then raise exception 'Order not found.'; end if;
  if v_status not in ('pending','slip_uploaded') then
    raise exception 'Only Pending or Slip Uploaded orders can be rejected.';
  end if;

  update product_variants pv set stock = pv.stock + s.q
    from (select variant_id, sum(qty) q from order_items
           where order_id = p_order_id and variant_id is not null group by variant_id) s
   where pv.id = s.variant_id;

  update products p set stock = p.stock + s.q
    from (select product_id, sum(qty) q from order_items
           where order_id = p_order_id and variant_id is null and product_id is not null group by product_id) s
   where p.id = s.product_id and p.has_variants = false;

  update orders set status = 'rejected', rejection_reason = p_reason, slip_deadline = null
   where id = p_order_id;
  insert into order_status_log (order_id, from_status, to_status, changed_by, note)
  values (p_order_id, v_status, 'rejected', p_by, p_reason);
end $$;

-- Auto-reject orders whose payment slip was not uploaded in time.
create or replace function public.expire_unpaid_orders()
returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id from orders
            where status = 'pending' and slip_deadline is not null and slip_deadline < now()
  loop
    perform reject_order(r.id, 'No payment slip uploaded in time', null);
    n := n + 1;
  end loop;
  return n;
end $$;

-- Change quantity of an order item before approval (0 = remove).
create or replace function public.adjust_order_item(p_item_id uuid, p_qty int, p_by uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_item record; v_order record; v_diff int; v_stock int; v_count int; v_sub numeric;
begin
  select * into v_item from order_items where id = p_item_id;
  if not found then raise exception 'Item not found.'; end if;
  select * into v_order from orders where id = v_item.order_id for update;
  if v_order.status not in ('pending','slip_uploaded') then
    raise exception 'Items can only be changed before the order is approved.';
  end if;
  if p_qty < 0 then raise exception 'Invalid quantity.'; end if;

  select count(*) into v_count from order_items where order_id = v_order.id;
  if p_qty = 0 and v_count <= 1 then
    raise exception 'This is the only item. Reject the order instead.';
  end if;

  v_diff := p_qty - v_item.qty;
  if v_item.variant_id is not null then
    select stock into v_stock from product_variants where id = v_item.variant_id for update;
    if v_diff > 0 and coalesce(v_stock, 0) < v_diff then raise exception 'Not enough stock.'; end if;
    update product_variants set stock = stock - v_diff where id = v_item.variant_id;
  elsif v_item.product_id is not null then
    select stock into v_stock from products where id = v_item.product_id for update;
    if v_diff > 0 and coalesce(v_stock, 0) < v_diff then raise exception 'Not enough stock.'; end if;
    update products set stock = stock - v_diff where id = v_item.product_id;
  end if;

  if p_qty = 0 then
    delete from order_items where id = p_item_id;
  else
    update order_items set qty = p_qty, line_total = unit_price * p_qty where id = p_item_id;
  end if;

  select coalesce(sum(line_total), 0) into v_sub from order_items where order_id = v_order.id;
  update orders set subtotal = v_sub, total = v_sub + coalesce(delivery_fee, 0) where id = v_order.id;

  insert into order_status_log (order_id, from_status, to_status, changed_by, note)
  values (v_order.id, v_order.status, v_order.status, p_by,
          format('Changed "%s" quantity from %s to %s', v_item.name_snapshot, v_item.qty, p_qty));
end $$;

revoke execute on function public.place_order(jsonb, text, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.reject_order(uuid, text, uuid) from public, anon, authenticated;
revoke execute on function public.expire_unpaid_orders() from public, anon, authenticated;
revoke execute on function public.adjust_order_item(uuid, int, uuid) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, text, jsonb, jsonb) to service_role;
grant execute on function public.reject_order(uuid, text, uuid) to service_role;
grant execute on function public.expire_unpaid_orders() to service_role;
grant execute on function public.adjust_order_item(uuid, int, uuid) to service_role;

-- Run the auto-reject every 5 minutes (needs the pg_cron extension).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('goshi-expire-unpaid', '*/5 * * * *', 'select public.expire_unpaid_orders()');
exception when others then
  raise notice 'pg_cron not available (%). The website also checks for expired orders itself.', sqlerrm;
end $$;

-- =====================================================================
-- Storage buckets
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 10485760, array['image/webp','image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;

-- =====================================================================
-- Default settings
-- =====================================================================
insert into public.settings (key, value) values
  ('delivery_fees', '{"doorstep": 5, "boat": 15}'),
  ('bank_accounts', '[{"bank": "Bank of Maldives (BML)", "name": "Hamid Rasheed", "number": "7703243837101", "currency": "MVR"}]'),
  ('slip_timeout_minutes', '60'),
  ('store', '{"phone": "", "whatsapp": "", "viber": "", "is_open": true, "min_order": 0, "address": "Hdh. Nellaidhoo, Maldives"}'),
  ('sms', '{
     "enabled": false,
     "sender": "Goshi MV",
     "templates": {
       "placed": "Goshi MV: Order {orderNo} received. Total MVR {total}. Pay to BML 7703243837101 (Hamid Rasheed) & upload slip: {link}",
       "placed_nationwide": "Goshi MV: Order {orderNo} received. We will SMS you the delivery charge to your island soon.",
       "fee_set": "Goshi MV: Delivery for {orderNo} is MVR {fee}. New total MVR {total}. Pay & upload slip: {link}",
       "approved": "Goshi MV: Payment confirmed for {orderNo}. We are preparing your order.",
       "rejected": "Goshi MV: Order {orderNo} was rejected: {reason}. Call us for help.",
       "out_for_delivery": "Goshi MV: Your order {orderNo} is on the way!",
       "delivered": "Goshi MV: Order {orderNo} delivered. Thank you for shopping with us!"
     }
   }')
on conflict (key) do nothing;

-- =====================================================================
-- Goshi Delivery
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

-- =====================================================================
-- Tulip (Temu ordering partner)
-- =====================================================================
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

-- =====================================================================
-- Donations (Support Goshi MV)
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
