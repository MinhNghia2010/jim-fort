


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "private"."apply_membership_payment_status"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  activation_time timestamptz;
begin
  if new.status = 'paid'
    and (tg_op = 'INSERT' or old.status is distinct from new.status)
  then
    activation_time := coalesce(new.paid_at, now());

    update public.membership_subscriptions
    set status = 'active',
        activated_at = coalesce(activated_at, activation_time),
        starts_at = coalesce(starts_at, activation_time),
        expires_at = case
          when duration_days_snapshot is not null then
            coalesce(starts_at, activation_time) + make_interval(days => duration_days_snapshot)
          else expires_at
        end,
        updated_at = now()
    where id = new.subscription_id
      and status = 'pending_payment';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."apply_membership_payment_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."apply_membership_pt_assignment_status"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if new.status = 'accepted'
    and (tg_op = 'INSERT' or old.status is distinct from new.status)
  then
    update public.membership_subscriptions
    set status = 'pending_payment',
        updated_at = now()
    where id = new.subscription_id
      and status = 'pending_pt_setup';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."apply_membership_pt_assignment_status"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."apply_voucher_redemption"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  update public.membership_subscriptions
  set discount_amount = new.discount_amount,
      updated_at = now()
  where id = new.subscription_id;

  return new;
end;
$$;


ALTER FUNCTION "private"."apply_voucher_redemption"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."current_user_has_facility_membership"("facility_id" "uuid") RETURNS boolean
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
  select exists (
    select 1
    from public.membership_subscriptions ms
    where ms.facility_id = $1
      and ms.member_id = (select auth.uid())
  );
$_$;


ALTER FUNCTION "private"."current_user_has_facility_membership"("facility_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_facility_feedback_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  respondent_role text;
  response_changed boolean := false;
begin
  if not exists (
    select 1
    from public.users u
    where u.id = new.member_id
      and u.role = 'member'
  ) then
    raise exception 'facility_feedbacks.member_id must reference a member user';
  end if;

  if not exists (
    select 1
    from public.membership_subscriptions ms
    where ms.facility_id = new.facility_id
      and ms.member_id = new.member_id
  ) then
    raise exception 'member must have a subscription history with the feedback facility';
  end if;

  if tg_op = 'UPDATE' then
    if new.facility_id <> old.facility_id
      or new.member_id <> old.member_id
    then
      raise exception 'facility feedback facility_id and member_id cannot be changed';
    end if;
  end if;

  if new.manager_response is not null then
    if tg_op = 'INSERT' then
      response_changed := true;
    else
      response_changed :=
        new.manager_response is distinct from old.manager_response
        or new.responded_by_manager_id is distinct from old.responded_by_manager_id;
    end if;

    if response_changed then
      if (select auth.uid()) is not null then
        new.responded_by_manager_id := (select auth.uid());
      end if;

      if new.responded_at is null or response_changed then
        new.responded_at := now();
      end if;

      if new.status in ('open', 'in_review') then
        new.status := 'responded';
      end if;
    end if;
  end if;

  if new.manager_response is null then
    new.responded_by_manager_id := null;
    new.responded_at := null;
  end if;

  if new.responded_by_manager_id is not null then
    select role
    into respondent_role
    from public.users
    where id = new.responded_by_manager_id;

    if respondent_role not in ('manager', 'owner') then
      raise exception 'responded_by_manager_id must reference a manager or owner user';
    end if;

    if respondent_role = 'manager'
      and not exists (
        select 1
        from public.facility_managers fm
        where fm.facility_id = new.facility_id
          and fm.manager_id = new.responded_by_manager_id
      )
    then
      raise exception 'responding manager must manage the feedback facility';
    end if;

    if respondent_role = 'owner'
      and not exists (
        select 1
        from public.gym_facilities gf
        where gf.id = new.facility_id
          and gf.owner_id = new.responded_by_manager_id
      )
    then
      raise exception 'responding owner must own the feedback facility';
    end if;
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_facility_feedback_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_facility_pt_roles"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if not exists (
    select 1
    from public.users
    where id = new.pt_id
      and role = 'pt'
  ) then
    raise exception 'facility_pts.pt_id must reference a user with role pt';
  end if;

  if new.assigned_by_manager_id is not null
    and not exists (
      select 1
      from public.users
      where id = new.assigned_by_manager_id
        and role in ('manager', 'owner')
    )
  then
    raise exception 'facility_pts.assigned_by_manager_id must reference a manager or owner user';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_facility_pt_roles"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_membership_package_room_facility"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  package_facility_id uuid;
  room_facility_id uuid;
begin
  select facility_id
  into package_facility_id
  from public.membership_packages
  where id = new.package_id;

  select facility_id
  into room_facility_id
  from public.rooms
  where id = new.room_id;

  if package_facility_id is null or room_facility_id is null then
    raise exception 'membership package and room must exist';
  end if;

  if package_facility_id <> room_facility_id then
    raise exception 'membership package room must belong to the same facility as the package';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_membership_package_room_facility"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_membership_payment_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  subscription_record record;
begin
  select member_id, status, final_price
  into subscription_record
  from public.membership_subscriptions
  where id = new.subscription_id;

  if subscription_record is null then
    raise exception 'membership subscription must exist';
  end if;

  if subscription_record.member_id <> new.member_id then
    raise exception 'payment member must match subscription member';
  end if;

  if new.status in ('pending', 'paid') then
    if subscription_record.status <> 'pending_payment'
      and not (
        tg_op = 'UPDATE'
        and old.status = 'paid'
        and new.status = 'paid'
        and subscription_record.status = 'active'
      )
    then
      raise exception 'payments can only be created when subscription is pending_payment';
    end if;
  end if;

  if new.status = 'paid' and new.amount <> subscription_record.final_price then
    raise exception 'paid payment amount must equal subscription final price';
  end if;

  if new.status = 'paid' and new.paid_at is null then
    new.paid_at := now();
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_membership_payment_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_membership_pt_assignment_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  subscription_record record;
  assigner_role text;
begin
  select facility_id, has_pt_snapshot, status
  into subscription_record
  from public.membership_subscriptions
  where id = new.subscription_id;

  if subscription_record is null then
    raise exception 'membership subscription must exist';
  end if;

  if not subscription_record.has_pt_snapshot then
    raise exception 'PT assignments can only be created for PT subscriptions';
  end if;

  if tg_op = 'INSERT' and subscription_record.status <> 'pending_pt_setup' then
    raise exception 'PT assignments can only be created while subscription is pending_pt_setup';
  end if;

  if not exists (
    select 1
    from public.users
    where id = new.pt_id
      and role = 'pt'
  ) then
    raise exception 'assigned PT must reference a user with role pt';
  end if;

  if not exists (
    select 1
    from public.facility_pts
    where facility_id = subscription_record.facility_id
      and pt_id = new.pt_id
  ) then
    raise exception 'assigned PT must belong to the subscription facility';
  end if;

  if new.assigned_by_manager_id is not null then
    select role
    into assigner_role
    from public.users
    where id = new.assigned_by_manager_id;

    if assigner_role not in ('manager', 'owner') then
      raise exception 'assigned_by_manager_id must reference a manager or owner user';
    end if;

    if assigner_role = 'manager'
      and not exists (
        select 1
        from public.facility_managers
        where facility_id = subscription_record.facility_id
          and manager_id = new.assigned_by_manager_id
      )
    then
      raise exception 'manager must belong to the subscription facility';
    end if;

    if assigner_role = 'owner'
      and not exists (
        select 1
        from public.gym_facilities
        where id = subscription_record.facility_id
          and owner_id = new.assigned_by_manager_id
      )
    then
      raise exception 'owner must own the subscription facility';
    end if;
  end if;

  if not exists (
    select 1
    from pg_timezone_names
    where name = new.schedule_timezone
  ) then
    raise exception 'schedule_timezone must be a valid Postgres timezone name';
  end if;

  if new.status = 'accepted' then
    if new.schedule_starts_on is null then
      raise exception 'accepted PT assignments require schedule_starts_on';
    end if;

    if not exists (
      select 1
      from public.membership_pt_assignment_schedule_slots
      where assignment_id = new.id
    ) then
      raise exception 'accepted PT assignments require at least one schedule slot';
    end if;

    if tg_op = 'UPDATE'
      and old.status = 'accepted'
      and (
        new.subscription_id <> old.subscription_id
        or new.pt_id <> old.pt_id
        or new.assigned_by_manager_id is distinct from old.assigned_by_manager_id
        or new.schedule_starts_on is distinct from old.schedule_starts_on
        or new.schedule_timezone is distinct from old.schedule_timezone
      )
    then
      raise exception 'accepted PT assignment identity and schedule cannot be changed';
    end if;
  end if;

  if new.status in ('accepted', 'rejected') and new.member_decided_at is null then
    new.member_decided_at := now();
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_membership_pt_assignment_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_membership_pt_assignment_schedule_slot_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  assignment_status text;
begin
  select status
  into assignment_status
  from public.membership_pt_assignments
  where id = new.assignment_id;

  if assignment_status is null then
    raise exception 'PT assignment must exist';
  end if;

  if assignment_status <> 'pending_member_decision' then
    raise exception 'PT assignment schedule slots can only be changed before member decision';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_membership_pt_assignment_schedule_slot_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_membership_pt_preference_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  subscription_record record;
begin
  select facility_id, has_pt_snapshot
  into subscription_record
  from public.membership_subscriptions
  where id = new.subscription_id;

  if subscription_record is null then
    raise exception 'membership subscription must exist';
  end if;

  if not subscription_record.has_pt_snapshot then
    raise exception 'PT preferences can only be created for PT subscriptions';
  end if;

  if new.preferred_pt_id is not null then
    if not exists (
      select 1
      from public.users
      where id = new.preferred_pt_id
        and role = 'pt'
    ) then
      raise exception 'preferred PT must reference a user with role pt';
    end if;

    if not exists (
      select 1
      from public.facility_pts
      where facility_id = subscription_record.facility_id
        and pt_id = new.preferred_pt_id
    ) then
      raise exception 'preferred PT must belong to the subscription facility';
    end if;
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_membership_pt_preference_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_membership_pt_session_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  subscription_record record;
  assignment_record record;
begin
  select member_id, status, has_pt_snapshot, session_count_snapshot
  into subscription_record
  from public.membership_subscriptions
  where id = new.subscription_id;

  if subscription_record is null then
    raise exception 'membership subscription must exist';
  end if;

  if subscription_record.status <> 'active' then
    raise exception 'PT sessions can only be created for active subscriptions';
  end if;

  if not subscription_record.has_pt_snapshot then
    raise exception 'PT sessions can only be created for PT subscriptions';
  end if;

  if new.session_number > subscription_record.session_count_snapshot then
    raise exception 'session_number cannot exceed subscription session count';
  end if;

  select subscription_id, pt_id, status
  into assignment_record
  from public.membership_pt_assignments
  where id = new.assignment_id;

  if assignment_record is null then
    raise exception 'PT assignment must exist';
  end if;

  if assignment_record.subscription_id <> new.subscription_id then
    raise exception 'PT session assignment must belong to the subscription';
  end if;

  if assignment_record.status <> 'accepted' then
    raise exception 'PT sessions require an accepted PT assignment';
  end if;

  new.member_id := subscription_record.member_id;
  new.pt_id := assignment_record.pt_id;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_membership_pt_session_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_membership_subscription_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  package_record record;
begin
  if tg_op = 'INSERT' then
    select facility_id, price, has_pt, duration_days, session_count
    into package_record
    from public.membership_packages
    where id = new.package_id;

    if package_record is null then
      raise exception 'membership package must exist';
    end if;

    if not exists (
      select 1
      from public.users
      where id = new.member_id
        and role = 'member'
    ) then
      raise exception 'membership_subscriptions.member_id must reference a member user';
    end if;

    new.facility_id := package_record.facility_id;
    new.base_price := package_record.price;
    new.has_pt_snapshot := package_record.has_pt;
    new.duration_days_snapshot := package_record.duration_days;
    new.session_count_snapshot := package_record.session_count;

    if new.discount_amount is null then
      new.discount_amount := 0;
    end if;

    if new.has_pt_snapshot and new.status = 'pending_payment' then
      new.status := 'pending_pt_setup';
    end if;

    if new.status = 'active' then
      raise exception 'membership subscriptions must be activated by a paid payment';
    end if;
  else
    if new.member_id <> old.member_id
      or new.facility_id <> old.facility_id
      or new.package_id <> old.package_id
      or new.base_price <> old.base_price
      or new.has_pt_snapshot <> old.has_pt_snapshot
      or new.duration_days_snapshot is distinct from old.duration_days_snapshot
      or new.session_count_snapshot is distinct from old.session_count_snapshot
    then
      raise exception 'membership subscription identity and package snapshots cannot be changed';
    end if;
  end if;

  if new.discount_amount is null then
    new.discount_amount := 0;
  end if;

  if new.discount_amount > new.base_price then
    raise exception 'membership subscription discount cannot exceed base price';
  end if;

  new.final_price := new.base_price - new.discount_amount;

  if not new.has_pt_snapshot and new.status = 'pending_pt_setup' then
    raise exception 'non-PT subscriptions cannot use pending_pt_setup status';
  end if;

  if new.has_pt_snapshot and new.status in ('pending_payment', 'active') then
    if not exists (
      select 1
      from public.membership_pt_assignments
      where subscription_id = new.id
        and status = 'accepted'
    ) then
      raise exception 'PT subscriptions require an accepted PT assignment before payment or activation';
    end if;
  end if;

  if new.status = 'active' then
    if not exists (
      select 1
      from public.membership_payments
      where subscription_id = new.id
        and status = 'paid'
    ) then
      raise exception 'membership subscriptions require a paid payment before activation';
    end if;
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_membership_subscription_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_pt_session_feedback_integrity"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  session_record record;
begin
  select subscription_id, member_id, pt_id
  into session_record
  from public.membership_pt_sessions
  where id = new.session_id;

  if session_record is null then
    raise exception 'PT session must exist before session feedback can be created';
  end if;

  if tg_op = 'UPDATE' then
    if new.session_id <> old.session_id then
      raise exception 'pt_session_feedbacks.session_id cannot be changed';
    end if;
  end if;

  new.subscription_id := session_record.subscription_id;
  new.member_id := session_record.member_id;
  new.pt_id := session_record.pt_id;

  if new.status = 'read' and new.member_read_at is null then
    new.member_read_at := now();
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_pt_session_feedback_integrity"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."ensure_voucher_redemption_limit"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  current_redemptions integer;
  voucher_max_redemptions integer;
begin
  select v.max_redemptions
  into voucher_max_redemptions
  from public.vouchers v
  where v.id = new.voucher_id
  for update;

  if voucher_max_redemptions is null then
    raise exception 'voucher must exist';
  end if;

  if tg_op = 'INSERT' then
    select count(*)
    into current_redemptions
    from public.voucher_redemptions vr
    where vr.voucher_id = new.voucher_id;
  else
    select count(*)
    into current_redemptions
    from public.voucher_redemptions vr
    where vr.voucher_id = new.voucher_id
      and vr.id <> old.id;
  end if;

  if current_redemptions >= voucher_max_redemptions then
    raise exception 'voucher redemption limit reached';
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."ensure_voucher_redemption_limit"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."generate_membership_pt_sessions"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  assignment_record record;
  slot_record record;
  session_date date;
  generated_count integer := 0;
  target_count integer;
  days_checked integer := 0;
  generation_start_date date;
  session_start timestamptz;
  session_end timestamptz;
begin
  if new.status <> 'active'
    or old.status is not distinct from new.status
    or not new.has_pt_snapshot
  then
    return new;
  end if;

  if exists (
    select 1
    from public.membership_pt_sessions
    where subscription_id = new.id
  ) then
    return new;
  end if;

  select id, pt_id, schedule_starts_on, schedule_timezone
  into assignment_record
  from public.membership_pt_assignments
  where subscription_id = new.id
    and status = 'accepted'
  order by member_decided_at desc nulls last, assigned_at desc
  limit 1;

  if assignment_record is null then
    raise exception 'active PT subscriptions require an accepted PT assignment';
  end if;

  if assignment_record.schedule_starts_on is null then
    raise exception 'accepted PT assignment requires schedule_starts_on before generating sessions';
  end if;

  if not exists (
    select 1
    from public.membership_pt_assignment_schedule_slots
    where assignment_id = assignment_record.id
  ) then
    raise exception 'accepted PT assignment requires schedule slots before generating sessions';
  end if;

  target_count := new.session_count_snapshot;

  if target_count is null or target_count <= 0 then
    raise exception 'PT subscription session count must be positive';
  end if;

  generation_start_date := greatest(
    assignment_record.schedule_starts_on,
    (coalesce(new.activated_at, now()) at time zone assignment_record.schedule_timezone)::date
  );
  session_date := generation_start_date;

  while generated_count < target_count loop
    if days_checked > target_count * 14 + 366 then
      raise exception 'unable to generate PT sessions from assignment schedule';
    end if;

    for slot_record in
      select day_of_week, start_time, end_time
      from public.membership_pt_assignment_schedule_slots
      where assignment_id = assignment_record.id
        and day_of_week = extract(dow from session_date)::integer
      order by start_time, end_time
    loop
      exit when generated_count >= target_count;

      generated_count := generated_count + 1;
      session_start := ((session_date + slot_record.start_time) at time zone assignment_record.schedule_timezone);
      session_end := ((session_date + slot_record.end_time) at time zone assignment_record.schedule_timezone);

      insert into public.membership_pt_sessions (
        subscription_id,
        assignment_id,
        member_id,
        pt_id,
        session_number,
        starts_at,
        ends_at
      ) values (
        new.id,
        assignment_record.id,
        new.member_id,
        assignment_record.pt_id,
        generated_count,
        session_start,
        session_end
      );
    end loop;

    session_date := session_date + 1;
    days_checked := days_checked + 1;
  end loop;

  return new;
end;
$$;


ALTER FUNCTION "private"."generate_membership_pt_sessions"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_current_user_facility_manager"("facility_id" "uuid") RETURNS boolean
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
  select exists (
    select 1
    from public.facility_managers fm
    where fm.facility_id = $1
      and fm.manager_id = (select auth.uid())
  );
$_$;


ALTER FUNCTION "private"."is_current_user_facility_manager"("facility_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_current_user_facility_owner"("facility_id" "uuid") RETURNS boolean
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
  select exists (
    select 1
    from public.gym_facilities gf
    where gf.id = $1
      and gf.owner_id = (select auth.uid())
  );
$_$;


ALTER FUNCTION "private"."is_current_user_facility_owner"("facility_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_current_user_subscription_facility_manager"("subscription_id" "uuid") RETURNS boolean
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
  select exists (
    select 1
    from public.membership_subscriptions ms
    join public.facility_managers fm on fm.facility_id = ms.facility_id
    where ms.id = $1
      and fm.manager_id = (select auth.uid())
  );
$_$;


ALTER FUNCTION "private"."is_current_user_subscription_facility_manager"("subscription_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_current_user_subscription_facility_owner"("subscription_id" "uuid") RETURNS boolean
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
  select exists (
    select 1
    from public.membership_subscriptions ms
    join public.gym_facilities gf on gf.id = ms.facility_id
    where ms.id = $1
      and gf.owner_id = (select auth.uid())
  );
$_$;


ALTER FUNCTION "private"."is_current_user_subscription_facility_owner"("subscription_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."prepare_voucher_redemption"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
declare
  voucher_record record;
  subscription_record record;
begin
  select facility_id, discount_type, percentage, amount, status, starts_at, expires_at
  into voucher_record
  from public.vouchers
  where id = new.voucher_id;

  if voucher_record is null then
    raise exception 'voucher must exist';
  end if;

  select member_id, facility_id, base_price, discount_amount, status
  into subscription_record
  from public.membership_subscriptions
  where id = new.subscription_id;

  if subscription_record is null then
    raise exception 'membership subscription must exist';
  end if;

  if subscription_record.member_id <> new.member_id then
    raise exception 'voucher redemption member must match subscription member';
  end if;

  if voucher_record.facility_id <> subscription_record.facility_id then
    raise exception 'voucher must belong to the subscription facility';
  end if;

  if voucher_record.status <> 'active' then
    raise exception 'voucher is not active';
  end if;

  if voucher_record.starts_at is not null and now() < voucher_record.starts_at then
    raise exception 'voucher is not active yet';
  end if;

  if voucher_record.expires_at is not null and now() >= voucher_record.expires_at then
    raise exception 'voucher has expired';
  end if;

  if subscription_record.status <> 'pending_payment' then
    raise exception 'voucher can only be redeemed before payment';
  end if;

  if subscription_record.discount_amount > 0 then
    raise exception 'subscription already has a discount';
  end if;

  if voucher_record.discount_type = 'percentage' then
    new.discount_amount := round(subscription_record.base_price * voucher_record.percentage / 100, 2);
  else
    new.discount_amount := least(voucher_record.amount, subscription_record.base_price);
  end if;

  return new;
end;
$$;


ALTER FUNCTION "private"."prepare_voucher_redemption"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "private"."set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."hash_account_password"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $_$
begin
  if new.password_hash is null or length(new.password_hash) < 8 then
    raise exception 'Password must be at least 8 characters';
  end if;

  -- Hash only if it is not already a bcrypt hash
  if new.password_hash !~ '^[$]2[aby][$][0-9]{2}[$][./A-Za-z0-9]{53}$' then
    new.password_hash = extensions.crypt(
      new.password_hash,
      extensions.gen_salt('bf', 12)
    );
  end if;

  return new;
end;
$_$;


ALTER FUNCTION "public"."hash_account_password"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."report_equipment_issue"("p_equipment_id" "uuid", "p_new_status" "text", "p_issue" "text") RETURNS boolean
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  v_equipment public.gym_equipments%rowtype;
  v_issue text := nullif(trim(p_issue), '');
begin
  if p_new_status not in ('active', 'maintenance', 'broken', 'retired') then
    raise exception 'Invalid equipment status.';
  end if;

  if v_issue is null then
    raise exception 'Issue is required.';
  end if;

  select *
  into v_equipment
  from public.gym_equipments
  where id = p_equipment_id
  for update;

  if not found then
    return false;
  end if;

  update public.gym_equipments
  set
    status = p_new_status,
    note = v_issue,
    updated_at = now()
  where id = v_equipment.id;

  insert into public.equipment_issue_reports (
    facility_id,
    equipment_id,
    reported_by_manager_id,
    previous_status,
    new_status,
    issue
  )
  values (
    v_equipment.facility_id,
    v_equipment.id,
    (select auth.uid()),
    v_equipment.status,
    p_new_status,
    v_issue
  );

  return true;
end;
$$;


ALTER FUNCTION "public"."report_equipment_issue"("p_equipment_id" "uuid", "p_new_status" "text", "p_issue" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "public"."set_updated_at"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."accounts" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "email" "text" NOT NULL,
    "password_hash" "text" NOT NULL,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "accounts_email_format" CHECK (("email" ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$'::"text")),
    CONSTRAINT "accounts_email_normalized" CHECK (("email" = "lower"(TRIM(BOTH FROM "email")))),
    CONSTRAINT "accounts_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'disabled'::"text", 'locked'::"text"])))
);


ALTER TABLE "public"."accounts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."equipment_issue_reports" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "equipment_id" "uuid" NOT NULL,
    "reported_by_manager_id" "uuid",
    "previous_status" "text" NOT NULL,
    "new_status" "text" NOT NULL,
    "issue" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "equipment_issue_reports_issue_not_blank" CHECK (("length"(TRIM(BOTH FROM "issue")) > 0)),
    CONSTRAINT "equipment_issue_reports_new_status_valid" CHECK (("new_status" = ANY (ARRAY['active'::"text", 'maintenance'::"text", 'broken'::"text", 'retired'::"text"]))),
    CONSTRAINT "equipment_issue_reports_previous_status_valid" CHECK (("previous_status" = ANY (ARRAY['active'::"text", 'maintenance'::"text", 'broken'::"text", 'retired'::"text"])))
);


ALTER TABLE "public"."equipment_issue_reports" OWNER TO "postgres";


COMMENT ON TABLE "public"."equipment_issue_reports" IS 'Manager-submitted equipment status issue reports visible to facility owners and managers.';



COMMENT ON COLUMN "public"."equipment_issue_reports"."issue" IS 'Issue or operational note sent by the manager when updating equipment status.';



CREATE TABLE IF NOT EXISTS "public"."facility_feedbacks" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "member_id" "uuid" NOT NULL,
    "subject" "text" NOT NULL,
    "message" "text" NOT NULL,
    "rating" integer,
    "status" "text" DEFAULT 'open'::"text" NOT NULL,
    "manager_response" "text",
    "responded_by_manager_id" "uuid",
    "responded_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "facility_feedbacks_message_not_blank" CHECK (("length"(TRIM(BOTH FROM "message")) > 0)),
    CONSTRAINT "facility_feedbacks_rating_valid" CHECK ((("rating" IS NULL) OR (("rating" >= 1) AND ("rating" <= 5)))),
    CONSTRAINT "facility_feedbacks_responded_status_has_response" CHECK ((("status" <> 'responded'::"text") OR ("manager_response" IS NOT NULL))),
    CONSTRAINT "facility_feedbacks_response_fields_consistent" CHECK (((("manager_response" IS NULL) AND ("responded_by_manager_id" IS NULL) AND ("responded_at" IS NULL)) OR (("manager_response" IS NOT NULL) AND ("responded_by_manager_id" IS NOT NULL) AND ("responded_at" IS NOT NULL)))),
    CONSTRAINT "facility_feedbacks_response_not_blank" CHECK ((("manager_response" IS NULL) OR ("length"(TRIM(BOTH FROM "manager_response")) > 0))),
    CONSTRAINT "facility_feedbacks_status_valid" CHECK (("status" = ANY (ARRAY['open'::"text", 'in_review'::"text", 'responded'::"text", 'closed'::"text"]))),
    CONSTRAINT "facility_feedbacks_subject_not_blank" CHECK (("length"(TRIM(BOTH FROM "subject")) > 0))
);


ALTER TABLE "public"."facility_feedbacks" OWNER TO "postgres";


COMMENT ON TABLE "public"."facility_feedbacks" IS 'Member feedback about a gym facility. Managers and owners of that facility can read and respond.';



COMMENT ON COLUMN "public"."facility_feedbacks"."status" IS 'Feedback lifecycle: open, in_review, responded, or closed.';



COMMENT ON COLUMN "public"."facility_feedbacks"."manager_response" IS 'Response sent by a manager or owner to the member feedback.';



CREATE TABLE IF NOT EXISTS "public"."facility_managers" (
    "facility_id" "uuid" NOT NULL,
    "manager_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."facility_managers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."facility_pts" (
    "facility_id" "uuid" NOT NULL,
    "pt_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "assigned_by_manager_id" "uuid"
);


ALTER TABLE "public"."facility_pts" OWNER TO "postgres";


COMMENT ON TABLE "public"."facility_pts" IS 'Maps gym facilities to PT login users. One facility can have many PTs; each PT belongs to one facility.';



COMMENT ON COLUMN "public"."facility_pts"."facility_id" IS 'Facility that owns the PT assignment.';



COMMENT ON COLUMN "public"."facility_pts"."pt_id" IS 'User with role pt assigned to the facility.';



COMMENT ON COLUMN "public"."facility_pts"."assigned_by_manager_id" IS 'Manager or owner user who assigned the PT, when available.';



CREATE TABLE IF NOT EXISTS "public"."gym_equipments" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "room_id" "uuid",
    "name" "text" NOT NULL,
    "category" "text",
    "equipment_code" "text" NOT NULL,
    "serial_number" "text",
    "brand" "text",
    "model" "text",
    "description" "text",
    "purchase_date" "date",
    "purchase_price" numeric(12,2),
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "gym_equipments_category_not_blank" CHECK ((("category" IS NULL) OR ("length"(TRIM(BOTH FROM "category")) > 0))),
    CONSTRAINT "gym_equipments_code_not_blank" CHECK (("length"(TRIM(BOTH FROM "equipment_code")) > 0)),
    CONSTRAINT "gym_equipments_name_not_blank" CHECK (("length"(TRIM(BOTH FROM "name")) > 0)),
    CONSTRAINT "gym_equipments_purchase_price_not_negative" CHECK ((("purchase_price" IS NULL) OR ("purchase_price" >= (0)::numeric))),
    CONSTRAINT "gym_equipments_serial_number_not_blank" CHECK ((("serial_number" IS NULL) OR ("length"(TRIM(BOTH FROM "serial_number")) > 0))),
    CONSTRAINT "gym_equipments_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'maintenance'::"text", 'broken'::"text", 'retired'::"text"])))
);


ALTER TABLE "public"."gym_equipments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."gym_facilities" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "owner_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "address" "text" NOT NULL,
    "phone" "text",
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "gym_facilities_address_not_blank" CHECK (("length"(TRIM(BOTH FROM "address")) > 0)),
    CONSTRAINT "gym_facilities_name_not_blank" CHECK (("length"(TRIM(BOTH FROM "name")) > 0))
);


ALTER TABLE "public"."gym_facilities" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."membership_package_rooms" (
    "package_id" "uuid" NOT NULL,
    "room_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."membership_package_rooms" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_package_rooms" IS 'Rooms that a membership package can access. Rooms must belong to the same facility as the package.';



CREATE TABLE IF NOT EXISTS "public"."membership_packages" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "price" numeric(12,2) NOT NULL,
    "has_pt" boolean DEFAULT false NOT NULL,
    "duration_days" integer,
    "session_count" integer,
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "release_date" "date",
    "end_date" "date",
    CONSTRAINT "membership_packages_availability_dates_valid" CHECK ((("release_date" IS NULL) OR ("end_date" IS NULL) OR ("release_date" <= "end_date"))),
    CONSTRAINT "membership_packages_duration_or_sessions" CHECK (((("has_pt" = false) AND ("duration_days" IS NOT NULL) AND ("duration_days" > 0) AND ("session_count" IS NULL)) OR (("has_pt" = true) AND ("session_count" IS NOT NULL) AND ("session_count" > 0) AND ("duration_days" IS NULL)))),
    CONSTRAINT "membership_packages_name_not_blank" CHECK (("length"(TRIM(BOTH FROM "name")) > 0)),
    CONSTRAINT "membership_packages_price_nonnegative" CHECK (("price" >= (0)::numeric)),
    CONSTRAINT "membership_packages_status_valid" CHECK (("status" = ANY (ARRAY['active'::"text", 'inactive'::"text", 'archived'::"text"])))
);


ALTER TABLE "public"."membership_packages" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_packages" IS 'Membership packages offered by a gym facility. Non-PT packages use duration_days; PT packages use session_count.';



COMMENT ON COLUMN "public"."membership_packages"."has_pt" IS 'When true, the package is PT-based and uses session_count instead of duration_days.';



COMMENT ON COLUMN "public"."membership_packages"."duration_days" IS 'Required for non-PT packages. Must be null for PT packages.';



COMMENT ON COLUMN "public"."membership_packages"."session_count" IS 'Required for PT packages. Must be null for non-PT packages.';



COMMENT ON COLUMN "public"."membership_packages"."release_date" IS 'Optional date when this membership package should become available.';



COMMENT ON COLUMN "public"."membership_packages"."end_date" IS 'Optional date when this membership package should stop being available.';



CREATE TABLE IF NOT EXISTS "public"."membership_payments" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "subscription_id" "uuid" NOT NULL,
    "member_id" "uuid" NOT NULL,
    "amount" numeric(12,2) NOT NULL,
    "method" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "paid_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "payer_name" "text",
    "payer_phone" "text",
    "cardholder_name" "text",
    "card_last_four" "text",
    "card_expiry" "text",
    CONSTRAINT "membership_payments_amount_nonnegative" CHECK (("amount" >= (0)::numeric)),
    CONSTRAINT "membership_payments_card_expiry_format" CHECK ((("card_expiry" IS NULL) OR ("card_expiry" ~ '^(0[1-9]|1[0-2])/[0-9]{2}$'::"text"))),
    CONSTRAINT "membership_payments_card_last_four_digits" CHECK ((("card_last_four" IS NULL) OR ("card_last_four" ~ '^[0-9]{4}$'::"text"))),
    CONSTRAINT "membership_payments_method_valid" CHECK ((("method" IS NULL) OR ("method" = ANY (ARRAY['cash'::"text", 'bank_transfer'::"text", 'card'::"text", 'e_wallet'::"text", 'other'::"text"])))),
    CONSTRAINT "membership_payments_paid_at_required" CHECK ((("status" <> 'paid'::"text") OR ("paid_at" IS NOT NULL))),
    CONSTRAINT "membership_payments_status_valid" CHECK (("status" = ANY (ARRAY['pending'::"text", 'paid'::"text", 'failed'::"text", 'cancelled'::"text", 'refunded'::"text"])))
);


ALTER TABLE "public"."membership_payments" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_payments" IS 'Payment attempts for membership subscriptions. A paid payment activates the subscription.';



COMMENT ON COLUMN "public"."membership_payments"."payer_name" IS 'Name collected for cash payments.';



COMMENT ON COLUMN "public"."membership_payments"."payer_phone" IS 'Phone number collected for cash payments.';



COMMENT ON COLUMN "public"."membership_payments"."cardholder_name" IS 'Cardholder name collected at checkout; full card numbers are not stored.';



COMMENT ON COLUMN "public"."membership_payments"."card_last_four" IS 'Last four digits of the card collected at checkout.';



COMMENT ON COLUMN "public"."membership_payments"."card_expiry" IS 'Card expiry collected at checkout in MM/YY format.';



CREATE TABLE IF NOT EXISTS "public"."membership_pt_assignment_schedule_slots" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "assignment_id" "uuid" NOT NULL,
    "day_of_week" integer NOT NULL,
    "start_time" time without time zone NOT NULL,
    "end_time" time without time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "membership_pt_assignment_schedule_slots_day_valid" CHECK ((("day_of_week" >= 0) AND ("day_of_week" <= 6))),
    CONSTRAINT "membership_pt_assignment_schedule_slots_time_valid" CHECK (("start_time" < "end_time"))
);


ALTER TABLE "public"."membership_pt_assignment_schedule_slots" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_pt_assignment_schedule_slots" IS 'Manager-proposed weekly schedule for a PT assignment before the member pays. day_of_week uses 0 = Sunday through 6 = Saturday.';



CREATE TABLE IF NOT EXISTS "public"."membership_pt_assignments" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "subscription_id" "uuid" NOT NULL,
    "pt_id" "uuid" NOT NULL,
    "assigned_by_manager_id" "uuid",
    "status" "text" DEFAULT 'pending_member_decision'::"text" NOT NULL,
    "member_response_note" "text",
    "assigned_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "member_decided_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "schedule_starts_on" "date",
    "schedule_timezone" "text" DEFAULT 'Asia/Ho_Chi_Minh'::"text" NOT NULL,
    "schedule_note" "text",
    CONSTRAINT "membership_pt_assignments_response_note_not_blank" CHECK ((("member_response_note" IS NULL) OR ("length"(TRIM(BOTH FROM "member_response_note")) > 0))),
    CONSTRAINT "membership_pt_assignments_schedule_note_not_blank" CHECK ((("schedule_note" IS NULL) OR ("length"(TRIM(BOTH FROM "schedule_note")) > 0))),
    CONSTRAINT "membership_pt_assignments_schedule_timezone_not_blank" CHECK (("length"(TRIM(BOTH FROM "schedule_timezone")) > 0)),
    CONSTRAINT "membership_pt_assignments_status_valid" CHECK (("status" = ANY (ARRAY['pending_member_decision'::"text", 'accepted'::"text", 'rejected'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."membership_pt_assignments" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_pt_assignments" IS 'PT assignment attempts for a PT subscription. Rejected assignments are kept for history.';



COMMENT ON COLUMN "public"."membership_pt_assignments"."schedule_starts_on" IS 'Local calendar date from which generated PT sessions may start after payment.';



COMMENT ON COLUMN "public"."membership_pt_assignments"."schedule_timezone" IS 'Timezone used to convert manager schedule days and times into generated session timestamps.';



COMMENT ON COLUMN "public"."membership_pt_assignments"."schedule_note" IS 'Optional manager note shown with the proposed PT schedule.';



CREATE TABLE IF NOT EXISTS "public"."membership_pt_preference_time_slots" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "pt_preference_id" "uuid" NOT NULL,
    "day_of_week" integer NOT NULL,
    "start_time" time without time zone NOT NULL,
    "end_time" time without time zone NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "membership_pt_preference_time_slots_day_valid" CHECK ((("day_of_week" >= 0) AND ("day_of_week" <= 6))),
    CONSTRAINT "membership_pt_preference_time_slots_time_valid" CHECK (("start_time" < "end_time"))
);


ALTER TABLE "public"."membership_pt_preference_time_slots" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_pt_preference_time_slots" IS 'Availability windows submitted by a member for PT assignment. day_of_week uses 0 = Sunday through 6 = Saturday.';



CREATE TABLE IF NOT EXISTS "public"."membership_pt_preferences" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "subscription_id" "uuid" NOT NULL,
    "preferred_pt_id" "uuid",
    "preferred_pt_gender" "text" DEFAULT 'no_preference'::"text" NOT NULL,
    "sessions_per_week" integer NOT NULL,
    "training_goal" "text",
    "experience_level" "text" DEFAULT 'no_preference'::"text" NOT NULL,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "membership_pt_preferences_experience_level_valid" CHECK (("experience_level" = ANY (ARRAY['no_preference'::"text", 'beginner'::"text", 'intermediate'::"text", 'advanced'::"text"]))),
    CONSTRAINT "membership_pt_preferences_gender_valid" CHECK (("preferred_pt_gender" = ANY (ARRAY['no_preference'::"text", 'male'::"text", 'female'::"text"]))),
    CONSTRAINT "membership_pt_preferences_sessions_per_week_valid" CHECK ((("sessions_per_week" >= 1) AND ("sessions_per_week" <= 7))),
    CONSTRAINT "membership_pt_preferences_training_goal_not_blank" CHECK ((("training_goal" IS NULL) OR ("length"(TRIM(BOTH FROM "training_goal")) > 0)))
);


ALTER TABLE "public"."membership_pt_preferences" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_pt_preferences" IS 'Member preferences for PT package setup, such as preferred PT, gender, weekly frequency, and goals.';



CREATE TABLE IF NOT EXISTS "public"."membership_pt_sessions" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "subscription_id" "uuid" NOT NULL,
    "assignment_id" "uuid" NOT NULL,
    "member_id" "uuid" NOT NULL,
    "pt_id" "uuid" NOT NULL,
    "session_number" integer NOT NULL,
    "starts_at" timestamp with time zone NOT NULL,
    "ends_at" timestamp with time zone NOT NULL,
    "status" "text" DEFAULT 'scheduled'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "membership_pt_sessions_session_number_positive" CHECK (("session_number" > 0)),
    CONSTRAINT "membership_pt_sessions_status_valid" CHECK (("status" = ANY (ARRAY['scheduled'::"text", 'completed'::"text", 'cancelled'::"text", 'missed'::"text", 'rescheduled'::"text"]))),
    CONSTRAINT "membership_pt_sessions_time_valid" CHECK (("starts_at" < "ends_at"))
);


ALTER TABLE "public"."membership_pt_sessions" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_pt_sessions" IS 'Actual dated PT sessions generated only after a PT subscription is active.';



COMMENT ON COLUMN "public"."membership_pt_sessions"."session_number" IS 'Sequential session number within the accepted PT assignment.';



CREATE TABLE IF NOT EXISTS "public"."membership_subscriptions" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "member_id" "uuid" NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "package_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'pending_payment'::"text" NOT NULL,
    "base_price" numeric(12,2) DEFAULT 0 NOT NULL,
    "discount_amount" numeric(12,2) DEFAULT 0 NOT NULL,
    "final_price" numeric(12,2) DEFAULT 0 NOT NULL,
    "has_pt_snapshot" boolean DEFAULT false NOT NULL,
    "duration_days_snapshot" integer,
    "session_count_snapshot" integer,
    "activated_at" timestamp with time zone,
    "starts_at" timestamp with time zone,
    "expires_at" timestamp with time zone,
    "cancelled_at" timestamp with time zone,
    "cancelled_reason" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "membership_subscriptions_money_valid" CHECK ((("base_price" >= (0)::numeric) AND ("discount_amount" >= (0)::numeric) AND ("discount_amount" <= "base_price") AND ("final_price" = ("base_price" - "discount_amount")))),
    CONSTRAINT "membership_subscriptions_snapshot_valid" CHECK (((("has_pt_snapshot" = false) AND ("duration_days_snapshot" IS NOT NULL) AND ("duration_days_snapshot" > 0) AND ("session_count_snapshot" IS NULL)) OR (("has_pt_snapshot" = true) AND ("session_count_snapshot" IS NOT NULL) AND ("session_count_snapshot" > 0) AND ("duration_days_snapshot" IS NULL)))),
    CONSTRAINT "membership_subscriptions_status_valid" CHECK (("status" = ANY (ARRAY['pending_pt_setup'::"text", 'pending_payment'::"text", 'active'::"text", 'expired'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."membership_subscriptions" OWNER TO "postgres";


COMMENT ON TABLE "public"."membership_subscriptions" IS 'Member package subscriptions. Non-PT subscriptions go directly to payment; PT subscriptions wait for PT setup and member acceptance.';



COMMENT ON COLUMN "public"."membership_subscriptions"."status" IS 'Lifecycle status: pending_pt_setup, pending_payment, active, expired, or cancelled.';



COMMENT ON COLUMN "public"."membership_subscriptions"."has_pt_snapshot" IS 'Snapshot copied from the package when the subscription is created.';



COMMENT ON COLUMN "public"."membership_subscriptions"."duration_days_snapshot" IS 'Copied from a non-PT package at subscription time.';



COMMENT ON COLUMN "public"."membership_subscriptions"."session_count_snapshot" IS 'Copied from a PT package at subscription time.';



CREATE TABLE IF NOT EXISTS "public"."pt_session_feedbacks" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "session_id" "uuid" NOT NULL,
    "subscription_id" "uuid" NOT NULL,
    "member_id" "uuid" NOT NULL,
    "pt_id" "uuid" NOT NULL,
    "feedback" "text" NOT NULL,
    "rating" integer,
    "next_steps" "text",
    "status" "text" DEFAULT 'sent'::"text" NOT NULL,
    "sent_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "member_read_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "pt_session_feedbacks_feedback_not_blank" CHECK (("length"(TRIM(BOTH FROM "feedback")) > 0)),
    CONSTRAINT "pt_session_feedbacks_next_steps_not_blank" CHECK ((("next_steps" IS NULL) OR ("length"(TRIM(BOTH FROM "next_steps")) > 0))),
    CONSTRAINT "pt_session_feedbacks_rating_valid" CHECK ((("rating" IS NULL) OR (("rating" >= 1) AND ("rating" <= 5)))),
    CONSTRAINT "pt_session_feedbacks_read_status_has_timestamp" CHECK ((("status" <> 'read'::"text") OR ("member_read_at" IS NOT NULL))),
    CONSTRAINT "pt_session_feedbacks_status_valid" CHECK (("status" = ANY (ARRAY['sent'::"text", 'read'::"text", 'archived'::"text"])))
);


ALTER TABLE "public"."pt_session_feedbacks" OWNER TO "postgres";


COMMENT ON TABLE "public"."pt_session_feedbacks" IS 'Feedback sent by a PT to a member for one dated PT session.';



COMMENT ON COLUMN "public"."pt_session_feedbacks"."session_id" IS 'One PT feedback record is allowed per PT session.';



CREATE TABLE IF NOT EXISTS "public"."rooms" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "rooms_name_not_blank" CHECK (("length"(TRIM(BOTH FROM "name")) > 0)),
    CONSTRAINT "rooms_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'maintenance'::"text", 'closed'::"text"])))
);


ALTER TABLE "public"."rooms" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staffs" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "phone" "text",
    "avatar_url" "text",
    "role" "text",
    "note" "text",
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "hired_at" "date",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "staffs_full_name_not_blank" CHECK (("length"(TRIM(BOTH FROM "full_name")) > 0)),
    CONSTRAINT "staffs_role_not_blank" CHECK ((("role" IS NULL) OR ("length"(TRIM(BOTH FROM "role")) > 0))),
    CONSTRAINT "staffs_status_check" CHECK (("status" = ANY (ARRAY['active'::"text", 'inactive'::"text", 'on_leave'::"text", 'terminated'::"text"])))
);


ALTER TABLE "public"."staffs" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."users" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "account_id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "phone" "text",
    "avatar_url" "text",
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "users_full_name_not_blank" CHECK (("length"(TRIM(BOTH FROM "full_name")) > 0)),
    CONSTRAINT "users_role_check" CHECK (("role" = ANY (ARRAY['member'::"text", 'manager'::"text", 'owner'::"text", 'pt'::"text"])))
);


ALTER TABLE "public"."users" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."voucher_redemptions" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "voucher_id" "uuid" NOT NULL,
    "member_id" "uuid" NOT NULL,
    "subscription_id" "uuid" NOT NULL,
    "discount_amount" numeric(12,2) DEFAULT 0 NOT NULL,
    "redeemed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "voucher_redemptions_discount_nonnegative" CHECK (("discount_amount" >= (0)::numeric))
);


ALTER TABLE "public"."voucher_redemptions" OWNER TO "postgres";


COMMENT ON TABLE "public"."voucher_redemptions" IS 'Records voucher usage for subscriptions. voucher max_redemptions limits total usage per code.';



CREATE TABLE IF NOT EXISTS "public"."vouchers" (
    "id" "uuid" DEFAULT "extensions"."gen_random_uuid"() NOT NULL,
    "facility_id" "uuid" NOT NULL,
    "code" "text" NOT NULL,
    "discount_type" "text" NOT NULL,
    "percentage" numeric(5,2),
    "amount" numeric(12,2),
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "starts_at" timestamp with time zone,
    "expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "max_redemptions" integer DEFAULT 1 NOT NULL,
    CONSTRAINT "vouchers_code_format" CHECK ((("code" = "upper"(TRIM(BOTH FROM "code"))) AND ("length"("code") > 0))),
    CONSTRAINT "vouchers_date_range_valid" CHECK ((("starts_at" IS NULL) OR ("expires_at" IS NULL) OR ("starts_at" < "expires_at"))),
    CONSTRAINT "vouchers_discount_type_valid" CHECK (("discount_type" = ANY (ARRAY['percentage'::"text", 'amount'::"text"]))),
    CONSTRAINT "vouchers_discount_value_valid" CHECK (((("discount_type" = 'percentage'::"text") AND ("percentage" IS NOT NULL) AND ("percentage" > (0)::numeric) AND ("percentage" <= (100)::numeric) AND ("amount" IS NULL)) OR (("discount_type" = 'amount'::"text") AND ("amount" IS NOT NULL) AND ("amount" > (0)::numeric) AND ("percentage" IS NULL)))),
    CONSTRAINT "vouchers_max_redemptions_positive" CHECK (("max_redemptions" > 0)),
    CONSTRAINT "vouchers_status_valid" CHECK (("status" = ANY (ARRAY['active'::"text", 'disabled'::"text", 'expired'::"text"])))
);


ALTER TABLE "public"."vouchers" OWNER TO "postgres";


COMMENT ON TABLE "public"."vouchers" IS 'Discount codes with a configurable maximum number of redemptions.';



COMMENT ON COLUMN "public"."vouchers"."code" IS 'Uppercase, trimmed voucher code. Codes are globally unique.';



COMMENT ON COLUMN "public"."vouchers"."max_redemptions" IS 'Maximum number of subscriptions that may redeem this voucher code.';



ALTER TABLE ONLY "public"."accounts"
    ADD CONSTRAINT "accounts_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."accounts"
    ADD CONSTRAINT "accounts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."equipment_issue_reports"
    ADD CONSTRAINT "equipment_issue_reports_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."facility_feedbacks"
    ADD CONSTRAINT "facility_feedbacks_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."facility_managers"
    ADD CONSTRAINT "facility_managers_pkey" PRIMARY KEY ("facility_id", "manager_id");



ALTER TABLE ONLY "public"."facility_pts"
    ADD CONSTRAINT "facility_pts_one_facility_per_pt" UNIQUE ("pt_id");



ALTER TABLE ONLY "public"."facility_pts"
    ADD CONSTRAINT "facility_pts_pkey" PRIMARY KEY ("facility_id", "pt_id");



ALTER TABLE ONLY "public"."gym_equipments"
    ADD CONSTRAINT "gym_equipments_facility_code_unique" UNIQUE ("facility_id", "equipment_code");



ALTER TABLE ONLY "public"."gym_equipments"
    ADD CONSTRAINT "gym_equipments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."gym_equipments"
    ADD CONSTRAINT "gym_equipments_serial_number_key" UNIQUE ("serial_number");



ALTER TABLE ONLY "public"."gym_facilities"
    ADD CONSTRAINT "gym_facilities_owner_id_key" UNIQUE ("owner_id");



ALTER TABLE ONLY "public"."gym_facilities"
    ADD CONSTRAINT "gym_facilities_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_package_rooms"
    ADD CONSTRAINT "membership_package_rooms_pkey" PRIMARY KEY ("package_id", "room_id");



ALTER TABLE ONLY "public"."membership_packages"
    ADD CONSTRAINT "membership_packages_facility_name_unique" UNIQUE ("facility_id", "name");



ALTER TABLE ONLY "public"."membership_packages"
    ADD CONSTRAINT "membership_packages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_payments"
    ADD CONSTRAINT "membership_payments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_pt_assignment_schedule_slots"
    ADD CONSTRAINT "membership_pt_assignment_schedule_slots_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_pt_assignment_schedule_slots"
    ADD CONSTRAINT "membership_pt_assignment_schedule_slots_unique" UNIQUE ("assignment_id", "day_of_week", "start_time", "end_time");



ALTER TABLE ONLY "public"."membership_pt_assignments"
    ADD CONSTRAINT "membership_pt_assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_pt_preference_time_slots"
    ADD CONSTRAINT "membership_pt_preference_time_slots_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_pt_preference_time_slots"
    ADD CONSTRAINT "membership_pt_preference_time_slots_unique" UNIQUE ("pt_preference_id", "day_of_week", "start_time", "end_time");



ALTER TABLE ONLY "public"."membership_pt_preferences"
    ADD CONSTRAINT "membership_pt_preferences_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_pt_preferences"
    ADD CONSTRAINT "membership_pt_preferences_subscription_unique" UNIQUE ("subscription_id");



ALTER TABLE ONLY "public"."membership_pt_sessions"
    ADD CONSTRAINT "membership_pt_sessions_assignment_session_unique" UNIQUE ("assignment_id", "session_number");



ALTER TABLE ONLY "public"."membership_pt_sessions"
    ADD CONSTRAINT "membership_pt_sessions_assignment_time_unique" UNIQUE ("assignment_id", "starts_at", "ends_at");



ALTER TABLE ONLY "public"."membership_pt_sessions"
    ADD CONSTRAINT "membership_pt_sessions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_subscriptions"
    ADD CONSTRAINT "membership_subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."pt_session_feedbacks"
    ADD CONSTRAINT "pt_session_feedbacks_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."pt_session_feedbacks"
    ADD CONSTRAINT "pt_session_feedbacks_session_unique" UNIQUE ("session_id");



ALTER TABLE ONLY "public"."rooms"
    ADD CONSTRAINT "rooms_facility_name_unique" UNIQUE ("facility_id", "name");



ALTER TABLE ONLY "public"."rooms"
    ADD CONSTRAINT "rooms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staffs"
    ADD CONSTRAINT "staffs_facility_phone_unique" UNIQUE ("facility_id", "phone");



ALTER TABLE ONLY "public"."staffs"
    ADD CONSTRAINT "staffs_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "user_phone_unique" UNIQUE ("phone");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_account_id_key" UNIQUE ("account_id");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."voucher_redemptions"
    ADD CONSTRAINT "voucher_redemptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."voucher_redemptions"
    ADD CONSTRAINT "voucher_redemptions_subscription_unique" UNIQUE ("subscription_id");



ALTER TABLE ONLY "public"."vouchers"
    ADD CONSTRAINT "vouchers_code_unique" UNIQUE ("code");



ALTER TABLE ONLY "public"."vouchers"
    ADD CONSTRAINT "vouchers_pkey" PRIMARY KEY ("id");



CREATE INDEX "accounts_status_idx" ON "public"."accounts" USING "btree" ("status");



CREATE INDEX "equipment_issue_reports_equipment_created_idx" ON "public"."equipment_issue_reports" USING "btree" ("equipment_id", "created_at" DESC);



CREATE INDEX "equipment_issue_reports_facility_id_idx" ON "public"."equipment_issue_reports" USING "btree" ("facility_id");



CREATE INDEX "equipment_issue_reports_reported_by_manager_id_idx" ON "public"."equipment_issue_reports" USING "btree" ("reported_by_manager_id");



CREATE INDEX "facility_feedbacks_created_at_idx" ON "public"."facility_feedbacks" USING "btree" ("created_at" DESC);



CREATE INDEX "facility_feedbacks_facility_id_idx" ON "public"."facility_feedbacks" USING "btree" ("facility_id");



CREATE INDEX "facility_feedbacks_member_id_idx" ON "public"."facility_feedbacks" USING "btree" ("member_id");



CREATE INDEX "facility_feedbacks_responded_by_manager_id_idx" ON "public"."facility_feedbacks" USING "btree" ("responded_by_manager_id");



CREATE INDEX "facility_feedbacks_status_idx" ON "public"."facility_feedbacks" USING "btree" ("status");



CREATE INDEX "facility_managers_facility_id_idx" ON "public"."facility_managers" USING "btree" ("facility_id");



CREATE INDEX "facility_managers_manager_id_idx" ON "public"."facility_managers" USING "btree" ("manager_id");



CREATE INDEX "facility_pts_assigned_by_manager_id_idx" ON "public"."facility_pts" USING "btree" ("assigned_by_manager_id");



CREATE INDEX "gym_equipments_category_idx" ON "public"."gym_equipments" USING "btree" ("category");



CREATE INDEX "gym_equipments_facility_id_idx" ON "public"."gym_equipments" USING "btree" ("facility_id");



CREATE INDEX "gym_equipments_room_id_idx" ON "public"."gym_equipments" USING "btree" ("room_id");



CREATE INDEX "gym_equipments_status_idx" ON "public"."gym_equipments" USING "btree" ("status");



CREATE INDEX "gym_facilities_owner_id_idx" ON "public"."gym_facilities" USING "btree" ("owner_id");



CREATE INDEX "membership_package_rooms_room_id_idx" ON "public"."membership_package_rooms" USING "btree" ("room_id");



CREATE INDEX "membership_packages_facility_id_idx" ON "public"."membership_packages" USING "btree" ("facility_id");



CREATE INDEX "membership_packages_status_idx" ON "public"."membership_packages" USING "btree" ("status");



CREATE INDEX "membership_payments_member_id_idx" ON "public"."membership_payments" USING "btree" ("member_id");



CREATE UNIQUE INDEX "membership_payments_one_paid_idx" ON "public"."membership_payments" USING "btree" ("subscription_id") WHERE ("status" = 'paid'::"text");



CREATE INDEX "membership_payments_subscription_id_idx" ON "public"."membership_payments" USING "btree" ("subscription_id");



CREATE INDEX "membership_pt_assignment_schedule_slots_assignment_id_idx" ON "public"."membership_pt_assignment_schedule_slots" USING "btree" ("assignment_id");



CREATE INDEX "membership_pt_assignments_assigned_by_manager_id_idx" ON "public"."membership_pt_assignments" USING "btree" ("assigned_by_manager_id");



CREATE UNIQUE INDEX "membership_pt_assignments_one_accepted_idx" ON "public"."membership_pt_assignments" USING "btree" ("subscription_id") WHERE ("status" = 'accepted'::"text");



CREATE UNIQUE INDEX "membership_pt_assignments_one_pending_idx" ON "public"."membership_pt_assignments" USING "btree" ("subscription_id") WHERE ("status" = 'pending_member_decision'::"text");



CREATE INDEX "membership_pt_assignments_pt_id_idx" ON "public"."membership_pt_assignments" USING "btree" ("pt_id");



CREATE INDEX "membership_pt_preference_time_slots_preference_id_idx" ON "public"."membership_pt_preference_time_slots" USING "btree" ("pt_preference_id");



CREATE INDEX "membership_pt_preferences_preferred_pt_id_idx" ON "public"."membership_pt_preferences" USING "btree" ("preferred_pt_id");



CREATE INDEX "membership_pt_sessions_assignment_id_idx" ON "public"."membership_pt_sessions" USING "btree" ("assignment_id");



CREATE INDEX "membership_pt_sessions_member_id_idx" ON "public"."membership_pt_sessions" USING "btree" ("member_id");



CREATE INDEX "membership_pt_sessions_pt_id_idx" ON "public"."membership_pt_sessions" USING "btree" ("pt_id");



CREATE INDEX "membership_pt_sessions_starts_at_idx" ON "public"."membership_pt_sessions" USING "btree" ("starts_at");



CREATE INDEX "membership_pt_sessions_status_idx" ON "public"."membership_pt_sessions" USING "btree" ("status");



CREATE INDEX "membership_pt_sessions_subscription_id_idx" ON "public"."membership_pt_sessions" USING "btree" ("subscription_id");



CREATE INDEX "membership_subscriptions_facility_id_idx" ON "public"."membership_subscriptions" USING "btree" ("facility_id");



CREATE INDEX "membership_subscriptions_member_id_idx" ON "public"."membership_subscriptions" USING "btree" ("member_id");



CREATE INDEX "membership_subscriptions_package_id_idx" ON "public"."membership_subscriptions" USING "btree" ("package_id");



CREATE INDEX "membership_subscriptions_status_idx" ON "public"."membership_subscriptions" USING "btree" ("status");



CREATE INDEX "pt_session_feedbacks_member_id_idx" ON "public"."pt_session_feedbacks" USING "btree" ("member_id");



CREATE INDEX "pt_session_feedbacks_pt_id_idx" ON "public"."pt_session_feedbacks" USING "btree" ("pt_id");



CREATE INDEX "pt_session_feedbacks_sent_at_idx" ON "public"."pt_session_feedbacks" USING "btree" ("sent_at" DESC);



CREATE INDEX "pt_session_feedbacks_status_idx" ON "public"."pt_session_feedbacks" USING "btree" ("status");



CREATE INDEX "pt_session_feedbacks_subscription_id_idx" ON "public"."pt_session_feedbacks" USING "btree" ("subscription_id");



CREATE INDEX "rooms_facility_id_idx" ON "public"."rooms" USING "btree" ("facility_id");



CREATE INDEX "rooms_status_idx" ON "public"."rooms" USING "btree" ("status");



CREATE INDEX "staffs_facility_id_idx" ON "public"."staffs" USING "btree" ("facility_id");



CREATE INDEX "staffs_role_idx" ON "public"."staffs" USING "btree" ("role");



CREATE INDEX "staffs_status_idx" ON "public"."staffs" USING "btree" ("status");



CREATE INDEX "users_account_id_idx" ON "public"."users" USING "btree" ("account_id");



CREATE INDEX "users_role_idx" ON "public"."users" USING "btree" ("role");



CREATE INDEX "voucher_redemptions_member_id_idx" ON "public"."voucher_redemptions" USING "btree" ("member_id");



CREATE INDEX "voucher_redemptions_voucher_id_idx" ON "public"."voucher_redemptions" USING "btree" ("voucher_id");



CREATE INDEX "vouchers_facility_id_idx" ON "public"."vouchers" USING "btree" ("facility_id");



CREATE INDEX "vouchers_status_idx" ON "public"."vouchers" USING "btree" ("status");



CREATE OR REPLACE TRIGGER "accounts_hash_password" BEFORE INSERT OR UPDATE OF "password_hash" ON "public"."accounts" FOR EACH ROW EXECUTE FUNCTION "public"."hash_account_password"();



CREATE OR REPLACE TRIGGER "accounts_set_updated_at" BEFORE UPDATE ON "public"."accounts" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "apply_membership_payment_status_on_write" AFTER INSERT OR UPDATE ON "public"."membership_payments" FOR EACH ROW EXECUTE FUNCTION "private"."apply_membership_payment_status"();



CREATE OR REPLACE TRIGGER "apply_membership_pt_assignment_status_on_write" AFTER INSERT OR UPDATE ON "public"."membership_pt_assignments" FOR EACH ROW EXECUTE FUNCTION "private"."apply_membership_pt_assignment_status"();



CREATE OR REPLACE TRIGGER "apply_voucher_redemption_on_write" AFTER INSERT ON "public"."voucher_redemptions" FOR EACH ROW EXECUTE FUNCTION "private"."apply_voucher_redemption"();



CREATE OR REPLACE TRIGGER "ensure_facility_feedback_integrity_on_write" BEFORE INSERT OR UPDATE ON "public"."facility_feedbacks" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_facility_feedback_integrity"();



CREATE OR REPLACE TRIGGER "ensure_facility_pt_roles_on_write" BEFORE INSERT OR UPDATE ON "public"."facility_pts" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_facility_pt_roles"();



CREATE OR REPLACE TRIGGER "ensure_membership_package_room_facility_on_write" BEFORE INSERT OR UPDATE ON "public"."membership_package_rooms" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_membership_package_room_facility"();



CREATE OR REPLACE TRIGGER "ensure_membership_payment_integrity_on_write" BEFORE INSERT OR UPDATE ON "public"."membership_payments" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_membership_payment_integrity"();



CREATE OR REPLACE TRIGGER "ensure_membership_pt_assignment_integrity_on_write" BEFORE INSERT OR UPDATE ON "public"."membership_pt_assignments" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_membership_pt_assignment_integrity"();



CREATE OR REPLACE TRIGGER "ensure_membership_pt_assignment_schedule_slot_integrity_on_writ" BEFORE INSERT OR UPDATE ON "public"."membership_pt_assignment_schedule_slots" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_membership_pt_assignment_schedule_slot_integrity"();



CREATE OR REPLACE TRIGGER "ensure_membership_pt_preference_integrity_on_write" BEFORE INSERT OR UPDATE ON "public"."membership_pt_preferences" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_membership_pt_preference_integrity"();



CREATE OR REPLACE TRIGGER "ensure_membership_pt_session_integrity_on_write" BEFORE INSERT OR UPDATE ON "public"."membership_pt_sessions" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_membership_pt_session_integrity"();



CREATE OR REPLACE TRIGGER "ensure_membership_subscription_integrity_on_write" BEFORE INSERT OR UPDATE ON "public"."membership_subscriptions" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_membership_subscription_integrity"();



CREATE OR REPLACE TRIGGER "ensure_pt_session_feedback_integrity_on_write" BEFORE INSERT OR UPDATE ON "public"."pt_session_feedbacks" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_pt_session_feedback_integrity"();



CREATE OR REPLACE TRIGGER "ensure_voucher_redemption_limit_on_write" BEFORE INSERT OR UPDATE OF "voucher_id" ON "public"."voucher_redemptions" FOR EACH ROW EXECUTE FUNCTION "private"."ensure_voucher_redemption_limit"();



CREATE OR REPLACE TRIGGER "generate_membership_pt_sessions_on_activation" AFTER UPDATE OF "status" ON "public"."membership_subscriptions" FOR EACH ROW WHEN ((("new"."status" = 'active'::"text") AND ("old"."status" IS DISTINCT FROM "new"."status") AND ("new"."has_pt_snapshot" = true))) EXECUTE FUNCTION "private"."generate_membership_pt_sessions"();



CREATE OR REPLACE TRIGGER "gym_equipments_set_updated_at" BEFORE UPDATE ON "public"."gym_equipments" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "gym_facilities_set_updated_at" BEFORE UPDATE ON "public"."gym_facilities" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "prepare_voucher_redemption_on_write" BEFORE INSERT ON "public"."voucher_redemptions" FOR EACH ROW EXECUTE FUNCTION "private"."prepare_voucher_redemption"();



CREATE OR REPLACE TRIGGER "rooms_set_updated_at" BEFORE UPDATE ON "public"."rooms" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_facility_feedbacks_updated_at" BEFORE UPDATE ON "public"."facility_feedbacks" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_membership_payments_updated_at" BEFORE UPDATE ON "public"."membership_payments" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_membership_pt_assignments_updated_at" BEFORE UPDATE ON "public"."membership_pt_assignments" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_membership_pt_preferences_updated_at" BEFORE UPDATE ON "public"."membership_pt_preferences" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_membership_pt_sessions_updated_at" BEFORE UPDATE ON "public"."membership_pt_sessions" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_membership_subscriptions_updated_at" BEFORE UPDATE ON "public"."membership_subscriptions" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_pt_session_feedbacks_updated_at" BEFORE UPDATE ON "public"."pt_session_feedbacks" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "set_vouchers_updated_at" BEFORE UPDATE ON "public"."vouchers" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "staffs_set_updated_at" BEFORE UPDATE ON "public"."staffs" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



CREATE OR REPLACE TRIGGER "users_set_updated_at" BEFORE UPDATE ON "public"."users" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();



ALTER TABLE ONLY "public"."equipment_issue_reports"
    ADD CONSTRAINT "equipment_issue_reports_equipment_id_fkey" FOREIGN KEY ("equipment_id") REFERENCES "public"."gym_equipments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."equipment_issue_reports"
    ADD CONSTRAINT "equipment_issue_reports_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."equipment_issue_reports"
    ADD CONSTRAINT "equipment_issue_reports_reported_by_manager_id_fkey" FOREIGN KEY ("reported_by_manager_id") REFERENCES "public"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."facility_feedbacks"
    ADD CONSTRAINT "facility_feedbacks_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."facility_feedbacks"
    ADD CONSTRAINT "facility_feedbacks_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."facility_feedbacks"
    ADD CONSTRAINT "facility_feedbacks_responded_by_manager_id_fkey" FOREIGN KEY ("responded_by_manager_id") REFERENCES "public"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."facility_managers"
    ADD CONSTRAINT "facility_managers_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."facility_managers"
    ADD CONSTRAINT "facility_managers_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."facility_pts"
    ADD CONSTRAINT "facility_pts_assigned_by_manager_id_fkey" FOREIGN KEY ("assigned_by_manager_id") REFERENCES "public"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."facility_pts"
    ADD CONSTRAINT "facility_pts_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."facility_pts"
    ADD CONSTRAINT "facility_pts_pt_id_fkey" FOREIGN KEY ("pt_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."gym_equipments"
    ADD CONSTRAINT "gym_equipments_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."gym_equipments"
    ADD CONSTRAINT "gym_equipments_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."gym_facilities"
    ADD CONSTRAINT "gym_facilities_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_package_rooms"
    ADD CONSTRAINT "membership_package_rooms_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "public"."membership_packages"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_package_rooms"
    ADD CONSTRAINT "membership_package_rooms_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_packages"
    ADD CONSTRAINT "membership_packages_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_payments"
    ADD CONSTRAINT "membership_payments_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_payments"
    ADD CONSTRAINT "membership_payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."membership_subscriptions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_pt_assignment_schedule_slots"
    ADD CONSTRAINT "membership_pt_assignment_schedule_slots_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "public"."membership_pt_assignments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_pt_assignments"
    ADD CONSTRAINT "membership_pt_assignments_assigned_by_manager_id_fkey" FOREIGN KEY ("assigned_by_manager_id") REFERENCES "public"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."membership_pt_assignments"
    ADD CONSTRAINT "membership_pt_assignments_pt_id_fkey" FOREIGN KEY ("pt_id") REFERENCES "public"."users"("id");



ALTER TABLE ONLY "public"."membership_pt_assignments"
    ADD CONSTRAINT "membership_pt_assignments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."membership_subscriptions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_pt_preference_time_slots"
    ADD CONSTRAINT "membership_pt_preference_time_slots_pt_preference_id_fkey" FOREIGN KEY ("pt_preference_id") REFERENCES "public"."membership_pt_preferences"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_pt_preferences"
    ADD CONSTRAINT "membership_pt_preferences_preferred_pt_id_fkey" FOREIGN KEY ("preferred_pt_id") REFERENCES "public"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."membership_pt_preferences"
    ADD CONSTRAINT "membership_pt_preferences_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."membership_subscriptions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_pt_sessions"
    ADD CONSTRAINT "membership_pt_sessions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "public"."membership_pt_assignments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_pt_sessions"
    ADD CONSTRAINT "membership_pt_sessions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_pt_sessions"
    ADD CONSTRAINT "membership_pt_sessions_pt_id_fkey" FOREIGN KEY ("pt_id") REFERENCES "public"."users"("id");



ALTER TABLE ONLY "public"."membership_pt_sessions"
    ADD CONSTRAINT "membership_pt_sessions_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."membership_subscriptions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_subscriptions"
    ADD CONSTRAINT "membership_subscriptions_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id");



ALTER TABLE ONLY "public"."membership_subscriptions"
    ADD CONSTRAINT "membership_subscriptions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_subscriptions"
    ADD CONSTRAINT "membership_subscriptions_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "public"."membership_packages"("id");



ALTER TABLE ONLY "public"."pt_session_feedbacks"
    ADD CONSTRAINT "pt_session_feedbacks_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."pt_session_feedbacks"
    ADD CONSTRAINT "pt_session_feedbacks_pt_id_fkey" FOREIGN KEY ("pt_id") REFERENCES "public"."users"("id");



ALTER TABLE ONLY "public"."pt_session_feedbacks"
    ADD CONSTRAINT "pt_session_feedbacks_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."membership_pt_sessions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."pt_session_feedbacks"
    ADD CONSTRAINT "pt_session_feedbacks_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."membership_subscriptions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rooms"
    ADD CONSTRAINT "rooms_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staffs"
    ADD CONSTRAINT "staffs_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."voucher_redemptions"
    ADD CONSTRAINT "voucher_redemptions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."voucher_redemptions"
    ADD CONSTRAINT "voucher_redemptions_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."membership_subscriptions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."voucher_redemptions"
    ADD CONSTRAINT "voucher_redemptions_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "public"."vouchers"("id");



ALTER TABLE ONLY "public"."vouchers"
    ADD CONSTRAINT "vouchers_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "public"."gym_facilities"("id") ON DELETE CASCADE;



CREATE POLICY "Managers can create PT assignment slots" ON "public"."membership_pt_assignment_schedule_slots" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."membership_pt_assignments" "assignment"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "assignment"."subscription_id")))
  WHERE (("assignment"."id" = "membership_pt_assignment_schedule_slots"."assignment_id") AND ("assignment"."status" = 'pending_member_decision'::"text") AND (( SELECT "private"."is_current_user_facility_owner"("ms"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager"))))));



CREATE POLICY "Managers can create PT assignments" ON "public"."membership_pt_assignments" FOR INSERT TO "authenticated" WITH CHECK ((("assigned_by_manager_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_assignments"."subscription_id") AND ("ms"."status" = 'pending_pt_setup'::"text") AND (( SELECT "private"."is_current_user_facility_owner"("ms"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager")))))));



CREATE POLICY "Managers can create equipment issue reports" ON "public"."equipment_issue_reports" FOR INSERT TO "authenticated" WITH CHECK ((("reported_by_manager_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "private"."is_current_user_facility_manager"("equipment_issue_reports"."facility_id") AS "is_current_user_facility_manager") AND (EXISTS ( SELECT 1
   FROM "public"."gym_equipments" "ge"
  WHERE (("ge"."id" = "equipment_issue_reports"."equipment_id") AND ("ge"."facility_id" = "equipment_issue_reports"."facility_id"))))));



CREATE POLICY "Managers can delete PT assignment slots in managed facilities" ON "public"."membership_pt_assignment_schedule_slots" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."membership_pt_assignments" "assignment"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "assignment"."subscription_id")))
  WHERE (("assignment"."id" = "membership_pt_assignment_schedule_slots"."assignment_id") AND ("assignment"."status" = 'pending_member_decision'::"text") AND ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager")))));



CREATE POLICY "Managers can update equipment status in managed facilities" ON "public"."gym_equipments" FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_current_user_facility_manager"("gym_equipments"."facility_id") AS "is_current_user_facility_manager")) WITH CHECK (( SELECT "private"."is_current_user_facility_manager"("gym_equipments"."facility_id") AS "is_current_user_facility_manager"));



CREATE POLICY "Members can create facility feedback" ON "public"."facility_feedbacks" FOR INSERT TO "authenticated" WITH CHECK ((("member_id" = ( SELECT "auth"."uid"() AS "uid")) AND ( SELECT "private"."current_user_has_facility_membership"("facility_feedbacks"."facility_id") AS "current_user_has_facility_membership")));



CREATE POLICY "Members can create own PT preference slots" ON "public"."membership_pt_preference_time_slots" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM ("public"."membership_pt_preferences" "pref"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "pref"."subscription_id")))
  WHERE (("pref"."id" = "membership_pt_preference_time_slots"."pt_preference_id") AND ("ms"."member_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("ms"."status" = 'pending_pt_setup'::"text")))));



CREATE POLICY "Members can create own PT preferences" ON "public"."membership_pt_preferences" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_preferences"."subscription_id") AND ("ms"."member_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("ms"."status" = 'pending_pt_setup'::"text")))));



CREATE POLICY "Members can create own payments" ON "public"."membership_payments" FOR INSERT TO "authenticated" WITH CHECK (("member_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Members can create own subscriptions" ON "public"."membership_subscriptions" FOR INSERT TO "authenticated" WITH CHECK (("member_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Members can create own voucher redemptions" ON "public"."voucher_redemptions" FOR INSERT TO "authenticated" WITH CHECK (("member_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "Members can delete own PT preference slots" ON "public"."membership_pt_preference_time_slots" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."membership_pt_preferences" "pref"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "pref"."subscription_id")))
  WHERE (("pref"."id" = "membership_pt_preference_time_slots"."pt_preference_id") AND ("ms"."member_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("ms"."status" = 'pending_pt_setup'::"text")))));



CREATE POLICY "Members can update own PT preferences" ON "public"."membership_pt_preferences" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_preferences"."subscription_id") AND ("ms"."member_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("ms"."status" = 'pending_pt_setup'::"text"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_preferences"."subscription_id") AND ("ms"."member_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("ms"."status" = 'pending_pt_setup'::"text")))));



CREATE POLICY "No direct account access" ON "public"."accounts" TO "authenticated", "anon" USING (false) WITH CHECK (false);



CREATE POLICY "Owners and managers can read equipment issue reports" ON "public"."equipment_issue_reports" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_current_user_facility_owner"("equipment_issue_reports"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("equipment_issue_reports"."facility_id") AS "is_current_user_facility_manager")));



CREATE POLICY "Owners can create equipments in owned facilities" ON "public"."gym_equipments" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."is_current_user_facility_owner"("gym_equipments"."facility_id") AS "is_current_user_facility_owner") AND (("room_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."rooms" "room"
  WHERE (("room"."id" = "gym_equipments"."room_id") AND ("room"."facility_id" = "gym_equipments"."facility_id")))))));



CREATE POLICY "Owners can create package rooms in owned facilities" ON "public"."membership_package_rooms" FOR INSERT TO "authenticated" WITH CHECK (((EXISTS ( SELECT 1
   FROM ("public"."membership_packages" "mp"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "mp"."facility_id")))
  WHERE (("mp"."id" = "membership_package_rooms"."package_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))) AND (EXISTS ( SELECT 1
   FROM ("public"."rooms" "r"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "r"."facility_id")))
  WHERE (("r"."id" = "membership_package_rooms"."room_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "Owners can create packages in owned facilities" ON "public"."membership_packages" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "membership_packages"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Owners can create rooms in owned facilities" ON "public"."rooms" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_current_user_facility_owner"("rooms"."facility_id") AS "is_current_user_facility_owner"));



CREATE POLICY "Owners can create vouchers in owned facilities" ON "public"."vouchers" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_current_user_facility_owner"("vouchers"."facility_id") AS "is_current_user_facility_owner"));



CREATE POLICY "Owners can delete package rooms in owned facilities" ON "public"."membership_package_rooms" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."membership_packages" "mp"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "mp"."facility_id")))
  WHERE (("mp"."id" = "membership_package_rooms"."package_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Owners can delete packages in owned facilities" ON "public"."membership_packages" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "membership_packages"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Owners can update package rooms in owned facilities" ON "public"."membership_package_rooms" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM ("public"."membership_packages" "mp"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "mp"."facility_id")))
  WHERE (("mp"."id" = "membership_package_rooms"."package_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))) WITH CHECK (((EXISTS ( SELECT 1
   FROM ("public"."membership_packages" "mp"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "mp"."facility_id")))
  WHERE (("mp"."id" = "membership_package_rooms"."package_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))) AND (EXISTS ( SELECT 1
   FROM ("public"."rooms" "r"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "r"."facility_id")))
  WHERE (("r"."id" = "membership_package_rooms"."room_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "Owners can update packages in owned facilities" ON "public"."membership_packages" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "membership_packages"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "membership_packages"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "Owners can update vouchers in owned facilities" ON "public"."vouchers" FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_current_user_facility_owner"("vouchers"."facility_id") AS "is_current_user_facility_owner")) WITH CHECK (( SELECT "private"."is_current_user_facility_owner"("vouchers"."facility_id") AS "is_current_user_facility_owner"));



CREATE POLICY "PTs can create session feedback" ON "public"."pt_session_feedbacks" FOR INSERT TO "authenticated" WITH CHECK (("pt_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."accounts" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "combined_select_49214f8c" ON "public"."facility_feedbacks" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_current_user_facility_manager"("facility_feedbacks"."facility_id") AS "is_current_user_facility_manager") OR ("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR ( SELECT "private"."is_current_user_facility_owner"("facility_feedbacks"."facility_id") AS "is_current_user_facility_owner")));



CREATE POLICY "combined_select_49214f8c" ON "public"."facility_managers" FOR SELECT TO "authenticated" USING ((("manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "facility_managers"."facility_id") AND ("gf"."owner_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."facility_pts" FOR SELECT TO "authenticated" USING ((("facility_id" IN ( SELECT "fm"."facility_id"
   FROM "public"."facility_managers" "fm"
  WHERE ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))) OR (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."facility_id" = "facility_pts"."facility_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR (EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "facility_pts"."facility_id") AND ("gf"."owner_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."gym_equipments" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_current_user_facility_manager"("gym_equipments"."facility_id") AS "is_current_user_facility_manager") OR (EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "gym_equipments"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."gym_facilities" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_current_user_facility_manager"("gym_facilities"."id") AS "is_current_user_facility_manager") OR true OR (( SELECT "private"."is_current_user_facility_owner"("gym_facilities"."id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("gym_facilities"."id") AS "is_current_user_facility_manager")) OR ("owner_id" = ( SELECT "auth"."uid"() AS "uid"))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_package_rooms" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM ("public"."membership_packages" "mp"
     JOIN "public"."facility_managers" "fm" ON (("fm"."facility_id" = "mp"."facility_id")))
  WHERE (("mp"."id" = "membership_package_rooms"."package_id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR (EXISTS ( SELECT 1
   FROM "public"."membership_packages" "mp"
  WHERE (("mp"."id" = "membership_package_rooms"."package_id") AND ("mp"."status" = 'active'::"text") AND (("mp"."release_date" IS NULL) OR ("mp"."release_date" <= CURRENT_DATE)) AND (("mp"."end_date" IS NULL) OR ("mp"."end_date" >= CURRENT_DATE))))) OR (EXISTS ( SELECT 1
   FROM ("public"."membership_packages" "mp"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "mp"."facility_id")))
  WHERE (("mp"."id" = "membership_package_rooms"."package_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_packages" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."facility_managers" "fm"
  WHERE (("fm"."facility_id" = "membership_packages"."facility_id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR (("status" = 'active'::"text") AND (("release_date" IS NULL) OR ("release_date" <= CURRENT_DATE)) AND (("end_date" IS NULL) OR ("end_date" >= CURRENT_DATE))) OR (EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "membership_packages"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_payments" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM ("public"."membership_subscriptions" "ms"
     JOIN "public"."facility_managers" "fm" ON (("fm"."facility_id" = "ms"."facility_id")))
  WHERE (("ms"."id" = "membership_payments"."subscription_id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR ("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR (EXISTS ( SELECT 1
   FROM ("public"."membership_subscriptions" "ms"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "ms"."facility_id")))
  WHERE (("ms"."id" = "membership_payments"."subscription_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_pt_assignment_schedule_slots" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM ("public"."membership_pt_assignments" "assignment"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "assignment"."subscription_id")))
  WHERE (("assignment"."id" = "membership_pt_assignment_schedule_slots"."assignment_id") AND (( SELECT "private"."is_current_user_facility_owner"("ms"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager"))))) OR (EXISTS ( SELECT 1
   FROM ("public"."membership_pt_assignments" "assignment"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "assignment"."subscription_id")))
  WHERE (("assignment"."id" = "membership_pt_assignment_schedule_slots"."assignment_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_pt_assignments" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_assignments"."subscription_id") AND (( SELECT "private"."is_current_user_facility_owner"("ms"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager"))))) OR (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_assignments"."subscription_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR ("pt_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_pt_preference_time_slots" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM ("public"."membership_pt_preferences" "pref"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "pref"."subscription_id")))
  WHERE (("pref"."id" = "membership_pt_preference_time_slots"."pt_preference_id") AND (( SELECT "private"."is_current_user_facility_owner"("ms"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager"))))) OR (EXISTS ( SELECT 1
   FROM ("public"."membership_pt_preferences" "pref"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."id" = "pref"."subscription_id")))
  WHERE (("pref"."id" = "membership_pt_preference_time_slots"."pt_preference_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_pt_preferences" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_preferences"."subscription_id") AND (( SELECT "private"."is_current_user_facility_owner"("ms"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager"))))) OR (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_preferences"."subscription_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_pt_sessions" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM ("public"."membership_subscriptions" "ms"
     JOIN "public"."facility_managers" "fm" ON (("fm"."facility_id" = "ms"."facility_id")))
  WHERE (("ms"."id" = "membership_pt_sessions"."subscription_id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR ("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR (EXISTS ( SELECT 1
   FROM ("public"."membership_subscriptions" "ms"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "ms"."facility_id")))
  WHERE (("ms"."id" = "membership_pt_sessions"."subscription_id") AND ("gf"."owner_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR ("pt_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))));



CREATE POLICY "combined_select_49214f8c" ON "public"."membership_subscriptions" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."facility_managers" "fm"
  WHERE (("fm"."facility_id" = "membership_subscriptions"."facility_id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR ("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "membership_subscriptions"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."pt_session_feedbacks" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_current_user_subscription_facility_manager"("pt_session_feedbacks"."subscription_id") AS "is_current_user_subscription_facility_manager") OR ("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR ( SELECT "private"."is_current_user_subscription_facility_owner"("pt_session_feedbacks"."subscription_id") AS "is_current_user_subscription_facility_owner") OR ("pt_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))));



CREATE POLICY "combined_select_49214f8c" ON "public"."rooms" FOR SELECT TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."facility_managers" "fm"
  WHERE (("fm"."facility_id" = "rooms"."facility_id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR (EXISTS ( SELECT 1
   FROM ("public"."membership_package_rooms" "mpr"
     JOIN "public"."membership_packages" "mp" ON (("mp"."id" = "mpr"."package_id")))
  WHERE (("mpr"."room_id" = "rooms"."id") AND ("mp"."status" = 'active'::"text") AND (("mp"."release_date" IS NULL) OR ("mp"."release_date" <= CURRENT_DATE)) AND (("mp"."end_date" IS NULL) OR ("mp"."end_date" >= CURRENT_DATE))))) OR (EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "rooms"."facility_id") AND ("gf"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."staffs" FOR SELECT TO "authenticated" USING ((("facility_id" IN ( SELECT "fm"."facility_id"
   FROM "public"."facility_managers" "fm"
  WHERE ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))) OR (EXISTS ( SELECT 1
   FROM "public"."gym_facilities" "gf"
  WHERE (("gf"."id" = "staffs"."facility_id") AND ("gf"."owner_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."users" FOR SELECT TO "authenticated" USING (((("role" = 'pt'::"text") AND (EXISTS ( SELECT 1
   FROM ("public"."facility_pts" "fp"
     JOIN "public"."facility_managers" "fm" ON (("fm"."facility_id" = "fp"."facility_id")))
  WHERE (("fp"."pt_id" = "users"."id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))) OR (("role" = 'member'::"text") AND (EXISTS ( SELECT 1
   FROM ("public"."membership_subscriptions" "ms"
     JOIN "public"."facility_managers" "fm" ON (("fm"."facility_id" = "ms"."facility_id")))
  WHERE (("ms"."member_id" = "users"."id") AND ("fm"."manager_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))) OR (("role" = 'pt'::"text") AND (EXISTS ( SELECT 1
   FROM ("public"."facility_pts" "fp"
     JOIN "public"."membership_subscriptions" "ms" ON (("ms"."facility_id" = "fp"."facility_id")))
  WHERE (("fp"."pt_id" = "users"."id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))) OR (("role" = ANY (ARRAY['manager'::"text", 'pt'::"text"])) AND ((EXISTS ( SELECT 1
   FROM ("public"."facility_managers" "fm"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "fm"."facility_id")))
  WHERE (("fm"."manager_id" = "users"."id") AND ("gf"."owner_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))) OR (EXISTS ( SELECT 1
   FROM ("public"."facility_pts" "fp"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "fp"."facility_id")))
  WHERE (("fp"."pt_id" = "users"."id") AND ("gf"."owner_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))))) OR (("role" = 'member'::"text") AND (EXISTS ( SELECT 1
   FROM ("public"."membership_subscriptions" "ms"
     JOIN "public"."gym_facilities" "gf" ON (("gf"."id" = "ms"."facility_id")))
  WHERE (("ms"."member_id" = "users"."id") AND ("gf"."owner_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))) OR (("role" = 'member'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."membership_pt_sessions" "s"
  WHERE (("s"."member_id" = "users"."id") AND ("s"."pt_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."voucher_redemptions" FOR SELECT TO "authenticated" USING ((("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR (EXISTS ( SELECT 1
   FROM "public"."vouchers" "v"
  WHERE (("v"."id" = "voucher_redemptions"."voucher_id") AND (( SELECT "private"."is_current_user_facility_owner"("v"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("v"."facility_id") AS "is_current_user_facility_manager")))))));



CREATE POLICY "combined_select_49214f8c" ON "public"."vouchers" FOR SELECT TO "authenticated" USING (((("status" = 'active'::"text") AND (("starts_at" IS NULL) OR ("starts_at" <= "now"())) AND (("expires_at" IS NULL) OR ("expires_at" > "now"())) AND (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."facility_id" = "vouchers"."facility_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) AND ("ms"."status" = 'pending_payment'::"text"))))) OR (( SELECT "private"."is_current_user_facility_owner"("vouchers"."facility_id") AS "is_current_user_facility_owner") OR ( SELECT "private"."is_current_user_facility_manager"("vouchers"."facility_id") AS "is_current_user_facility_manager"))));



CREATE POLICY "combined_update_49214f8c" ON "public"."facility_feedbacks" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."is_current_user_facility_manager"("facility_feedbacks"."facility_id") AS "is_current_user_facility_manager") OR ( SELECT "private"."is_current_user_facility_owner"("facility_feedbacks"."facility_id") AS "is_current_user_facility_owner"))) WITH CHECK ((( SELECT "private"."is_current_user_facility_manager"("facility_feedbacks"."facility_id") AS "is_current_user_facility_manager") OR ( SELECT "private"."is_current_user_facility_owner"("facility_feedbacks"."facility_id") AS "is_current_user_facility_owner")));



CREATE POLICY "combined_update_49214f8c" ON "public"."membership_pt_assignments" FOR UPDATE TO "authenticated" USING (((("status" = 'pending_member_decision'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_assignments"."subscription_id") AND ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager"))))) OR (("status" = 'pending_member_decision'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_assignments"."subscription_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))))))) WITH CHECK (((("status" = 'pending_member_decision'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_assignments"."subscription_id") AND ( SELECT "private"."is_current_user_facility_manager"("ms"."facility_id") AS "is_current_user_facility_manager"))))) OR (("status" = ANY (ARRAY['accepted'::"text", 'rejected'::"text"])) AND (EXISTS ( SELECT 1
   FROM "public"."membership_subscriptions" "ms"
  WHERE (("ms"."id" = "membership_pt_assignments"."subscription_id") AND ("ms"."member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))))))));



CREATE POLICY "combined_update_49214f8c" ON "public"."pt_session_feedbacks" FOR UPDATE TO "authenticated" USING ((("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR ("pt_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")))) WITH CHECK ((("member_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid")) OR ("pt_id" = ( SELECT ( SELECT "auth"."uid"() AS "uid") AS "uid"))));



ALTER TABLE "public"."equipment_issue_reports" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."facility_feedbacks" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."facility_managers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."facility_pts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."gym_equipments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."gym_facilities" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_package_rooms" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_packages" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_payments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_pt_assignment_schedule_slots" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_pt_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_pt_preference_time_slots" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_pt_preferences" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_pt_sessions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."pt_session_feedbacks" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."rooms" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."staffs" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."users" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."voucher_redemptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."vouchers" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






















































































































































REVOKE ALL ON FUNCTION "private"."apply_membership_payment_status"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."apply_membership_pt_assignment_status"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."apply_voucher_redemption"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."current_user_has_facility_membership"("facility_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."current_user_has_facility_membership"("facility_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."ensure_facility_feedback_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_facility_pt_roles"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_membership_package_room_facility"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_membership_payment_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_membership_pt_assignment_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_membership_pt_assignment_schedule_slot_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_membership_pt_preference_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_membership_pt_session_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_membership_subscription_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_pt_session_feedback_integrity"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."ensure_voucher_redemption_limit"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."generate_membership_pt_sessions"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_current_user_facility_manager"("facility_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_current_user_facility_manager"("facility_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_current_user_facility_owner"("facility_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_current_user_facility_owner"("facility_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_current_user_subscription_facility_manager"("subscription_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_current_user_subscription_facility_manager"("subscription_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."is_current_user_subscription_facility_owner"("subscription_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_current_user_subscription_facility_owner"("subscription_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."prepare_voucher_redemption"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."set_updated_at"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."report_equipment_issue"("p_equipment_id" "uuid", "p_new_status" "text", "p_issue" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."report_equipment_issue"("p_equipment_id" "uuid", "p_new_status" "text", "p_issue" "text") TO "authenticated";


















GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."accounts" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."accounts" TO "authenticated";
GRANT ALL ON TABLE "public"."accounts" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."equipment_issue_reports" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."equipment_issue_reports" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."equipment_issue_reports" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_feedbacks" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."facility_feedbacks" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_feedbacks" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_managers" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_managers" TO "authenticated";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_managers" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_pts" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_pts" TO "authenticated";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."facility_pts" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."gym_equipments" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."gym_equipments" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."gym_equipments" TO "service_role";



GRANT INSERT("facility_id") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("room_id") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("name") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("category") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("equipment_code") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("serial_number") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("brand") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("model") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("description") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("purchase_date") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("purchase_price") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("status"),UPDATE("status") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT INSERT("note"),UPDATE("note") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT UPDATE("updated_at") ON TABLE "public"."gym_equipments" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."gym_facilities" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."gym_facilities" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."gym_facilities" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_package_rooms" TO "anon";
GRANT ALL ON TABLE "public"."membership_package_rooms" TO "authenticated";
GRANT ALL ON TABLE "public"."membership_package_rooms" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_packages" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."membership_packages" TO "authenticated";
GRANT SELECT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_packages" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_payments" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_payments" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."membership_payments" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_assignment_schedule_slots" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_assignment_schedule_slots" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_assignment_schedule_slots" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_assignments" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."membership_pt_assignments" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_assignments" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_preference_time_slots" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_preference_time_slots" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_preference_time_slots" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_preferences" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."membership_pt_preferences" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_preferences" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_sessions" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_pt_sessions" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."membership_pt_sessions" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_subscriptions" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."membership_subscriptions" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."pt_session_feedbacks" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."pt_session_feedbacks" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."pt_session_feedbacks" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."rooms" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."rooms" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."rooms" TO "service_role";



GRANT INSERT("facility_id") ON TABLE "public"."rooms" TO "authenticated";



GRANT INSERT("name") ON TABLE "public"."rooms" TO "authenticated";



GRANT INSERT("description") ON TABLE "public"."rooms" TO "authenticated";



GRANT INSERT("status") ON TABLE "public"."rooms" TO "authenticated";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."staffs" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."staffs" TO "authenticated";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."staffs" TO "service_role";



GRANT UPDATE("full_name") ON TABLE "public"."staffs" TO "service_role";



GRANT UPDATE("phone") ON TABLE "public"."staffs" TO "service_role";



GRANT UPDATE("role") ON TABLE "public"."staffs" TO "service_role";



GRANT UPDATE("note") ON TABLE "public"."staffs" TO "service_role";



GRANT UPDATE("status") ON TABLE "public"."staffs" TO "service_role";



GRANT UPDATE("hired_at") ON TABLE "public"."staffs" TO "service_role";



GRANT UPDATE("updated_at") ON TABLE "public"."staffs" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."users" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."users" TO "authenticated";
GRANT ALL ON TABLE "public"."users" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."voucher_redemptions" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."voucher_redemptions" TO "authenticated";
GRANT ALL ON TABLE "public"."voucher_redemptions" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."vouchers" TO "anon";
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."vouchers" TO "authenticated";
GRANT ALL ON TABLE "public"."vouchers" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";































