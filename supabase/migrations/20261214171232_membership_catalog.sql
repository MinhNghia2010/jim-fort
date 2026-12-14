begin;

-- One consistent snapshot for the catalog. Scope every relation to the same
-- set of facilities, even when a public offer is visible in another facility.
create function public.membership_catalog_data()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with locations as materialized (
    select f.id, f.name, f.created_at
    from public.gym_facilities f
    where ((select auth.jwt()->'app_metadata'->>'app_role') = 'owner'
           and f.owner_id = (select auth.uid()))
       or ((select auth.jwt()->'app_metadata'->>'app_role') = 'manager'
           and exists (select 1 from public.facility_managers m
                       where m.manager_id = (select auth.uid()) and m.facility_id = f.id))
  ), plans as materialized (
    select id, facility_id, name, description, price, has_pt, duration_days,
           session_count, status, release_date, end_date
    from public.membership_packages where facility_id in (select id from locations)
  ), registrations as materialized (
    select id, member_id, package_id, status, has_pt_snapshot, activated_at,
           starts_at, expires_at, cancelled_at, created_at
    from public.membership_subscriptions where package_id in (select id from plans)
  )
  select jsonb_build_object(
    'facilities', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name)
      order by created_at, id) from locations), '[]'),
    'packageRows', coalesce((select jsonb_agg(p order by price, id) from plans p), '[]'),
    'packageRoomRows', coalesce((select jsonb_agg(t) from (
      select package_id, room_id from public.membership_package_rooms
      where package_id in (select id from plans)
    ) t), '[]'),
    'rooms', coalesce((select jsonb_agg(t order by t.name, t.id) from (
      select id, facility_id, name from public.rooms where facility_id in (select id from locations)
    ) t), '[]'),
    'subscriptions', coalesce((select jsonb_agg(s) from registrations s), '[]'),
    'payments', coalesce((select jsonb_agg(t) from (
      select s.package_id, date_trunc('month', p.paid_at, 'Asia/Ho_Chi_Minh') as paid_at,
             sum(p.amount) as amount, count(*) as payment_count
      from public.membership_payments p
      join registrations s on s.id = p.subscription_id
      where p.status = 'paid' and p.paid_at is not null
      group by 1, 2
    ) t), '[]')
  );
$$;

revoke all on function public.membership_catalog_data() from public, anon;
grant execute on function public.membership_catalog_data() to authenticated;
commit;
