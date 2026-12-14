-- Run after seed-schedule-demo.sql. Only use the two existing demo gyms.
-- supabase db query --linked --file scripts/seed-workspace-demo.sql
begin;
set local time zone 'Asia/Ho_Chi_Minh';

create temporary table courses on commit drop as
select s.subscription_id as course, s.assignment_id, s.member_id, s.pt_id,
       sub.facility_id, manager.id as manager_id, sub.created_at as booked,
       w, n, mon, s.starts_at as first_session, sub.package_id,
       make_date(2026,mon,1) as month_start
from generate_series(1,2) spaces(w)
cross join generate_series(1,10) members(n)
cross join generate_series(7,12) months(mon)
join auth.users m on m.email = format('jimfort.member%s.%s.seed@example.com',w,lpad(n::text,2,'0'))
join auth.users t on t.email = format('jimfort.pt%s%s.seed@example.com',w,1+(n-1)/5)
join auth.users manager on manager.email = format('jimfort.manager%s.seed@example.com',w)
join auth.users owner_account on owner_account.email = format('jimfort.owner%s.seed@example.com',w)
join public.membership_subscriptions sub on sub.member_id = m.id
  and sub.id = md5('jimfort:calendar:' || m.id || ':2026-' || lpad(mon::text,2,'0'))::uuid
join public.gym_facilities g on g.id=sub.facility_id and g.owner_id=owner_account.id
join public.facility_managers fm on fm.facility_id=g.id and fm.manager_id=manager.id
join public.membership_pt_sessions s on s.subscription_id=sub.id and s.pt_id=t.id
  and s.member_id=m.id and s.session_number=1;

do $$
begin
  if (select count(*) from courses) <> 120 or
     (select count(distinct member_id) from courses) <> 20 or
     (select count(distinct pt_id) from courses) <> 4 then
    raise exception 'Expected the six-month demo schedule for all 20 members';
  end if;
end $$;

-- Conversations are fixtures in demo threads only. No message API is invoked.
with topics(topic,question,reply,followup,answer) as (values
 (0,'Can we spend a little more time on my squat today?',
    'Yes, let’s start at the rack and check the setup together.',
    'Should I bring my flat shoes?', 'Yes, bring those along.'),
 (1,'Where are we meeting for the circuit?',
    'In the functional area, next to the sled track.',
    'Is the mat station nearby?', 'Right beside it. I’ll have a mat ready.'),
 (2,'Could we go over the rowing machine settings again?',
    'Of course. We’ll use the rower for the warm-up.',
    'Can I take a photo of the settings this time?', 'Good idea. I’ll also put them in your notes.'),
 (3,'I liked the dumbbell circuit. Can we repeat it?',
    'Yes, I saved that circuit in my notes.',
    'Can we track the rounds this time?', 'Definitely. We can compare them at the end.'),
 (4,'Is there time to review my weekly routine?',
    'Let’s look at it together at the start.',
    'I’ll bring my training log.', 'Perfect. Mark the days that felt rushed.'),
 (5,'Can we use the cable station today?',
    'Yes, I’ve included a cable row in the plan.',
    'Could you show me how to adjust the seat?', 'Sure, we’ll go through the setup together.'),
 (6,'Could we do a shorter warm-up and leave time for questions?',
    'I can set aside the last ten minutes for questions.',
    'Great, I have a few notes from last week.', 'Bring them along and we’ll work through them.'),
 (7,'I want to track how consistent my pace is.',
    'Let’s use the treadmill display to record your intervals.',
    'Should I bring my watch too?', 'Yes, we can compare the two readings.')
), messages as (
 select c.*, line, body, first_session - interval '55 minutes' + line * interval '3 minutes' as sent
 from courses c join topics on topic = (n + mon + w) % 8
 cross join lateral unnest(array[question,reply,followup,answer]) with ordinality as chat(body,line)
)
insert into public.pt_member_messages(id,member_id,pt_id,sender_id,body,created_at,read_at)
select md5('sample:chat:'||course||':'||line)::uuid,member_id,pt_id,
       case when line%2=1 then member_id else pt_id end,body,sent,sent+interval '1 minute'
from messages on conflict(id) do nothing;

insert into public.pt_member_messages(id,member_id,pt_id,sender_id,body,created_at)
select md5('sample:next:'||course)::uuid,member_id,pt_id,
       case when n%2=0 then member_id else pt_id end,
       case when n%2=0 then 'Are we still meeting at ' || to_char(next_at,'HH24:MI on Dy, Mon DD') || '?'
            else 'See you ' || to_char(next_at,'Dy, Mon DD at HH24:MI') || '. Let’s meet by the front desk.' end,
       timestamptz '2026-12-14 08:00+07' + n * interval '23 minutes'
from courses cross join lateral (
  select min(starts_at) next_at from public.membership_pt_sessions where subscription_id=course and starts_at >= '2026-12-15'
) upcoming where mon=12 and next_at is not null on conflict(id) do nothing;

-- Facility inbox. Keep open items and reviews with replies in both workspaces.
with topics(topic,subject,body,rating,reply) as (values
 (0,'Evening lockers','The lockers by the entrance fill up after six. Are there any more upstairs?',4,'There is a second row of lockers beside the upstairs changing room.'),
 (1,'Water refill station','The refill station near cardio was running slowly this morning.',3,'We replaced the filter and checked the water flow this afternoon.'),
 (2,'First visit','The front desk team took time to show me how to find each room. That made my first session easier.',5,'I’ll pass your note along to the front desk team. Thank you!'),
 (3,'Stretching space','Could we have a few more mats in the stretching area on busy days?',4,'We moved four spare mats to the shelf by the stretching area.'),
 (4,'Music volume','It was hard to hear my trainer near the speakers during the evening session.',3,'We adjusted the volume near the training stations. Let us know how it sounds next time.'),
 (5,'Clean changing rooms','The changing rooms were spotless even after the lunch rush.',5,'Thanks for noticing. I shared this with the midday cleaning crew.'),
 (6,'Weight labels','Some of the lighter dumbbells have worn labels. Could you mark them again?',4,'We’ve added fresh labels on the lower rack.'),
 (7,'Weekend hours','Could you post the weekend opening times near the entrance?',4,'The updated hours are now on the door and at reception.'),
 (8,'Bike availability','Is the air bike available for my next session?',3,'The bike is being checked. The front desk can help you find another station.'),
 (9,'Helpful coaching','My trainer explained the rowing setup clearly and left time for questions.',5,'Thank you for the kind words. I’ll share them with the coaching team.')
), reviews as (
 select c.*,subject,body,rating,reply,first_session + interval '2 hours' + n * interval '7 minutes' as sent,
    case when mon=12 and n%3=0 then 'open' when mon=12 and n%3=1 then 'in_review'
         when mon<10 then 'closed' else 'responded' end as state
 from courses c join topics on topic=(n+mon+w)%10
 where (mon+n)%2=0 or mon=12
), added as (
 insert into public.facility_feedbacks(id,facility_id,member_id,subject,message,rating,status,
     manager_response,responded_by_manager_id,responded_at,created_at,updated_at)
 select md5('sample:review:'||course)::uuid,facility_id,member_id,subject,body,rating,state,
   case when state in ('closed','responded') then reply end,
   case when state in ('closed','responded') then manager_id end,
   case when state in ('closed','responded') then sent+interval '3 hours' end,sent,sent
 from reviews on conflict(id) do nothing returning id
)
select count(*) as new_reviews from added;

-- The response trigger timestamps inserts at now(). Backdate only this run's
-- new replies, leaving replies edited in the app unchanged.
update public.facility_feedbacks f set responded_at=f.created_at+interval '3 hours'
from courses c where f.id=md5('sample:review:'||c.course)::uuid
  and f.responded_at=now() and f.xmin=pg_current_xact_id()::xid;

insert into public.pt_matching_profiles(facility_id,pt_id,specialties,levels,capacity,hours)
select distinct facility_id,pt_id,
  case when n<=5 then array['strength','muscle_gain','general_fitness']
       else array['endurance','mobility','beginner_coaching'] end,
  array['beginner','intermediate','advanced'],30,
  (select jsonb_agg(jsonb_build_object('day',d,'start_time','07:00','end_time','20:00')) from generate_series(1,6) d)
from courses on conflict do nothing;

insert into public.member_workout_plans(member_id,plan,updated_at)
select member_id,jsonb_build_object('source','Template','edited',false,
 'answers',jsonb_build_object('goal',(array['General fitness','Build strength','Improve stamina'])[1+n%3],
 'level',case when n%2=0 then 'Beginner' else 'Intermediate' end,
 'equipment','Full gym','minutes',30,'days',case extract(isodow from first_session)
   when 1 then array[1,4,6] when 2 then array[2,5,6] else array[0,3,6] end),
 'picks',jsonb_build_object('legs',case when n%2=0 then 'Chair squat' else 'Goblet squat' end,
 'upper','Seated cable row','core','Bird dog','cardio',case when n%2=0 then 'Brisk walk' else 'Stationary bike' end)),
 first_session + interval '2 hours' from courses where mon=12 on conflict do nothing;

-- Pending requests give each demo manager two new cases to match.
insert into public.membership_subscriptions(id,member_id,package_id,status,created_at,updated_at)
select md5('sample:request:'||course)::uuid,member_id,package_id,'pending_pt_setup',
 '2026-12-13 10:00+07','2026-12-13 10:00+07' from courses
where mon=12 and n in (2,7) on conflict(id) do nothing;

with targets as (
 select course as id,pt_id,n,booked as requested from courses
 union all
 select md5('sample:request:'||course)::uuid,pt_id,n,timestamptz '2026-12-13 10:00+07'
 from courses where mon=12 and n in (2,7)
)
insert into public.membership_pt_preferences(id,subscription_id,preferred_pt_id,sessions_per_week,
  training_goal,experience_level,notes,created_at,updated_at)
select md5('sample:preference:'||id)::uuid,id,pt_id,2,
 case when n<=5 then 'Build strength and improve lifting technique' else 'Improve stamina and mobility' end,
 case when n%2=0 then 'beginner' else 'intermediate' end,
 'I prefer the same time on both training days.',requested,requested
from targets on conflict do nothing;

insert into public.membership_pt_preference_time_slots(id,pt_preference_id,day_of_week,start_time,end_time,created_at)
select md5('sample:slot:'||p.id||':'||s.day_of_week)::uuid,p.id,s.day_of_week,s.start_time,s.end_time,p.created_at
from courses c join public.membership_pt_assignment_schedule_slots s on s.assignment_id=c.assignment_id
join public.membership_pt_preferences p on p.subscription_id in (c.course,md5('sample:request:'||c.course)::uuid)
 and p.id=md5('sample:preference:'||p.subscription_id)::uuid
on conflict do nothing;

-- Maintenance reports follow the existing equipment status, without changing inventory.
with issues(mon,equipment,prior,after_state,note) as (values
 (7,'Treadmill','active','maintenance','Belt tracking needs adjustment.'),
 (8,'Treadmill','maintenance','active','Belt centered and tested during the service visit.'),
 (9,'Rowing Machine','active','maintenance','Display intermittently loses the stroke count.'),
 (10,'Rowing Machine','maintenance','active','Display connection repaired and checked.'),
 (11,'Battle Ropes','active','broken','Frayed anchor loop. Removed the ropes from the training area.'),
 (12,'Air Bike','active','maintenance','Pedal noise reported during the morning equipment check.')
)
insert into public.equipment_issue_reports(id,facility_id,equipment_id,reported_by_manager_id,previous_status,new_status,issue,created_at)
select md5('sample:issue:'||course)::uuid,c.facility_id,e.id,c.manager_id,i.prior,i.after_state,i.note,
 c.month_start + interval '8 days 10 hours'
from courses c join issues i using(mon)
join public.gym_equipments e on e.facility_id=c.facility_id and e.name=i.equipment
where c.n=1 on conflict(id) do nothing;

-- Isolated sample sales for the demo owners' live reports. No payment processor.
insert into public.vouchers(id,facility_id,code,discount_type,percentage,status,starts_at,expires_at,max_redemptions,created_at)
select md5('sample:voucher:'||facility_id)::uuid,facility_id,'SEED'||w||'VISIT15','percentage',15,
 'active','2026-07-01','2027-01-01',50,'2026-07-01'
from courses where mon=7 and n=1 on conflict(id) do nothing;

do $sales$
declare
  sale record;
  new_id uuid;
begin
  for sale in
    select c.*, p.id monthly_package,p.price, c.month_start + n*interval '1 day' + interval '9 hours' as paid
    from courses c join public.membership_packages p on p.facility_id=c.facility_id
      and p.name='Seed Monthly Access' and not p.has_pt and p.duration_days=30
    where (n+mon)%2=0 and (n+mon+w)%7<>0
  loop
    insert into public.membership_subscriptions(id,member_id,package_id,status,created_at)
    values(md5('sample:access:'||sale.course)::uuid,sale.member_id,sale.monthly_package,'pending_payment',sale.paid-interval '10 minutes')
    on conflict(id) do nothing returning id into new_id;
    if new_id is null then continue; end if;

    if (sale.n + sale.mon)%4=0 then
      insert into public.voucher_redemptions(voucher_id,member_id,subscription_id,discount_amount,redeemed_at)
      values(md5('sample:voucher:'||sale.facility_id)::uuid,sale.member_id,new_id,round(sale.price*0.15,2),sale.paid-interval '5 minutes');
    end if;
    insert into public.membership_payments(subscription_id,member_id,amount,method,status,payer_name,paid_at,created_at,updated_at)
    select id,member_id,final_price,(array['cash','bank_transfer','e_wallet'])[1+sale.n%3],
      'paid','Demo member '||sale.w||'-'||sale.n,sale.paid,sale.paid,sale.paid
    from public.membership_subscriptions where id=new_id;
    update public.membership_subscriptions set status='expired' where id=new_id and expires_at<=now();
  end loop;
end $sales$;

select (select count(*) from courses) as courses,
 (select count(*) from public.pt_member_messages where member_id in (select member_id from courses)) as messages,
 (select count(*) from public.facility_feedbacks where facility_id in (select facility_id from courses) and created_at>='2026-07-01') as reviews,
 (select count(*) from public.membership_payments p join courses c on p.subscription_id=md5('sample:access:'||c.course)::uuid) as sales;
commit;
