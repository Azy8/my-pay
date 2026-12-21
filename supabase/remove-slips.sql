-- =====================================================================
-- Remove the slip feature from an EXISTING database.
-- Run once in Supabase > SQL Editor, AFTER the new app version is running
-- (the new app no longer reads these columns). Safe to run more than once.
-- WARNING: this permanently drops slip data (file paths). Cannot be undone.
-- =====================================================================

-- 1) Re-create the transactions policy without the slip_path check
drop policy if exists "own transactions" on public.transactions;
create policy "own transactions" on public.transactions for all to authenticated
  using (user_id = auth.uid()) with check (
    user_id = auth.uid()
    and (category_id is null or exists (
      select 1 from public.categories c where c.id = category_id and c.user_id = auth.uid()))
  );

-- 2) Drop slip columns
alter table public.transactions
  drop column if exists slip_path,
  drop column if exists slip_uploaded_at;
alter table public.profiles
  drop column if exists slip_reminder;

-- 3) Remove storage access rules for the slips bucket
drop policy if exists "slips own read"   on storage.objects;
drop policy if exists "slips own insert" on storage.objects;
drop policy if exists "slips own update" on storage.objects;
drop policy if exists "slips own delete" on storage.objects;

notify pgrst, 'reload schema';

-- 4) The image files themselves: Supabase does not allow deleting them with SQL.
--    Go to Storage > slips > select all > Delete, then delete the "slips" bucket.
