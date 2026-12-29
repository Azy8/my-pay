-- =====================================================================
-- my-pay : ສິ່ງທີ່ຕ້ອງເຮັດ (daily checklist / habits)
-- Run once in Supabase Dashboard > SQL Editor (same project as the app).
-- Separate from money data. Every row belongs to one user and is
-- protected by Row Level Security (RLS): users only see their own rows.
-- =====================================================================

-- ---------- habits: what to do, on which weekdays ----------
create table if not exists public.habits (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 60),
  -- weekdays as bits: Sunday = 1, Monday = 2, Tuesday = 4 ... Saturday = 64.
  -- 127 = every day.
  days       smallint not null default 127 check (days between 1 and 127),
  -- optional reminder time (local time of the user's device)
  remind_at  time,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists habits_user_idx on public.habits(user_id);

-- ---------- habit_logs: one row = "done on this day" ----------
create table if not exists public.habit_logs (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  habit_id  uuid not null references public.habits(id) on delete cascade,
  day       date not null,
  done_at   timestamptz not null default now(),
  unique (habit_id, day)
);
create index if not exists habit_logs_user_day_idx on public.habit_logs(user_id, day desc);

-- ---------- privileges: logged-in users only, never anon ----------
grant select, insert, update, delete on public.habits, public.habit_logs to authenticated;
revoke all on public.habits, public.habit_logs from anon;

-- ---------- RLS ----------
alter table public.habits     enable row level security;
alter table public.habit_logs enable row level security;

drop policy if exists "own habits" on public.habits;
create policy "own habits" on public.habits for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own habit logs" on public.habit_logs;
create policy "own habit logs" on public.habit_logs for all to authenticated
  using (user_id = auth.uid())
  -- a log may only point at one of the user's own habits
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = auth.uid())
  );

notify pgrst, 'reload schema';
