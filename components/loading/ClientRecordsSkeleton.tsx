import { SkeletonTableCard } from "./PageSkeletons"
import { SummaryTilesSkeleton } from "./SummaryTilesSkeleton"

const directories = {
  clients: {
    labels: ["Clients", "Upcoming", "Completed", "Feedback"],
    columns: 8,
  },
  sessions: {
    labels: ["Total sessions", "Upcoming", "Completed", "Feedback sent"],
    columns: 5,
  },
  payments: {
    labels: ["Payments", "Total paid", "Pending", "Refunded"],
    columns: 5,
  },
  trainers: {
    labels: ["Trainers", "One gym", "Multiple gyms", "Phone listed"],
    columns: 4,
  },
  requests: {
    labels: ["Requests", "Awaiting payment", "PT setup", "PT packages"],
    columns: 5,
  },
  assignments: {
    labels: ["Requests", "Awaiting member", "Accepted", "Closed"],
    columns: 6,
  },
}

export function ClientRecordsSkeleton({
  view = "clients",
}: {
  view?: keyof typeof directories
}) {
  const { labels, columns } = directories[view]
  return (
    <>
      <SummaryTilesSkeleton labels={labels} />
      <SkeletonTableCard
        columns={columns}
        filters={view === "clients" || view === "trainers" ? "basic" : "month"}
        avatar={view === "trainers"}
        rowClassName="h-16 max-lg:h-32"
        stacked
      />
    </>
  )
}
