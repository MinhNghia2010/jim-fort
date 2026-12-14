begin;

create table public.pt_matching_profiles (
 facility_id uuid not null,
 pt_id uuid not null,
 primary key (facility_id,pt_id),
 foreign key (facility_id,pt_id) references public.facility_pts on delete cascade,
 specialties text[] not null default '{}' check (specialties <@ array['strength','muscle_gain','weight_management','endurance','mobility','general_fitness','beginner_coaching']),
 levels text[] not null default '{}' check (levels <@ array['beginner','intermediate','advanced']),
 gender text check (gender in ('male','female')),
 capacity int check (capacity between 1 and 168),
 hours jsonb not null default '[]' check (jsonb_typeof(hours)='array' and jsonb_array_length(hours)<=7)
);
alter table public.pt_matching_profiles enable row level security;
revoke all on public.pt_matching_profiles from public, anon, authenticated;
grant select,insert,update on public.pt_matching_profiles to authenticated;
create policy manage_matching_profiles on public.pt_matching_profiles for all to authenticated
 using ((select auth.jwt()->'app_metadata'->>'app_role')='manager' and private.is_current_user_facility_manager(facility_id))
 with check ((select auth.jwt()->'app_metadata'->>'app_role')='manager' and private.is_current_user_facility_manager(facility_id));

create function private.validate_pt_hours() returns trigger language plpgsql set search_path='' as $$
begin
 if exists (select 1 from jsonb_to_recordset(new.hours) h(day int, start_time text,end_time text)
   where day is null or day not between 0 and 6 or start_time is null or end_time is null
    or start_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or end_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    or end_time<=start_time) then raise exception 'Invalid trainer hours'; end if;
 return new;
end $$;
create trigger validate_pt_hours before insert or update on public.pt_matching_profiles
 for each row execute function private.validate_pt_hours();

-- One rolling course expansion, ordered from the first eligible weekday.
create function private.pt_dates(first_day date, total int, slots jsonb, zone text)
returns table(b timestamptz,e timestamptz) language sql immutable set search_path='' as $$
 with days as (
  select *, (day_of_week-extract(dow from first_day)::int+7)%7 as delta
  from jsonb_to_recordset(slots) s(day_of_week int,start_time time,end_time time)
 ), ordered as (
  select *,row_number() over(order by delta,start_time)-1 as idx,count(*) over() as n from days
 )
 select (d+start_time) at time zone zone,(d+end_time) at time zone zone
 from ordered cross join lateral generate_series(0,(total-1)/n) w
 cross join lateral (select first_day+delta+w::int*7 as d) x
 where w*n+idx<total
$$;

-- Actual rows replace reservations on activation. Never expose other members to the browser.
create function private.pt_busy(pts uuid[], member uuid, skip_session uuid default null)
returns table(trainer uuid, own boolean,b timestamptz,e timestamptz)
language sql stable set search_path='' as $$
 select pt_id,member_id=member,starts_at,ends_at from public.membership_pt_sessions
 where (pt_id=any(pts) or member_id=member) and id is distinct from skip_session
 and status<>'cancelled' and ends_at>=date_trunc('week',now(),'Asia/Ho_Chi_Minh')
 union all
 select a.pt_id,s.member_id=member,d.b,d.e
 from public.membership_pt_assignments a join public.membership_subscriptions s on s.id=a.subscription_id
 cross join lateral private.pt_dates(greatest(a.schedule_starts_on,(now() at time zone a.schedule_timezone)::date),
 s.session_count_snapshot,(select jsonb_agg(jsonb_build_object('day_of_week',day_of_week,'start_time',start_time,'end_time',end_time))
 from public.membership_pt_assignment_schedule_slots where assignment_id=a.id),a.schedule_timezone) d
 where (a.pt_id=any(pts) or s.member_id=member)
 and a.status in ('pending_member_decision','accepted') and s.status in ('pending_pt_setup','pending_payment')
$$;

create table private.pt_limits(actor uuid primary key, window_start timestamptz, hits int, lease_until timestamptz, token uuid);
revoke all on private.pt_limits from public, anon, authenticated;

-- Only the backend can request anonymized busy ranges across facilities.
create function public.pt_match_snapshot(actor uuid, request_id uuid, lease uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 sub public.membership_subscriptions;
 trainers jsonb;
 ids uuid[];
begin
 select s.* into sub from public.membership_subscriptions s
 join public.facility_managers f on f.facility_id=s.facility_id and f.manager_id=actor
 join public.users u on u.id=actor and u.role='manager'
 join public.accounts c on c.id=u.account_id and c.status='active'
 where s.id=request_id and s.has_pt_snapshot and s.status='pending_pt_setup'
 and not exists(select from public.membership_pt_assignments where subscription_id=s.id and status in ('pending_member_decision','accepted'));
 if not found then raise exception 'Request unavailable'; end if;

 insert into private.pt_limits as l values(actor,now(),1,now()+interval '30 seconds',lease)
 on conflict on constraint pt_limits_pkey do update set
 window_start=case when l.window_start<=now()-interval '1 minute' then now() else l.window_start end,
 hits=case when l.window_start<=now()-interval '1 minute' then 1 else l.hits+1 end,
 lease_until=excluded.lease_until,token=lease
 where l.lease_until<=now() and (l.hits<6 or l.window_start<=now()-interval '1 minute');
 if not found then raise exception 'Matching limit'; end if;

 select array_agg(u.id),jsonb_agg(jsonb_build_object('id',u.id,'name',u.full_name,'facility',f.facility_id,
 'hours',coalesce(p.hours,'[]'),'capacity',p.capacity,'specialties',coalesce(p.specialties,'{}'),
 'levels',coalesce(p.levels,'{}'),'gender',p.gender) order by u.id)
 into ids,trainers from public.facility_pts f join public.users u on u.id=f.pt_id and u.role='pt'
 join public.accounts c on c.id=u.account_id and c.status='active'
 left join public.pt_matching_profiles p using(facility_id,pt_id) where f.facility_id=sub.facility_id;
 return jsonb_build_object('facility',sub.facility_id,'total',sub.session_count_snapshot,
 'tomorrow',(now() at time zone 'Asia/Ho_Chi_Minh')::date+1,'trainers',coalesce(trainers,'[]'),
 'busy',coalesce((select jsonb_agg(jsonb_build_object('trainer',case when trainer=any(ids) then trainer end,
 'own',own,'b',b,'e',e)) from private.pt_busy(ids,sub.member_id)),'[]'));
end $$;
create function public.pt_release(actor uuid,lease uuid) returns void language sql security definer set search_path='' as $$
 update private.pt_limits set lease_until=now() where actor=$1 and token=$2
$$;
revoke all on function public.pt_match_snapshot(uuid,uuid,uuid), public.pt_release(uuid,uuid) from public,anon,authenticated;
grant execute on function public.pt_match_snapshot(uuid,uuid,uuid), public.pt_release(uuid,uuid) to service_role;

create function private.pt_lock(trainer uuid,member uuid) returns void language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(trainer::text,1));
 perform pg_advisory_xact_lock(hashtextextended(member::text,2));
end $$;

create function public.propose_pt(request_id uuid, trainer uuid, first_day date, slots jsonb, message text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 sub public.membership_subscriptions;
 pref public.membership_pt_preferences;
 profile public.pt_matching_profiles;
 assignment uuid;
 tz constant text:='Asia/Ho_Chi_Minh';
begin
 select * into sub from public.membership_subscriptions where id=request_id and status='pending_pt_setup'
 and has_pt_snapshot and private.is_current_user_facility_manager(facility_id) for update;
 if not found or (auth.jwt()->'app_metadata'->>'app_role') is distinct from 'manager'
 or not exists(select from public.users u join public.accounts c on c.id=u.account_id
 where u.id=auth.uid() and u.role='manager' and c.status='active')
 then raise exception 'Request unavailable'; end if;
 perform private.pt_lock(trainer,sub.member_id);
 perform 1 from public.facility_pts f join public.users u on u.id=f.pt_id and u.role='pt'
 join public.accounts c on c.id=u.account_id and c.status='active'
 where f.facility_id=sub.facility_id and f.pt_id=trainer for share;
 if not found then raise exception 'Trainer unavailable'; end if;
 select * into profile from public.pt_matching_profiles where facility_id=sub.facility_id and pt_id=trainer for share;
 select * into pref from public.membership_pt_preferences where subscription_id=request_id for share;
 if not found or first_day is null or first_day<(now() at time zone tz)::date
 or slots is null or jsonb_array_length(slots)<>least(pref.sessions_per_week,sub.session_count_snapshot)
 or (select count(distinct day_of_week) from jsonb_to_recordset(slots) r(day_of_week int))<>jsonb_array_length(slots)
 or exists(select from jsonb_to_recordset(slots) r(day_of_week int,start_time time,end_time time)
 where r.start_time>=r.end_time or not exists(select from public.membership_pt_preference_time_slots m
 where m.pt_preference_id=pref.id and m.day_of_week=r.day_of_week and m.start_time<=r.start_time and m.end_time>=r.end_time)
 or (jsonb_array_length(profile.hours)>0 and not exists(select from jsonb_to_recordset(profile.hours) h(day int,start_time time,end_time time)
 where h.day=r.day_of_week and h.start_time<=r.start_time and h.end_time>=r.end_time)))
 then raise exception 'Check frequency, member availability and trainer hours.'; end if;
 if exists(
 with proposed as materialized (select * from private.pt_dates(first_day,sub.session_count_snapshot,slots,tz)),
 busy as materialized (select * from private.pt_busy(array[trainer],sub.member_id))
 select from proposed p where p.b<=now() or exists(select from busy x where x.b<p.e and p.b<x.e)
 union all
 select from (select b,true added from proposed union all select b,false from busy x where x.trainer=propose_pt.trainer) weeks
 group by date_trunc('week',b,tz) having bool_or(added) and count(*)>profile.capacity
 ) then raise exception 'Session conflict or weekly capacity exceeded. Refresh the schedule.'; end if;
 insert into public.membership_pt_assignments(subscription_id,pt_id,assigned_by_manager_id,schedule_starts_on,schedule_timezone,schedule_note)
 values(request_id,trainer,auth.uid(),first_day,tz,message) returning id into assignment;
 insert into public.membership_pt_assignment_schedule_slots(assignment_id,day_of_week,start_time,end_time)
 select assignment,day_of_week,start_time,end_time from jsonb_to_recordset(slots) r(day_of_week int,start_time time,end_time time);
 return assignment;
end $$;
revoke all on function public.propose_pt(uuid,uuid,date,jsonb,text) from public,anon;
grant execute on function public.propose_pt(uuid,uuid,date,jsonb,text) to authenticated;

-- Keep the member decision path, close direct schedule mutation paths.
revoke insert,update,delete on public.membership_pt_assignments,public.membership_pt_assignment_schedule_slots from anon,authenticated,public;
grant update(status,member_response_note) on public.membership_pt_assignments to authenticated;

create function private.guard_pt_session() returns trigger language plpgsql security definer set search_path='' as $$
declare cap int;
begin
 if new.status='cancelled' or new.ends_at<=now() then return new; end if;
 perform private.pt_lock(new.pt_id,new.member_id);
 select p.capacity into cap from public.pt_matching_profiles p join public.membership_subscriptions s on s.facility_id=p.facility_id
 where s.id=new.subscription_id and p.pt_id=new.pt_id;
 if exists(select from private.pt_busy(array[new.pt_id],new.member_id,new.id) x
 having bool_or(x.b<new.ends_at and new.starts_at<x.e) or count(*) filter(where x.trainer=new.pt_id and
 date_trunc('week',x.b,'Asia/Ho_Chi_Minh')=date_trunc('week',new.starts_at,'Asia/Ho_Chi_Minh'))>=cap)
 then raise exception 'PT or member already booked, or weekly limit reached'; end if;
 return new;
end $$;
create trigger guard_pt_session before insert or update of starts_at,ends_at,pt_id,member_id,status on public.membership_pt_sessions
 for each row execute function private.guard_pt_session();
revoke all on function private.pt_busy(uuid[],uuid,uuid),private.pt_dates(date,int,jsonb,text),private.pt_lock(uuid,uuid),private.guard_pt_session(),private.validate_pt_hours() from public,anon,authenticated;
commit;
