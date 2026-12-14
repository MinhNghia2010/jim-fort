begin;

create index if not exists payments_paid_time_id_idx
  on public.membership_payments (paid_at desc, id asc)
  include (amount, subscription_id, member_id, method)
  where status = 'paid' and paid_at is not null;

create index if not exists pt_sessions_subscription_future_idx
  on public.membership_pt_sessions (subscription_id, starts_at)
  where status in ('scheduled', 'rescheduled', 'missed');

-- The existing session integrity trigger requires an active parent. Run cleanup
-- under the same row lock, before the subscription status becomes cancelled.
create function private.cleanup_cancelled_plan() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if old.status = 'active' then
    update public.membership_pt_sessions
    set status = 'cancelled'
    where subscription_id = old.id and member_id = old.member_id
      and status in ('scheduled', 'rescheduled', 'missed')
      and starts_at >= coalesce(new.cancelled_at, statement_timestamp());
  end if;
  update public.membership_payments
  set status = 'cancelled'
  where subscription_id = old.id and status = 'pending';
  return new;
end;
$$;

create trigger cleanup_cancelled_plan
  before update of status on public.membership_subscriptions
  for each row when (new.status = 'cancelled' and old.status <> 'cancelled')
  execute function private.cleanup_cancelled_plan();

-- Aggregate in the dashboard's UTC month buckets. All reads use caller RLS.
create function public.owner_dashboard_data(window_start timestamptz, window_end timestamptz)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'paidPayments', coalesce((
      select jsonb_agg(t) from (
        select date_trunc('month', paid_at, 'UTC') as paid_at, sum(amount) as amount
        from public.membership_payments
        where status = 'paid' and paid_at >= window_start and paid_at < window_end
        group by 1
      ) t
    ), '[]'),
    'subscriptions', coalesce((
      select jsonb_agg(t) from (
        select id, member_id, package_id, status, activated_at, created_at
        from public.membership_subscriptions where status = 'active'
      ) t
    ), '[]'),
    'membershipPackages', coalesce((
      select jsonb_agg(t order by t.name, t.id) from (
        select id, name from public.membership_packages
      ) t
    ), '[]'),
    'equipmentRows', coalesce((
      select jsonb_agg(t) from (
        select room_id, status from public.gym_equipments
      ) t
    ), '[]'),
    'access', coalesce((
      select jsonb_agg(t) from (
        select package_id, room_id from public.membership_package_rooms
      ) t
    ), '[]'),
    'rooms', coalesce((
      select jsonb_agg(t) from (select id, name from public.rooms) t
    ), '[]')
  )
  where (select auth.jwt() -> 'app_metadata' ->> 'app_role') = 'owner';
$$;

revoke all on function public.owner_dashboard_data(timestamptz, timestamptz) from public, anon;
grant execute on function public.owner_dashboard_data(timestamptz, timestamptz) to authenticated;
commit;
