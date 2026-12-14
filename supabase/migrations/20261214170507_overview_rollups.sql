begin;

-- Keep each dashboard's related reads in one snapshot under the caller's RLS.
create function public.manager_dashboard_data(window_start timestamptz, window_end timestamptz)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'subscriptions', coalesce((
      select jsonb_agg(t order by t.created_at desc, t.id) from (
        select s.id, s.member_id, s.package_id, s.status, s.final_price,
               s.activated_at, s.created_at,
               jsonb_build_object('full_name', u.full_name, 'phone', u.phone) as users,
               jsonb_build_object('name', p.name) as membership_packages
        from public.membership_subscriptions s
        left join public.users u on u.id = s.member_id
        left join public.membership_packages p on p.id = s.package_id
      ) t
    ), '[]'),
    'payments', coalesce((
      select jsonb_agg(t) from (
        select date_trunc('month', coalesce(paid_at, created_at), 'UTC') as paid_at,
               sum(amount) as amount, 'paid' as status
        from public.membership_payments
        where status = 'paid' and coalesce(paid_at, created_at) >= window_start
          and coalesce(paid_at, created_at) < window_end
        group by 1
      ) t
    ), '[]'),
    'equipments', coalesce((select jsonb_agg(t) from
      (select id, name, status from public.gym_equipments) t), '[]'),
    'staffs', coalesce((select jsonb_agg(t) from
      (select id, status, role from public.staffs) t), '[]'),
    'pts', coalesce((select jsonb_agg(t) from
      (select distinct pt_id from public.facility_pts) t), '[]'),
    'facilityCount', (select count(*) from public.gym_facilities),
    'roomCount', (select count(*) from public.rooms r
      join public.gym_facilities f on f.id = r.facility_id),
    'unansweredFeedbacks', coalesce((
      select jsonb_agg(t order by t.created_at desc, t.id) from (
        select f.id, f.subject, f.status, f.rating, f.manager_response, f.created_at,
               jsonb_build_object('full_name', u.full_name) as member
        from public.facility_feedbacks f
        left join public.users u on u.id = f.member_id
        where f.manager_response is null or f.status in ('open','in_review')
      ) t
    ), '[]')
  ) where (select auth.jwt() -> 'app_metadata' ->> 'app_role') = 'manager';
$$;

create function public.member_dashboard_data()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'subscriptions', coalesce((
      select jsonb_agg(t order by t.created_at desc, t.id) from (
        select s.id, s.status, s.final_price, s.created_at,
               jsonb_build_object('name', p.name) as membership_packages
        from public.membership_subscriptions s
        left join public.membership_packages p on p.id = s.package_id
        where s.member_id = (select auth.uid())
      ) t
    ), '[]'),
    'sessions', coalesce((
      select jsonb_agg(t order by t.starts_at, t.id) from (
        select s.id, s.starts_at, s.ends_at, s.status,
               jsonb_build_object('full_name', u.full_name) as users
        from public.membership_pt_sessions s
        left join public.users u on u.id = s.pt_id
        where s.member_id = (select auth.uid()) and s.starts_at >= now()
          and s.status in ('scheduled','rescheduled','missed')
        order by s.starts_at, s.id limit 3
      ) t
    ), '[]'),
    'payments', coalesce((
      select jsonb_agg(t) from (
        select date_trunc('month', coalesce(paid_at, created_at), 'Asia/Ho_Chi_Minh') as paid_at,
               sum(amount) as amount
        from public.membership_payments
        where member_id = (select auth.uid()) and status = 'paid'
        group by 1
      ) t
    ), '[]'),
    'feedback', coalesce((
      select jsonb_agg(t) from (
        select date_trunc('month', created_at, 'Asia/Ho_Chi_Minh') as created_at,
               count(*) as count
        from public.facility_feedbacks where member_id = (select auth.uid())
        group by 1
      ) t
    ), '[]')
  ) where (select auth.jwt() -> 'app_metadata' ->> 'app_role') = 'member';
$$;

revoke all on function public.manager_dashboard_data(timestamptz,timestamptz), public.member_dashboard_data() from public, anon;
grant execute on function public.manager_dashboard_data(timestamptz,timestamptz), public.member_dashboard_data() to authenticated;
commit;
