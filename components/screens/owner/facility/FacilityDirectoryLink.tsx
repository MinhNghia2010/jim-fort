import { PageBreadcrumbs, type ParentPage } from "@/components/PageBreadcrumbs"

export function FacilityTrail({
  links = [],
  current,
}: {
  links?: ParentPage[]
  current: string
}) {
  return (
    <PageBreadcrumbs
      parents={[{ label: "Facilities", href: "/facility" }, ...links]}
      current={current}
    />
  )
}
