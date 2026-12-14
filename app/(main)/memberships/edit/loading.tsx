import { FormSkeleton } from "@/components/loading/FormSkeleton"

export default function Loading() {
  return (
    <FormSkeleton
      title="Edit membership plan"
      description="Update an existing package and preview the card before saving."
      variant="edit-plan"
    />
  )
}
