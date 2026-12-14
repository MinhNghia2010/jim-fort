import { FormSkeleton } from "@/components/loading/FormSkeleton"

export default function Loading() {
  return (
    <FormSkeleton
      title="Create membership plan"
      description="Build a package from real facility, room, and pricing data."
      variant="create-plan"
    />
  )
}
