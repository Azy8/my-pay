-- =====================================================================
-- my-pay : ຈົດລາຍຮັບ-ລາຍຈ່າຍ
-- Run this whole file once in Supabase Dashboard > SQL Editor.
-- Every table is protected by Row Level Security (RLS): each user can
-- only read/write their own rows.
-- =====================================================================

-- ---------- profiles (1 row per auth user) ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null default '',
  phone         text not null default '',
  accent        text not null default '#3D6A9E'
                check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  monthly_budget bigint not null default 0 check (monthly_budget >= 0),
  budget_alert  boolean not null default true,
  -- day the budget month starts (1 = calendar month); see month-start.sql
  month_start   smallint not null default 1 check (month_start between 1 and 31),
  created_at    timestamptz not null default now()
);

-- ---------- categories ----------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  type       text not null check (type in ('exp','inc')),
  sort       int  not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, type, name)
);
create index if not exists categories_user_idx on public.categories(user_id);

-- ---------- transactions ----------
create table if not exists public.transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type         text not null check (type in ('exp','inc')),
  amount       bigint not null check (amount > 0 and amount < 1000000000000),
  category_id  uuid references public.categories(id) on delete set null,
  occurred_at  timestamptz not null default now(),
  pay_method   text not null default 'cash' check (pay_method in ('cash','transfer')),
  note         text not null default '' check (char_length(note) <= 200),
  created_at   timestamptz not null default now()
);
create index if not exists transactions_user_date_idx on public.transactions(user_id, occurred_at desc);

-- ---------- Table privileges ----------
-- Newer Supabase projects do not auto-grant new tables to the API roles.
-- Signed-in users get access (rows are still limited by RLS below); anon gets nothing.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.categories, public.transactions to authenticated;
revoke all on public.profiles, public.categories, public.transactions from anon;

-- ---------- Row Level Security ----------
alter table public.profiles     enable row level security;
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "own profile select" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile select" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "own categories" on public.categories;
create policy "own categories" on public.categories for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own transactions" on public.transactions;
create policy "own transactions" on public.transactions for all to authenticated
  using (user_id = auth.uid()) with check (
    user_id = auth.uid()
    -- a category must also belong to the same user
    and (category_id is null or exists (
      select 1 from public.categories c where c.id = category_id and c.user_id = auth.uid()))
  );

-- ---------- new user => profile + default categories ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', ''),
    coalesce(new.phone, split_part(new.email, '@', 1), '')
  )
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, type, sort) values
    (new.id, 'ເງິນເດືອນ',    'inc', 1),
    (new.id, 'ໄດ້ເງິນພິເສດ', 'inc', 2),
    (new.id, 'ຄົນໂອນໃຫ້',    'inc', 3),
    (new.id, 'ອື່ນໆ',        'inc', 99),
    (new.id, 'ອາຫານ',       'exp', 1),
    (new.id, 'ເດີນທາງ',      'exp', 2),
    (new.id, 'ຄ່າເຮືອນ',      'exp', 3),
    (new.id, 'ຊື້ເຄື່ອງ',      'exp', 4),
    (new.id, 'ບັນເທີງ',       'exp', 5),
    (new.id, 'ອື່ນໆ',        'exp', 99)
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Back-fill users that were created before this script ran
insert into public.profiles (id, phone)
select u.id, coalesce(u.phone, split_part(u.email, '@', 1), '')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

