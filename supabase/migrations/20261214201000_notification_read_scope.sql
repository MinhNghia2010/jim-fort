-- Avoid invoking owner/manager helpers for every notification candidate.
-- Members retain access to their own feedback.
alter policy combined_select_49214f8c on public.facility_feedbacks
  using (
    member_id = (select auth.uid())
    or facility_id in (
      select fm.facility_id from public.facility_managers fm
      where fm.manager_id = (select auth.uid())
    )
    or facility_id in (
      select gf.id from public.gym_facilities gf
      where gf.owner_id = (select auth.uid())
    )
  );

alter policy "Owners and managers can read equipment issue reports" on public.equipment_issue_reports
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
