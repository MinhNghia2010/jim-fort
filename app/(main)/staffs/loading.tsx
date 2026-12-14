import { TablePageSkeleton } from "@/components/loading/PageSkeletons"

export default function Loading() {
  return (
    <TablePageSkeleton
      label="Loading staff"
      title="Staffs"
      description="Manage and track all facility staffs."
      table={{ columns: 7, avatar: true, actions: 1 }}
    />
  )
}
