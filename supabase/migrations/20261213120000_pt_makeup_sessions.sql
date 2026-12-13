alter table public.membership_pt_sessions
  add column makeup_requested boolean not null default false,
  add constraint membership_pt_sessions_makeup_requires_cancellation
    check (not makeup_requested or status = 'cancelled');

-- Keep previously notified cancellations in active courses available to trainers.
update public.membership_pt_sessions as session
set makeup_requested = true
where session.status = 'cancelled'
  and exists (
    select 1 from public.membership_subscriptions as course
    where course.id = session.subscription_id and course.status = 'active'
  )
  and exists (
    select 1 from public.pt_schedule_notifications as notification
    where notification.session_id = session.id and notification.kind = 'cancelled'
  );

create or replace function public.cancel_member_pt_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.jwt() -> 'app_metadata' ->> 'app_role') is distinct from 'member' then
    return false;
  end if;

  update public.membership_pt_sessions
  set status = 'cancelled', makeup_requested = true
  where id = p_session_id
    and member_id = (select auth.uid())
    and starts_at > statement_timestamp()
    and status in ('scheduled', 'rescheduled', 'missed');

  return found;
end;
$$;

alter table public.pt_schedule_notifications
  drop constraint pt_schedule_notifications_kind_check,
  add constraint pt_schedule_notifications_kind_check
    check (kind in ('scheduled', 'cancelled', 'makeup_requested'));

create or replace function private.notify_pt_schedule_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  notification_kind text := new.status;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'scheduled' then
      return new;
    end if;
  elsif new.status <> 'cancelled' or old.status = new.status then
    return new;
  elsif new.makeup_requested then
    notification_kind := 'makeup_requested';
  end if;

  insert into public.pt_schedule_notifications (
    pt_id, session_id, kind, member_name, starts_at, ends_at
  ) values (
    new.pt_id, new.id, notification_kind,
    (select full_name from public.users where id = new.member_id),
    new.starts_at, new.ends_at
  );

  return new;
end;
$$;

create function public.schedule_pt_makeup_session(
  p_session_id uuid,
  p_starts_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  trainer_id uuid := auth.uid();
  course_id uuid;
  client_id uuid;
  session_row public.membership_pt_sessions%rowtype;
  course_end timestamptz;
  makeup_end timestamptz;
begin
  if trainer_id is null
    or (select auth.jwt() -> 'app_metadata' ->> 'app_role') is distinct from 'pt'
  then
    return 'unavailable';
  end if;

  select subscription_id, member_id into course_id, client_id
  from public.membership_pt_sessions
  where id = p_session_id and pt_id = trainer_id
    and status = 'cancelled' and makeup_requested;

  if not found then
    return 'unavailable';
  end if;

  -- Serialize make-up bookings that share a trainer or member.
  perform pg_advisory_xact_lock(hashtextextended('makeup_trainer:' || trainer_id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('makeup_member:' || client_id::text, 0));

  -- Check the latest schedule while holding the course lock.
  perform 1
  from public.membership_subscriptions
  where id = course_id and status = 'active'
  for no key update;

  if not found then
    return 'unavailable';
  end if;

  select * into session_row
  from public.membership_pt_sessions
  where id = p_session_id
    and subscription_id = course_id
    and pt_id = trainer_id
    and status = 'cancelled'
    and makeup_requested
  for update;

  if not found then
    return 'unavailable';
  end if;

  select max(ends_at) into course_end
  from public.membership_pt_sessions
  where subscription_id = course_id;

  if p_starts_at is null or not isfinite(p_starts_at)
    or p_starts_at <= greatest(course_end, clock_timestamp())
  then
    return 'after_course_end';
  end if;

  makeup_end := p_starts_at + (session_row.ends_at - session_row.starts_at);

  if exists (
    select 1 from public.membership_pt_sessions as other
    where (other.pt_id = trainer_id or other.member_id = session_row.member_id)
      and other.status in ('scheduled', 'rescheduled', 'missed')
      and other.starts_at < makeup_end
      and other.ends_at > p_starts_at
  ) then
    return 'overlap';
  end if;

  update public.membership_pt_sessions
  set starts_at = p_starts_at,
      ends_at = makeup_end,
      status = 'rescheduled',
      makeup_requested = false
  where id = p_session_id;

  return 'scheduled';
end;
$$;

revoke all on function public.schedule_pt_makeup_session(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.schedule_pt_makeup_session(uuid, timestamptz) to authenticated;
