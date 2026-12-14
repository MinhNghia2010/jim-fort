import { ArrowLeft } from "lucide-react"
import { getAccessibleFacilityIds } from "@/app/(main)/facility/data"
import { Button } from "@/components/ui/button"
import Link from "@/components/WorkspaceLink"

export async function FacilityDirectoryLink() {
  const ids = await getAccessibleFacilityIds()
  if (ids.length < 2) return null

  return (
    <Button asChild variant="secondary" size="sm" className="w-fit">
      <Link href="/facility">
        <ArrowLeft data-icon="inline-start" />
        Back to facilities
      </Link>
    </Button>
  )
}
