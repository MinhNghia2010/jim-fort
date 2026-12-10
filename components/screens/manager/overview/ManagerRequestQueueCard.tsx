import Link from "next/link"
import { ArrowRight, ClipboardList } from "lucide-react"

import { ManagerMembershipRecordRow } from "@/components/screens/manager/ManagerMembershipRecordRow"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  managerOverviewDateFormatter,
  managerOverviewRequestPreviewLimit,
} from "@/lib/features/manager/overview/constants"
import type { SubscriptionRecord } from "@/lib/features/manager/overview/data"
import {
  getMemberName,
  getPackageName,
} from "@/lib/features/manager/overview/utils"

type ManagerRequestQueueCardProps = {
  requests: readonly SubscriptionRecord[]
}

export function ManagerRequestQueueCard({
  requests,
}: ManagerRequestQueueCardProps) {
  const requestCount = requests.length

  return (
    <Card className="@container min-w-0 gap-0 py-0">
      <CardHeader className="border-b py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle role="heading" aria-level={2}>
              Request queue
            </CardTitle>
            <CardDescription className="mt-1">
              {requestCount === 1
                ? "1 pending request"
                : `${requestCount} pending requests`}
            </CardDescription>
          </div>
          <Button
            asChild
            variant={requestCount ? "default" : "secondary"}
            size="sm"
          >
            <Link href="/request">
              View requests
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        {requestCount ? (
          <ul role="list" className="divide-y">
            {requests
              .slice(0, managerOverviewRequestPreviewLimit)
              .map((request) => (
                <ManagerMembershipRecordRow
                  key={request.id}
                  memberName={getMemberName(request)}
                  planName={getPackageName(request)}
                  status={request.status}
                  createdAt={request.created_at}
                  createdLabel={managerOverviewDateFormatter.format(
                    new Date(request.created_at)
                  )}
                  href={`/request/${request.id}`}
                  actionLabel="Review"
                />
              ))}
          </ul>
        ) : (
          <Empty className="min-h-40">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ClipboardList />
              </EmptyMedia>
              <EmptyTitle>No pending requests</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  )
}
