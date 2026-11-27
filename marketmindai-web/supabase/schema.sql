-- MarketMindAI database schema. Run this whole file once in the Supabase SQL editor.

create extension if not exists "pgcrypto";

-- One profile row per signed-in user. Holds brand settings, plan and monthly usage.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  brand_name text not null default '' check (char_length(brand_name) <= 60),
  industry text not null default '' check (char_length(industry) <= 80),
  audience text not null default '' check (char_length(audience) <= 300),
  voice text not null default '' check (char_length(voice) <= 300),
  tone text not null default 'Friendly' check (tone in ('Friendly','Professional','Playful','Bold','Inspirational','Urgent')),
  plan text not null default 'free' check (plan in ('free','pro','business')),
  stripe_customer_id text unique,
  stripe_subscription_id text,
  usage_month text not null default '',
  usage_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  goal text not null default '' check (char_length(goal) <= 120),
  status text not null default 'draft' check (status in ('draft','active','paused','completed')),
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  platform text not null check (platform in ('Instagram','X','LinkedIn','Facebook')),
  text text not null check (char_length(text) between 1 and 2000),
  status text not null default 'draft' check (status in ('draft','scheduled','published')),
  scheduled_at timestamptz,
  engagement numeric(5,2) check (engagement between 0 and 100),
  created_at timestamptz not null default now()
);

create table public.emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid references public.campaigns(id) on delete set null,
  subject text not null default '' check (char_length(subject) <= 120),
  preheader text not null default '' check (char_length(preheader) <= 140),
  body text not null default '' check (char_length(body) <= 20000),
  status text not null default 'draft' check (status in ('draft','ready','sent')),
  sent_count integer not null default 0 check (sent_count >= 0),
  created_at timestamptz not null default now()
);

create index on public.campaigns (user_id);
create index on public.posts (user_id, created_at desc);
create index on public.posts (user_id, scheduled_at);
create index on public.emails (user_id, created_at desc);

-- Row level security: every person can only touch their own rows.
alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.posts enable row level security;
alter table public.emails enable row level security;

create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "own campaigns" on public.campaigns for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own posts" on public.posts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own emails" on public.emails for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- People may edit only their brand fields. Plan, billing ids and usage are written by the server only,
-- so nobody can upgrade themselves from the browser.
revoke update on public.profiles from anon, authenticated;
grant update (brand_name, industry, audience, voice, tone) on public.profiles to authenticated;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomically spend one generation. Returns the new count for this month, or -1 when the limit is reached.
-- p_limit below zero means unlimited.
create or replace function public.consume_generation(p_user uuid, p_limit integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  m text := to_char(now() at time zone 'utc', 'YYYY-MM');
  c integer;
begin
  update profiles
     set usage_count = case when usage_month = m then usage_count else 0 end,
         usage_month = m
   where id = p_user;
  update profiles
     set usage_count = usage_count + 1
   where id = p_user and (p_limit < 0 or usage_count < p_limit)
   returning usage_count into c;
  if c is null then return -1; end if;
  return c;
end $$;

create or replace function public.refund_generation(p_user uuid)
returns void language sql security definer set search_path = public as $$
  update profiles set usage_count = greatest(usage_count - 1, 0) where id = p_user;
$$;

-- Only the server (service role) may call these two.
revoke all on function public.consume_generation(uuid, integer) from public, anon, authenticated;
revoke all on function public.refund_generation(uuid) from public, anon, authenticated;
grant execute on function public.consume_generation(uuid, integer) to service_role;
grant execute on function public.refund_generation(uuid) to service_role;
