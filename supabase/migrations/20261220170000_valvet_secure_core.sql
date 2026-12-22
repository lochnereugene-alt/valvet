-- VALVET secure core schema. Supabase is the sole application security authority.
-- No client-side wallet credits, payment verification, admin role edits, or AI secrets.

create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Valvet member' check (char_length(display_name) between 1 and 80),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  companion_key text not null check (char_length(companion_key) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index if not exists conversations_user_updated_idx
  on public.conversations (user_id, updated_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now(),
  foreign key (conversation_id, user_id)
    references public.conversations(id, user_id) on delete cascade
);
create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

create table if not exists public.coin_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_code text not null check (char_length(package_code) between 1 and 40),
  status text not null default 'pending' check (status in ('pending', 'under_review', 'paid', 'rejected', 'cancelled')),
  amount_zar integer,
  coins integer,
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((amount_zar is null or amount_zar > 0) and (coins is null or coins > 0))
);
create index if not exists coin_orders_user_created_idx
  on public.coin_orders (user_id, created_at desc);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.coin_orders(id),
  amount_coins bigint not null check (amount_coins <> 0),
  entry_type text not null check (entry_type in ('purchase', 'spend', 'refund', 'adjustment')),
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists wallet_transactions_user_created_idx
  on public.wallet_transactions (user_id, created_at desc);

-- Profile bootstrap. Function is kept outside exposed schemas and cannot be called by clients.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(left(new.raw_user_meta_data ->> 'display_name', 80), ''), 'Valvet member')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_valvet on auth.users;
create trigger on_auth_user_created_valvet
  after insert on auth.users
  for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.coin_orders enable row level security;
alter table public.wallet_transactions enable row level security;

revoke all on public.profiles, public.conversations, public.messages,
  public.coin_orders, public.wallet_transactions from anon, authenticated;

grant select on public.profiles, public.conversations, public.messages,
  public.coin_orders, public.wallet_transactions to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;
grant insert (user_id, companion_key) on public.conversations to authenticated;
grant update (updated_at) on public.conversations to authenticated;
grant insert (conversation_id, user_id, role, content) on public.messages to authenticated;
grant insert (user_id, package_code) on public.coin_orders to authenticated;

create policy "Profiles: read own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "Profiles: update own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Conversations: read own"
  on public.conversations for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Conversations: create own"
  on public.conversations for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Conversations: update own"
  on public.conversations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Messages: read own conversation"
  on public.messages for select to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );
create policy "Messages: users may only add their own user messages"
  on public.messages for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and role = 'user'
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

create policy "Coin orders: read own"
  on public.coin_orders for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Coin orders: create pending request only"
  on public.coin_orders for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'pending'
    and amount_zar is null
    and coins is null
    and provider_reference is null
  );

create policy "Wallet: read own ledger"
  on public.wallet_transactions for select to authenticated
  using ((select auth.uid()) = user_id);

-- No authenticated INSERT/UPDATE/DELETE grants or policies on wallet ledger.
-- Payment verification and ledger writes must be implemented in a trusted Edge Function.
