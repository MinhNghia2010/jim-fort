import { TablePageSkeleton } from "@/components/loading/PageSkeletons"

export default function Loading() {
  return (
    <TablePageSkeleton
      label="Loading revenue"
      title="Revenue History"
      description="Paid revenue history by day, month, and year. Starting with membership subscription payments."
      tiles={{
        labels: ["Today", "", "This year", "Membership payments"],
        captions: [
          "Paid membership subscriptions",
          "Paid membership subscriptions",
          "Paid membership subscriptions",
          "Total paid subscription records",
        ],
      }}
      table={{ columns: 7, tabs: false, filters: "revenue" }}
    />
  )
}
