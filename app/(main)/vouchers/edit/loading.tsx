import { FormSkeleton } from "@/components/loading/FormSkeleton"

export default function Loading() {
  return (
    <FormSkeleton
      title="Edit voucher"
      variant="voucher"
      description="Update the voucher code, discount, launch window, and quantity."
    />
  )
}
