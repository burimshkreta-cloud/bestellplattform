-- Core schema for the multi-tenant ordering platform.
-- Money is always stored as integer cents.

create extension if not exists pgcrypto;

create type public.member_role as enum ('owner','manager','staff','kitchen','driver');
create type public.station as enum ('grill','pizza','kitchen','counter');
create type public.fulfillment as enum ('pickup','delivery','dine_in');
create type public.order_source as enum ('online','counter','phone');
create type public.order_status as enum ('awaiting_payment','received','accepted','ready','out_for_delivery','completed','rejected','cancelled');
create type public.payment_method as enum ('cash','card_on_site','online');
create type public.payment_status as enum ('open','pending','paid','refund_due','refunded');
create type public.modifier_kind as enum ('single','multi','remove');

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- Restaurants (tenants) ------------------------------------------------------
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{1,40}[a-z0-9])$'),
  name text not null,
  legal_name text,
  street text, zip text, city text,
  phone text, email text,
  timezone text not null default 'Europe/Berlin',
  logo_url text,
  brand_color text not null default '#9bbd2a',
  custom_domain text unique,
  impressum text,
  privacy text,
  accepting_orders boolean not null default true,
  pause_until timestamptz,
  pause_reason text,
  auto_reject_minutes int not null default 8 check (auto_reject_minutes between 2 and 60),
  pickup_minutes int[] not null default '{15,20,30}',
  delivery_minutes int[] not null default '{30,45,60}',
  last_order_buffer_minutes int not null default 10,
  kitchen_lead_minutes int not null default 30,
  pickup_enabled boolean not null default true,
  delivery_enabled boolean not null default true,
  dine_in_enabled boolean not null default true,
  pay_cash boolean not null default true,
  pay_card_on_site boolean not null default true,
  pay_online boolean not null default false,
  stripe_account_id text,
  stripe_charges_enabled boolean not null default false,
  status text not null default 'trial' check (status in ('trial','active','past_due','suspended')),
  trial_ends_at timestamptz not null default now() + interval '14 days',
  setup_complete boolean not null default false,
  display_token text not null default encode(extensions.gen_random_bytes(16),'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger restaurants_updated before update on public.restaurants for each row execute function public.set_updated_at();

create table public.platform_admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  role public.member_role not null,
  display_name text,
  created_at timestamptz not null default now(),
  unique (user_id, restaurant_id)
);
create index on public.memberships (restaurant_id);

-- Opening hours, closures, delivery zones -----------------------------------
create table public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  kind text not null check (kind in ('pickup','delivery')),
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  opens time not null,
  closes time not null,
  check (closes > opens)
);
create index on public.opening_hours (restaurant_id);

create table public.closures (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  date date not null,
  reason text,
  open_override boolean not null default false, -- true = open on a normal rest day (e.g. public holiday)
  unique (restaurant_id, date)
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name text not null,
  zip_codes text[] not null default '{}',
  min_order_cents int not null default 0 check (min_order_cents >= 0),
  fee_cents int not null default 0 check (fee_cents >= 0),
  extra_minutes int not null default 0,
  active boolean not null default true,
  sort int not null default 0
);
create index on public.delivery_zones (restaurant_id);

-- Menu ------------------------------------------------------------------------
create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name text not null,
  description text,
  station public.station not null default 'kitchen',
  counts_toward_minimum boolean not null default true,
  active boolean not null default true,
  sort int not null default 0
);
create index on public.menu_categories (restaurant_id);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  category_id uuid not null references public.menu_categories on delete cascade,
  number text not null,
  name text not null,
  description text,
  price_cents int not null check (price_cents >= 0),
  image_url text,
  allergens text[] not null default '{}',
  additives text[] not null default '{}',
  station public.station,
  available_for public.fulfillment[] not null default '{pickup,delivery,dine_in}',
  is_available boolean not null default true,
  active boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now(),
  unique (restaurant_id, number)
);
create index on public.menu_items (restaurant_id, category_id);
create trigger menu_items_updated before update on public.menu_items for each row execute function public.set_updated_at();

create table public.modifier_groups (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name text not null,
  internal_name text, -- to tell apart groups with the same visible name
  kind public.modifier_kind not null default 'multi',
  min_select int not null default 0,
  max_select int,
  free_selections int not null default 0,
  sort int not null default 0
);
create index on public.modifier_groups (restaurant_id);

create table public.modifier_options (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  group_id uuid not null references public.modifier_groups on delete cascade,
  name text not null,
  price_cents int not null default 0 check (price_cents >= 0),
  is_default boolean not null default false,
  is_available boolean not null default true,
  sort int not null default 0
);
create index on public.modifier_options (group_id);

create table public.item_modifier_groups (
  item_id uuid not null references public.menu_items on delete cascade,
  group_id uuid not null references public.modifier_groups on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  sort int not null default 0,
  primary key (item_id, group_id)
);
create index on public.item_modifier_groups (restaurant_id);

-- Customers -------------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  phone text not null,
  name text,
  email text,
  last_street text, last_zip text, last_city text,
  last_zone_id uuid references public.delivery_zones on delete set null,
  order_count int not null default 0,
  last_order_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  unique (restaurant_id, phone)
);

-- Orders ----------------------------------------------------------------------
create table public.order_counters (
  restaurant_id uuid not null references public.restaurants on delete cascade,
  day date not null,
  last int not null default 0,
  primary key (restaurant_id, day)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  number int not null,
  business_day date not null,
  source public.order_source not null,
  fulfillment public.fulfillment not null,
  status public.order_status not null,
  scheduled_for timestamptz,
  promised_at timestamptz,
  received_at timestamptz,
  accepted_at timestamptz,
  ready_at timestamptz,
  out_for_delivery_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  customer_id uuid references public.customers on delete set null,
  customer_name text,
  customer_phone text,
  customer_email text,
  delivery_street text, delivery_zip text, delivery_city text,
  zone_id uuid references public.delivery_zones on delete set null,
  note text,
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'open',
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  subtotal_cents int not null,
  delivery_fee_cents int not null default 0,
  total_cents int not null,
  driver_id uuid references public.memberships on delete set null,
  tracking_token text not null unique default encode(extensions.gen_random_bytes(18),'hex'),
  idempotency_key text unique,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, business_day, number)
);
create index orders_open_idx on public.orders (restaurant_id, status, created_at);
create index orders_day_idx on public.orders (restaurant_id, business_day);
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  menu_item_id uuid references public.menu_items on delete set null,
  number text not null,
  name text not null,
  category_name text,
  counts_toward_minimum boolean not null default true,
  unit_price_cents int not null,
  quantity int not null check (quantity between 1 and 99),
  station public.station not null,
  note text,
  modifiers jsonb not null default '[]', -- [{group, option, kind, price_cents}]
  done_at timestamptz,
  sort int not null default 0
);
create index on public.order_items (order_id);
create index on public.order_items (restaurant_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  actor uuid references auth.users on delete set null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.order_events (order_id);

-- Driver live positions ---------------------------------------------------------
create table public.driver_positions (
  user_id uuid not null references auth.users on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy double precision,
  heading double precision,
  updated_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

-- Billing, audit, infra ---------------------------------------------------------
create table public.subscriptions (
  restaurant_id uuid primary key references public.restaurants on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  price_id text,
  status text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  restaurant_id uuid references public.restaurants on delete cascade,
  actor uuid references auth.users on delete set null,
  action text not null,
  entity text,
  entity_id text,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.audit_log (restaurant_id, created_at desc);

create table public.stripe_events (
  id text primary key,
  type text,
  created_at timestamptz not null default now()
);

create table public.rate_hits (
  key text not null,
  at timestamptz not null default now()
);
create index on public.rate_hits (key, at);
