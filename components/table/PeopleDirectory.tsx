import type { ReactNode } from "react"
import { Card, CardContent } from "@/components/ui/card"

interface PeopleDirectoryProps {
  filters: ReactNode
  actions: ReactNode
  summary: ReactNode
  children: ReactNode
}

export function PeopleDirectory({
  filters,
  actions,
  summary,
  children,
}: PeopleDirectoryProps) {
  return (
    <div className="member-directory workspace-sections flex min-w-0 flex-col gap-4">
      <div className="member-toolbar workspace-actions">
        {filters}
        <div className="member-actions">{actions}</div>
      </div>
      {summary}
      <Card
        id="directory-results"
        tabIndex={-1}
        className="scroll-mt-24 gap-0 overflow-hidden py-0"
      >
        <CardContent className="px-0">{children}</CardContent>
      </Card>
    </div>
  )
}
