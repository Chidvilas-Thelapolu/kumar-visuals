-- Run in Supabase > SQL Editor. Safe to re-run.
create table if not exists products(
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, price_inr int not null,
  kind text default 'file',              -- 'file' (stored privately) or 'link'
  file_path text, link_url text,
  created_at timestamptz default now());
create table if not exists orders(
  razorpay_order_id text primary key,
  user_id uuid not null, user_email text, product_ids uuid[] not null, amount int not null,
  status text not null default 'created',  -- created | paid | failed | amount_mismatch
  payment_id text,                          -- the captured Razorpay payment
  created_at timestamptz default now(), paid_at timestamptz);
create table if not exists purchases(
  user_id uuid not null, product_id uuid not null, order_id text,
  primary key(user_id, product_id));
create table if not exists payment_events(   -- audit log of every webhook/verify/sync event
  id bigserial primary key, razorpay_order_id text, payment_id text,
  source text, event text, created_at timestamptz default now());
alter table products enable row level security;
alter table orders enable row level security;
alter table purchases enable row level security;
alter table payment_events enable row level security;
alter table products add column if not exists compare_at_inr int;  -- optional 'was' price shown struck through
create index if not exists orders_user_idx on orders(user_id, created_at desc);
-- No policies on purpose: only the server (service role key) reads/writes these.
-- Storage: create bucket "files" and keep it PRIVATE (never public).
