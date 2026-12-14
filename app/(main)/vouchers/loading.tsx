"use client"

import { TablePageSkeleton } from "@/components/loading/PageSkeletons"
import { useWorkspace } from "@/components/WorkspaceContext"

export default function Loading() {
  const owner = useWorkspace()?.role === "owner"
  return (
    <TablePageSkeleton
      label="Loading vouchers"
      eyebrow
      title="Vouchers"
      description="Discount codes, launch windows, quantities, and redemption impact."
      tiles={{
        count: 3,
        captions: [
          "Active and currently redeemable",
          "Total voucher redemptions",
          "Total value from voucher redemptions",
        ],
      }}
      table={{ columns: 7, actions: owner ? 1 : 0, filters: "vouchers" }}
    />
  )
}
