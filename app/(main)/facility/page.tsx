import { OwnerFacilityPage } from "@/components/screens/owner/facility/OwnerFacilityPage"
import { ManagerFacilityPage } from "@/components/screens/manager/facility/ManagerFacilityPage"
import { redirect } from "next/navigation"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { renderRolePage } from "@/lib/role-page"

import { getAccessibleFacilityIds, getFacilityHref } from "./data"

export default async function FacilityIndexPage() {
  const role = await getAuthenticatedRole()
  const facilityIds = await getAccessibleFacilityIds()
  if (facilityIds.length === 1) {
    redirect(getFacilityHref(facilityIds[0]))
  }

  return renderRolePage(role, {
    owner: <OwnerFacilityPage />,
    manager: <ManagerFacilityPage />,
  })
}
