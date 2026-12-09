create table public.pt_schedule_notifications (
  id uuid primary key default gen_random_uuid(),
  pt_id uuid not null references public.users(id) on delete cascade,
  session_id uuid not null references public.membership_pt_sessions(id) on delete cascade,
  kind text not null check (kind in ('scheduled', 'cancelled')),
  member_name text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index pt_schedule_notifications_pt_created_idx
  on public.pt_schedule_notifications (pt_id, created_at desc, id desc);

alter table public.pt_schedule_notifications enable row level security;

revoke all on public.pt_schedule_notifications from public, anon, authenticated;
grant select, update (read_at) on public.pt_schedule_notifications to authenticated;

create policy "PTs can read their schedule notifications"
  on public.pt_schedule_notifications for select to authenticated
  using (pt_id = (select auth.uid()));

create policy "PTs can update their notification read status"
  on public.pt_schedule_notifications for update to authenticated
  using (pt_id = (select auth.uid()))
  with check (pt_id = (select auth.uid()));

create function private.notify_pt_schedule_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'scheduled' then
      return new;
    end if;
  elsif new.status <> 'cancelled' or old.status = new.status then
    return new;
  end if;

  insert into public.pt_schedule_notifications (
    pt_id, session_id, kind, member_name, starts_at, ends_at
  ) values (
    new.pt_id, new.id, new.status,
    (select full_name from public.users where id = new.member_id),
    new.starts_at, new.ends_at
  );

  return new;
end;
$$;

revoke all on function private.notify_pt_schedule_change() from public, anon, authenticated;

create trigger notify_pt_schedule_change
  after insert or update of status on public.membership_pt_sessions
  for each row execute function private.notify_pt_schedule_change();

create function public.cancel_member_pt_session(p_session_id uuid)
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
  set status = 'cancelled'
  where id = p_session_id
    and member_id = (select auth.uid())
    and starts_at > statement_timestamp()
    and status in ('scheduled', 'rescheduled', 'missed');

  return found;
end;
$$;

revoke all on function public.cancel_member_pt_session(uuid) from public, anon, authenticated;
grant execute on function public.cancel_member_pt_session(uuid) to authenticated;

alter publication supabase_realtime add table public.pt_schedule_notifications;
