import Link from "next/link"
import { ArrowRight, MessageSquareWarning } from "lucide-react"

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
import { Progress } from "@/components/ui/progress"
import {
  managerOverviewDateFormatter,
  managerOverviewFeedbackPreviewLimit,
} from "@/lib/features/manager/overview/constants"
import type { FeedbackRecord } from "@/lib/features/manager/overview/data"
import {
  formatPercent,
  getFeedbackMemberName,
} from "@/lib/features/manager/overview/utils"

type ManagerOverviewInsightCardsProps = {
  activeSubscriptionCount: number
  staffCount: number
  staffRoleCount: number
  topPackages: [string, number][]
  unansweredFeedbacks: FeedbackRecord[]
  uniquePtCount: number
}

export function ManagerOverviewInsightCards({
  activeSubscriptionCount,
  staffCount,
  staffRoleCount,
  topPackages,
  unansweredFeedbacks,
  uniquePtCount,
}: ManagerOverviewInsightCardsProps) {
  const coverage = [
    { label: "Facility staff", value: staffCount },
    { label: "Assigned trainers", value: uniquePtCount },
    { label: "Staff role types", value: staffRoleCount },
  ]

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            Membership mix
          </CardTitle>
          <CardDescription>
            Most common active membership plans.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topPackages.length ? (
            <ul role="list" className="grid gap-3">
              {topPackages.map(([packageName, count]) => (
                <li key={packageName} className="grid gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium wrap-anywhere">
                      {packageName}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {count}
                    </span>
                  </div>
                  <Progress
                    className="[&_[data-slot=progress-indicator]]:bg-muted-foreground/55"
                    value={formatPercent(count, activeSubscriptionCount)}
                    aria-label={`${packageName} active subscription share`}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No active membership plans.</p>
          )}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            Team coverage
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="divide-y">
            {coverage.map(({ label, value }) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card className="min-w-0 gap-0 py-0 lg:col-span-2 2xl:col-span-1">
        <CardHeader className="border-b py-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle role="heading" aria-level={2}>
                Feedback to review
              </CardTitle>
              {unansweredFeedbacks.length ? (
                <CardDescription className="mt-1">
                  {unansweredFeedbacks.length} waiting
                </CardDescription>
              ) : null}
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/feedback">View feedback</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {unansweredFeedbacks.length ? (
            <ul role="list" className="divide-y">
              {unansweredFeedbacks
                .slice(0, managerOverviewFeedbackPreviewLimit)
                .map((feedback) => (
                  <li
                    key={feedback.id}
                    className="flex items-start justify-between gap-3 px-4 py-3 sm:px-6"
                  >
                    <div className="min-w-0 wrap-anywhere">
                      <p className="font-medium">{feedback.subject}</p>
                      <p className="text-xs text-muted-foreground">
                        {getFeedbackMemberName(feedback)} ·{" "}
                        {managerOverviewDateFormatter.format(
                          new Date(feedback.created_at)
                        )}
                      </p>
                    </div>
                    <Button asChild variant="ghost" size="sm">
                      <Link
                        href={`/feedback/${feedback.id}`}
                        aria-label={`Review feedback for ${feedback.subject}`}
                      >
                        Review
                        <ArrowRight data-icon="inline-end" aria-hidden="true" />
                      </Link>
                    </Button>
                  </li>
                ))}
            </ul>
          ) : (
            <Empty className="min-h-40">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MessageSquareWarning />
                </EmptyMedia>
                <EmptyTitle>No feedback waiting</EmptyTitle>
              </EmptyHeader>
            </Empty>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
