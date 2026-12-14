import { FormSkeleton } from "@/components/loading/FormSkeleton"

export default function Loading() {
  return (
    <FormSkeleton
      title="Create voucher"
      variant="voucher"
      description="Create a real discount code with launch dates, end dates, and a redemption quantity."
    />
  )
}
