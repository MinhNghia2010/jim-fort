import { OwnerFacilityPage } from "@/components/screens/owner/facility/OwnerFacilityPage"
import { ManagerFacilityPage } from "@/components/screens/manager/facility/ManagerFacilityPage"
import { redirect } from "next/navigation"
import { getAuthenticatedRole } from "@/lib/auth/current-role"
import { getAuthenticatedUser } from "@/lib/auth/current-user"
import { renderRolePage } from "@/lib/role-page"
import { createClient } from "@/lib/supabase/server"

import { getFacilityHref } from "./data"

export default async function FacilityIndexPage() {
  const role = await getAuthenticatedRole()
  const user = await getAuthenticatedUser()

  if (role === "owner" || role === "manager") {
    const supabase = await createClient()
    let facilityIds: string[] = []

    if (role === "manager") {
      const { data: managerData, error } = await supabase
        .from("facility_managers")
        .select("facility_id")
        .eq("manager_id", user.id)

      if (error) {
        throw new Error(`Unable to load manager facilities: ${error.message}`)
      }

      facilityIds = (managerData ?? []).map((assignment) => assignment.facility_id)
    } else if (role === "owner") {
      const { data, error } = await supabase
        .from("gym_facilities")
        .select("id")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: true })

      if (error) {
        throw new Error(`Unable to load owned facilities: ${error.message}`)
      }

      facilityIds = (data ?? []).map((facility) => facility.id)
    }

    if (facilityIds.length === 1) {
      redirect(getFacilityHref(facilityIds[0]))
    }
  }

  return renderRolePage(role, {
    owner: <OwnerFacilityPage />,
    manager: <ManagerFacilityPage />,
  })
}
