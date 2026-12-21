-- =====================================================================
-- Keep-alive for the Supabase free plan (projects pause after 7 days idle).
-- Run once in Supabase > SQL Editor. Safe to run more than once.
--
-- A GitHub Action (.github/workflows/keep-alive.yml) calls this every
-- 3 days with the public anon key. The function only returns the time:
-- it reads and changes no user data.
-- =====================================================================
create or replace function public.keep_alive()
returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$
  select now();
$$;

revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;

notify pgrst, 'reload schema';
