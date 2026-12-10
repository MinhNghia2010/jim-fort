-- Direct messages between a member and a trainer (PT) assigned to them.
-- A pair may message each other while the member has an accepted PT
-- assignment with that trainer. Old conversations stay readable after that.

create table public.pt_member_messages (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.users(id) on delete cascade,
  pt_id uuid not null references public.users(id) on delete cascade,
  sender_id uuid not null references public.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint pt_member_messages_sender_check
    check (sender_id = member_id or sender_id = pt_id),
  constraint pt_member_messages_body_check
    check (char_length(body) between 1 and 2000 and btrim(body) <> '')
);

create index pt_member_messages_thread_idx
  on public.pt_member_messages (member_id, pt_id, created_at desc, id desc);

create index pt_member_messages_pt_idx
  on public.pt_member_messages (pt_id, created_at desc);

create index pt_member_messages_unread_idx
  on public.pt_member_messages (member_id, pt_id, sender_id)
  where read_at is null;

alter table public.pt_member_messages enable row level security;

-- Rows are written only through the functions below.
revoke all on public.pt_member_messages from public, anon, authenticated;
grant select on public.pt_member_messages to authenticated;

create policy "Members and trainers can read their own conversations"
  on public.pt_member_messages for select to authenticated
  using ((select auth.uid()) = member_id or (select auth.uid()) = pt_id);

-- True when the member has an accepted PT assignment with the trainer.
create function private.is_assigned_pt_pair(p_member_id uuid, p_pt_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.membership_pt_assignments a
    join public.membership_subscriptions s on s.id = a.subscription_id
    where a.pt_id = p_pt_id
      and s.member_id = p_member_id
      and a.status = 'accepted'
  );
$$;

revoke all on function private.is_assigned_pt_pair(uuid, uuid)
  from public, anon, authenticated;

-- Sends a message to the other side of the conversation. Members pass the
-- trainer's id, trainers pass the member's id.
create function public.send_pt_member_message(p_partner_id uuid, p_body text)
returns public.pt_member_messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text := auth.jwt() -> 'app_metadata' ->> 'app_role';
  v_body text := btrim(coalesce(p_body, ''));
  v_member_id uuid;
  v_pt_id uuid;
  v_message public.pt_member_messages;
begin
  if v_user_id is null or p_partner_id is null then
    raise exception 'Sign in to send messages.' using errcode = '42501';
  end if;

  if v_role = 'member' then
    v_member_id := v_user_id;
    v_pt_id := p_partner_id;
  elsif v_role = 'pt' then
    v_member_id := p_partner_id;
    v_pt_id := v_user_id;
  else
    raise exception 'Only members and trainers can send messages.'
      using errcode = '42501';
  end if;

  if v_body = '' or char_length(v_body) > 2000 then
    raise exception 'Messages must be between 1 and 2000 characters.'
      using errcode = '22023';
  end if;

  if not private.is_assigned_pt_pair(v_member_id, v_pt_id) then
    raise exception 'You can only message your assigned trainer or client.'
      using errcode = '42501';
  end if;

  insert into public.pt_member_messages (member_id, pt_id, sender_id, body)
  values (v_member_id, v_pt_id, v_user_id, v_body)
  returning * into v_message;

  return v_message;
end;
$$;

revoke all on function public.send_pt_member_message(uuid, text)
  from public, anon, authenticated;
grant execute on function public.send_pt_member_message(uuid, text)
  to authenticated;

-- Marks every message the partner sent to the signed-in user as read.
create function public.mark_pt_member_messages_read(p_partner_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_count integer;
begin
  update public.pt_member_messages
  set read_at = statement_timestamp()
  where read_at is null
    and sender_id = p_partner_id
    and (
      (member_id = v_user_id and pt_id = p_partner_id)
      or (pt_id = v_user_id and member_id = p_partner_id)
    );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.mark_pt_member_messages_read(uuid)
  from public, anon, authenticated;
grant execute on function public.mark_pt_member_messages_read(uuid)
  to authenticated;

-- The inbox: everyone the signed-in user can message or has messaged, with
-- the latest message and how many of theirs are unread.
create function public.get_message_contacts()
returns table (
  partner_id uuid,
  partner_name text,
  partner_avatar_url text,
  can_send boolean,
  last_body text,
  last_sender_id uuid,
  last_at timestamptz,
  unread_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select
      auth.uid() as id,
      auth.jwt() -> 'app_metadata' ->> 'app_role' as role
  ),
  assigned as (
    select distinct
      case when me.role = 'pt' then s.member_id else a.pt_id end as partner_id
    from public.membership_pt_assignments a
    join public.membership_subscriptions s on s.id = a.subscription_id
    cross join me
    where a.status = 'accepted'
      and (
        (me.role = 'pt' and a.pt_id = me.id)
        or (me.role = 'member' and s.member_id = me.id)
      )
  ),
  threads as (
    select
      case when m.pt_id = me.id then m.member_id else m.pt_id end
        as partner_id,
      m.body,
      m.sender_id,
      m.created_at,
      m.read_at
    from public.pt_member_messages m
    cross join me
    where me.role in ('pt', 'member')
      and (m.member_id = me.id or m.pt_id = me.id)
  ),
  partners as (
    select partner_id from assigned
    union
    select partner_id from threads
  )
  select
    p.partner_id,
    u.full_name,
    u.avatar_url,
    exists (select 1 from assigned where assigned.partner_id = p.partner_id),
    latest.body,
    latest.sender_id,
    latest.created_at,
    (
      select count(*)::integer
      from threads t
      where t.partner_id = p.partner_id
        and t.sender_id = p.partner_id
        and t.read_at is null
    )
  from partners p
  left join public.users u on u.id = p.partner_id
  left join lateral (
    select t.body, t.sender_id, t.created_at
    from threads t
    where t.partner_id = p.partner_id
    order by t.created_at desc
    limit 1
  ) latest on true
  order by latest.created_at desc nulls last, u.full_name;
$$;

revoke all on function public.get_message_contacts()
  from public, anon, authenticated;
grant execute on function public.get_message_contacts() to authenticated;

alter publication supabase_realtime add table public.pt_member_messages;
