-- Run this once in Supabase > SQL Editor if schema.sql was already run before
-- this GRANT block was added. Safe to run more than once.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.categories, public.transactions to authenticated;
revoke all on public.profiles, public.categories, public.transactions from anon;
