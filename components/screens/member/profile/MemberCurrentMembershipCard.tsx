import Link from "next/link"
import {
  Building2,
  CalendarDays,
  CreditCard,
  Dumbbell,
  PackageCheck,
} from "lucide-react"

import { getCurrentMemberMembershipData } from "@/app/(main)/profile/[username]/data"
import { StatusBadge } from "@/components/StatusBadge"
import {
  formatSubscriptionDate,
  formatSubscriptionMoney,
} from "@/lib/features/shared/subscriptions/detail-utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

function MembershipDetail({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof PackageCheck
  label: string
  value: string
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
      />
      <div className="min-w-0">
        <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
        <dd className="font-medium wrap-break-word">{value}</dd>
      </div>
    </div>
  )
}

export async function MemberCurrentMembershipCard() {
  const { error, membership } = await getCurrentMemberMembershipData()

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Current membership could not be loaded</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  if (!membership) {
    return (
      <Card>
        <CardHeader>
          <h2 className="font-heading text-lg font-semibold">Membership</h2>
        </CardHeader>
        <CardContent>
          <Empty className="p-0 md:p-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PackageCheck />
              </EmptyMedia>
              <EmptyTitle>No current membership</EmptyTitle>
              <EmptyDescription>
                Choose a membership plan to begin your subscription.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild>
                <Link href="/memberships">Browse memberships</Link>
              </Button>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    )
  }

  const allowance = membership.hasPt
    ? `${membership.sessionCount ?? "Not set"} sessions`
    : `${membership.durationDays ?? "Not set"} access days`

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-start justify-between gap-2 border-b">
        <div className="min-w-0">
          <CardDescription>Current membership</CardDescription>
          <h2 className="font-heading text-lg font-semibold wrap-break-word">
            {membership.plan}
          </h2>
        </div>
        <StatusBadge status={membership.status} showDot />
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MembershipDetail
            icon={Building2}
            label="Facility"
            value={membership.facility}
          />
          <MembershipDetail
            icon={CreditCard}
            label="Membership price"
            value={formatSubscriptionMoney(membership.finalPrice)}
          />
          <MembershipDetail
            icon={Dumbbell}
            label="Package type"
            value={membership.hasPt ? "PT package" : "Access package"}
          />
          <MembershipDetail
            icon={PackageCheck}
            label={membership.hasPt ? "Training sessions" : "Access duration"}
            value={allowance}
          />
          <MembershipDetail
            icon={CalendarDays}
            label="Start date"
            value={formatSubscriptionDate(membership.startsAt)}
          />
          <MembershipDetail
            icon={CalendarDays}
            label="Expiry date"
            value={formatSubscriptionDate(membership.expiresAt)}
          />
        </dl>
      </CardContent>
      <CardFooter>
        <Button asChild variant="outline">
          <Link href={`/subscriptions/${membership.id}`}>View membership</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
