import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { MembershipDistributionChart } from "@/components/screens/owner/memberships/MembershipDistributionChart"
import type { MembershipTypeMetric } from "@/lib/owner-overview"
import { cn } from "@/lib/utils"

interface MembershipTypesCardProps {
  memberships: readonly MembershipTypeMetric[]
  totalActive: number
}

export function MembershipTypesCard({
  memberships,
  totalActive,
}: MembershipTypesCardProps) {
  const distribution = memberships.map((membership) => ({
    name: membership.label,
    value: membership.count,
    color: membership.color,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Membership mix</CardTitle>
        <CardDescription>Active plans by type</CardDescription>
      </CardHeader>
      <CardContent className="flex min-h-40 flex-col items-center gap-5 sm:flex-row">
        {memberships.length ? (
          <>
            <MembershipDistributionChart
              data={distribution}
              centerValue={totalActive}
            />
            <ul className="flex w-full min-w-0 flex-1 flex-col gap-2.5">
              {memberships.map((membership) => (
                <li
                  key={membership.label}
                  className="flex min-w-0 items-center gap-2.5 text-sm"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2.5 shrink-0 rounded-sm",
                      membership.dotColorClass
                    )}
                  />
                  <span className="truncate">{membership.label}</span>
                  <span className="ml-auto text-muted-foreground tabular-nums">
                    {membership.count.toLocaleString("en-US")}
                  </span>
                  <span className="w-12 text-right font-semibold tabular-nums">
                    {membership.percentage}%
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No active plans yet.</p>
        )}
      </CardContent>
    </Card>
  )
}
