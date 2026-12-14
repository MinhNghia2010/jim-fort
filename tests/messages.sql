-- Run as postgres after the messaging migration. All test writes roll back.
begin;
do $test$
declare
  trainer uuid;
  client_id uuid;
  outsider uuid := gen_random_uuid();
  first_id uuid;
  reply_id uuid;
begin
  select a.pt_id, s.member_id into strict trainer, client_id
  from public.membership_pt_assignments a
  join public.membership_subscriptions s on s.id = a.subscription_id
  where a.status = 'accepted' limit 1;

  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', client_id, 'app_metadata', jsonb_build_object('app_role','member'))::text, true);
  if not exists (select from public.get_message_contacts() where partner_id = trainer and can_send)
    then raise exception 'Missing trainer'; end if;
  select id into strict first_id from public.send_pt_member_message(trainer,'Member test');

  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', trainer, 'app_metadata', jsonb_build_object('app_role','pt'))::text, true);
  if not exists (select from public.get_message_contacts()
    where partner_id = client_id and can_send and unread_count > 0)
    then raise exception 'Missing unread member message'; end if;
  if public.mark_pt_member_messages_read(client_id) < 1
    then raise exception 'Read receipt failed'; end if;
  select id into strict reply_id from public.send_pt_member_message(client_id,'Trainer test');

  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', client_id, 'app_metadata', jsonb_build_object('app_role','member'))::text, true);
  if not exists (select from public.pt_member_messages where id = first_id and read_at is not null)
    or not exists (select from public.pt_member_messages where id = reply_id and sender_id = trainer)
    then raise exception 'Missing receipt or trainer reply'; end if;

  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', outsider, 'app_metadata', jsonb_build_object('app_role','member'))::text, true);
  if exists (select from public.pt_member_messages where id in (first_id, reply_id))
    then raise exception 'Conversation visible to outsider'; end if;
  begin
    perform public.send_pt_member_message(trainer,'Unauthorized');
    raise exception 'Unassigned sender allowed';
  exception when insufficient_privilege then null;
  end;
end
$test$;
rollback;
select 'Passed chat checks. Test writes rolled back.' as result;
