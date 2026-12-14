-- Six months of sample PT calendars for the two Jim Fort seed workspaces.
-- Run with supabase db query --linked --file scripts/seed-schedule-demo.sql
-- Each package is fully discounted. Only newly created demo rows are updated.
begin;
set local time zone 'Asia/Ho_Chi_Minh';

do $seed$
declare
  pair record;
  first_day date;
  sub uuid;
  assignment uuid;
  booked timestamptz;
  slot time;
  weekday int;
  pair_count int := 0;
begin
  for pair in
    select m.id member_id, t.id pt_id, p.id package_id, p.price, n
    from generate_series(1,2) as spaces(w)
    cross join generate_series(1,10) as members(n)
    join auth.users m on m.email = format('jimfort.member%s.%s.seed@example.com', w, lpad(n::text,2,'0'))
    join auth.users t on t.email = format('jimfort.pt%s%s.seed@example.com', w, 1 + (n-1)/5)
    join public.facility_pts f on f.pt_id = t.id
    join public.membership_packages p on p.facility_id = f.facility_id
      and p.name = 'Seed PT 8 Sessions' and p.has_pt and p.session_count = 8 and p.status = 'active'
  loop
    pair_count := pair_count + 1;
    slot := (array[time '07:00', '09:00','14:00','17:00','19:00'])[1+(pair.n-1)%5];
    for first_day in select generate_series(date '2026-07-01', date '2026-12-01', interval '1 month')::date
    loop
      sub := md5('jimfort:calendar:' || pair.member_id || ':' || to_char(first_day,'YYYY-MM'))::uuid;
      if exists (select 1 from public.membership_subscriptions where id = sub) then
        continue;
      end if;
      booked := first_day - interval '12 hours';
      weekday := 1 + (pair.n + extract(month from first_day)::int) % 3;
      insert into public.membership_subscriptions
        (id, member_id, package_id, status, discount_amount, created_at)
      values (sub, pair.member_id, pair.package_id, 'pending_pt_setup', pair.price, booked);

      insert into public.membership_pt_assignments
        (subscription_id, pt_id, schedule_starts_on, schedule_note, assigned_at, created_at)
      values (sub, pair.pt_id, first_day, 'Demo calendar · twice weekly', booked, booked)
      returning id into assignment;

      insert into public.membership_pt_assignment_schedule_slots
        (assignment_id, day_of_week, start_time, end_time, created_at)
      values (assignment, weekday, slot, slot + interval '1 hour', booked),
             (assignment, weekday+3, slot, slot + interval '1 hour', booked);
      update public.membership_pt_assignments
      set status = 'accepted', member_decided_at = booked + interval '1 hour'
      where id = assignment;

      -- Normal activation generates all eight sessions for the selected weekdays.
      insert into public.membership_payments
        (subscription_id, member_id, amount, method, status, paid_at, created_at)
      values (sub, pair.member_id, 0, 'other', 'paid', booked + interval '2 hours', booked + interval '2 hours');

      if (select count(*) from public.membership_pt_sessions
          where subscription_id = sub and starts_at >= first_day
            and starts_at < first_day + interval '1 month') <> 8 then
        raise exception 'Unexpected schedule for %', sub;
      end if;

      update public.membership_pt_sessions
      set created_at = booked + interval '2 hours',
          status = case
            when ends_at > now() then 'scheduled'
            when (session_number + pair.n + extract(month from first_day)::int) % 11 = 0 then 'missed'
            else 'completed' end
      where subscription_id = sub;

      update public.pt_schedule_notifications n
      set created_at = booked + interval '2 hours', read_at = booked + interval '3 hours'
      from public.membership_pt_sessions s
      where s.subscription_id = sub and n.session_id = s.id;

      insert into public.pt_session_feedbacks
        (session_id, feedback, rating, next_steps, status, sent_at, member_read_at, created_at)
      select id,
        (array['Steady pace through the full circuit.', 'Good control on the final set.',
               'More consistent squat depth today.', 'Smooth transitions between exercises.',
               'Strong balance on single-leg work.', 'Even tempo on the rowing intervals.',
               'Good posture throughout the core circuit.', 'Consistent effort across all rounds.'])[session_number],
        3 + (pair.n + session_number) % 3,
        (array['Repeat the circuit at the same pace.', 'Keep the same tempo next time.',
               'Review technique before the next set.'])[1 + session_number % 3],
        'read', ends_at + interval '10 minutes', ends_at + interval '30 minutes', ends_at + interval '10 minutes'
      from public.membership_pt_sessions
      where subscription_id = sub and status = 'completed' and ends_at < now() - interval '30 minutes'
        and (session_number + pair.n) % 5 <> 0;

      if first_day + interval '1 month' <= now() then
        update public.membership_subscriptions
        set status = 'expired', expires_at = first_day + interval '1 month'
        where id = sub;
      end if;
    end loop;
  end loop;
  if pair_count <> 20 then
    raise exception 'Expected 20 demo member/trainer pairs, found %', pair_count;
  end if;
end;
$seed$;

select to_char(s.starts_at, 'YYYY-MM') as month, count(*) as sessions,
  count(distinct s.member_id) as members, count(distinct s.pt_id) as trainers,
  count(*) filter (where s.status = 'completed') as completed,
  count(*) filter (where s.status = 'scheduled') as scheduled,
  count(*) filter (where s.status = 'missed') as missed, count(f.id) as feedback
from public.membership_pt_sessions s
left join public.pt_session_feedbacks f on f.session_id = s.id
where s.subscription_id = md5('jimfort:calendar:' || s.member_id || ':' || to_char(s.starts_at,'YYYY-MM'))::uuid
group by 1 order by 1;
commit;
