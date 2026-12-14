-- Build the current user's facility lists once per statement. A manager
-- can read their own facility_managers rows under its existing SELECT policy.
-- ALTER preserves the existing command, role grants and policy mode.
alter policy combined_select_49214f8c on public.gym_equipments
  using (
    facility_id in (
      select fm.facility_id from public.facility_managers fm
      where fm.manager_id = (select auth.uid())
    )
    or facility_id in (
      select gf.id from public.gym_facilities gf
      where gf.owner_id = (select auth.uid())
    )
  );
