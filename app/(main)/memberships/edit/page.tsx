import { redirect } from "next/navigation"
import { getAuthenticatedRole } from "@/lib/auth/current-role"

interface EditMembershipPageProps {
  searchParams?: Promise<{
    planId?: string | string[]
  }>
}

export default async function EditMembershipPage({
  searchParams,
}: EditMembershipPageProps) {
  const role = await getAuthenticatedRole()
  const resolvedSearchParams = await searchParams
  const selectedPlanId = Array.isArray(resolvedSearchParams?.planId)
    ? resolvedSearchParams.planId[0]
    : resolvedSearchParams?.planId

  if (role !== "owner") redirect("/unauthorized")
  redirect(
    selectedPlanId
      ? `/memberships?plan=${encodeURIComponent(selectedPlanId)}`
      : "/memberships"
  )
}
