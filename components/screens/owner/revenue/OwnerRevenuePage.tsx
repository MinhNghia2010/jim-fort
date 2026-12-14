import { getOwnerRevenuePageData } from "@/app/(main)/revenue/data"
import { OwnerRevenueClientContent } from "@/components/screens/owner/revenue/OwnerRevenueClientContent"

export interface RevenueHistoryRow {
  id: string
  memberId: string
  type: "Membership subscription"
  memberName: string
  memberPhone: string
  packageName: string
  subscriptionStatus: string
  methodLabel: string
  paidAt: string
  paidAtLabel: string
  paidDateKey: string
  amount: number
  amountLabel: string
}

export interface OwnerRevenuePageProps {
  rows: readonly RevenueHistoryRow[]
  demo?: boolean
  todayKey: string
  errorMessage?: string
}

export async function OwnerRevenuePage({ demo }: { demo: boolean }) {
  const revenuePageProps = await getOwnerRevenuePageData(demo)

  return (
    <OwnerRevenueClientContent
      key={demo ? "demo" : "live"}
      demo={demo}
      {...revenuePageProps}
    />
  )
}
