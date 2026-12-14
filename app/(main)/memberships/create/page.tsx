import { redirect } from "next/navigation"
import { getAuthenticatedRole } from "@/lib/auth/current-role"

export default async function CreateMembershipPage() {
  const role = await getAuthenticatedRole()

  if (role !== "owner") redirect("/unauthorized")
  redirect("/memberships?plan=add")
}
