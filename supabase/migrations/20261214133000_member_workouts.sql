begin;
-- One private, replaceable weekly routine. No PT appointments are created.
create table public.member_workout_plans (
  member_id uuid primary key references public.users(id) on delete cascade,
  plan jsonb not null check (jsonb_typeof(plan)='object' and octet_length(plan::text)<=8192),
  updated_at timestamptz not null default now()
);
alter table public.member_workout_plans enable row level security;
revoke all on public.member_workout_plans from public, anon, authenticated;
grant select, insert, update on public.member_workout_plans to authenticated;
create policy member_private_plan on public.member_workout_plans for all to authenticated
  using (member_id=(select auth.uid()) and (select auth.jwt()->'app_metadata'->>'app_role')='member')
  with check (member_id=(select auth.uid()) and (select auth.jwt()->'app_metadata'->>'app_role')='member');

create table private.workout_limits (
  actor uuid primary key references public.users(id) on delete cascade,
  started_at timestamptz not null, hits integer not null
);
revoke all on private.workout_limits from public,anon,authenticated;
create function public.claim_workout_generation() returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if (auth.jwt()->'app_metadata'->>'app_role') is distinct from 'member'
     or not exists (select 1 from public.users u join public.accounts a on a.id=u.account_id
                    where u.id=auth.uid() and u.role='member' and a.status='active')
  then return false; end if;
  insert into private.workout_limits as l values(auth.uid(),now(),1)
  on conflict (actor) do update set
    started_at=case when l.started_at<=now()-interval '1 minute' then now() else l.started_at end,
    hits=case when l.started_at<=now()-interval '1 minute' then 1 else l.hits+1 end
  where l.hits<6 or l.started_at<=now()-interval '1 minute';
  return found;
end $$;
revoke all on function public.claim_workout_generation() from public,anon,authenticated;
grant execute on function public.claim_workout_generation() to authenticated;
commit;
