-- =====================================================================
-- my-pay : ວັນເລີ່ມຕົ້ນເດືອນ (month start day / pay-cycle day)
-- Run once in Supabase Dashboard > SQL Editor.
-- 1 = calendar month (1st to last day, the default).
-- 25 = each "month" runs from the 25th to the 24th of the next month.
-- 29-31 are allowed; in shorter months the app uses that month's last day.
-- Existing RLS policy "own profile update" already limits each user to
-- their own row, so no new policy is needed.
-- =====================================================================
alter table public.profiles
  add column if not exists month_start smallint not null default 1
  check (month_start between 1 and 31);

-- reload the API schema cache so the new column is visible right away
notify pgrst, 'reload schema';
