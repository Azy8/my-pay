-- =====================================================================
-- Fix: signed-in users cannot read/add data.
-- Run the whole file in Supabase > SQL Editor. Safe to run many times.
-- =====================================================================

-- 1) Table privileges for signed-in users (rows are still limited by RLS)
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.categories, public.transactions to authenticated;
revoke all on public.profiles, public.categories, public.transactions from anon;

-- 2) Profiles for users created before the trigger existed
insert into public.profiles (id, phone)
select u.id, coalesce(u.phone, split_part(u.email, '@', 1), '')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- 3) Default categories for users that have none
insert into public.categories (user_id, name, type, sort)
select u.id, c.name, c.type, c.sort
from auth.users u
cross join (values
  ('ເງິນເດືອນ','inc',1), ('ໄດ້ເງິນພິເສດ','inc',2), ('ຄົນໂອນໃຫ້','inc',3), ('ອື່ນໆ','inc',99),
  ('ອາຫານ','exp',1), ('ເດີນທາງ','exp',2), ('ຄ່າເຮືອນ','exp',3), ('ຊື້ເຄື່ອງ','exp',4),
  ('ບັນເທີງ','exp',5), ('ອື່ນໆ','exp',99)
) as c(name, type, sort)
where not exists (select 1 from public.categories x where x.user_id = u.id)
on conflict do nothing;

-- 4) Make the API pick up the changes now
notify pgrst, 'reload schema';

-- 5) Check: every user should have has_profile = true and categories = 10
select u.email,
       exists (select 1 from public.profiles p where p.id = u.id) as has_profile,
       (select count(*) from public.categories c where c.user_id = u.id) as categories,
       has_table_privilege('authenticated', 'public.transactions', 'INSERT') as can_insert
from auth.users u
order by u.created_at;
