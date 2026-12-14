-- Keep synthetic payments out of membership accounting and its triggers.
create table if not exists public.revenue_demo_snapshots (
  as_of date primary key,
  payments jsonb not null check (jsonb_typeof(payments) = 'array')
);
alter table public.revenue_demo_snapshots enable row level security;
revoke all on public.revenue_demo_snapshots from public, anon, authenticated;
grant select on public.revenue_demo_snapshots to authenticated;
grant select, insert on public.revenue_demo_snapshots to service_role;
drop policy if exists revenue_demo_owner_read on public.revenue_demo_snapshots;
create policy revenue_demo_owner_read on public.revenue_demo_snapshots
  for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'app_role') = 'owner');
