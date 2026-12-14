"use client"

import { useState } from "react"

import { PageShell } from "@/components/PageShell"
import { ActiveCount } from "../Catalog"
import {
  Bars,
  Metric,
  Ring,
  shareOf,
  SummaryGrid,
} from "@/components/screens/shared/OverviewSummary"
import { OwnerVouchersTable } from "@/components/screens/owner/vouchers/OwnerVouchersTable"
import type { OwnerVouchersPageProps } from "@/components/screens/owner/vouchers/OwnerVouchersPage"
import {
  ALL_MONTHS_VALUE,
  getTableMonthFilterLabel,
  matchesTableMonthFilter,
} from "@/components/TableMonthFilter"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

export function OwnerVouchersClientContent({
  facilityLabel,
  vouchers,
  activeVoucherCount,
  redeemedVoucherCount,
  discountImpactLabel,
  errorMessage,
  canManage = true,
}: OwnerVouchersPageProps) {
  const [monthFilter, setMonthFilter] = useState(ALL_MONTHS_VALUE)
  const summaryVouchers =
    monthFilter === ALL_MONTHS_VALUE
      ? vouchers
      : vouchers.filter((voucher) =>
          matchesTableMonthFilter(
            voucher.startsAt,
            monthFilter,
            "Asia/Ho_Chi_Minh"
          )
        )
  const selectedActiveVoucherCount = summaryVouchers.filter(
    (voucher) => voucher.status === "active"
  ).length
  const selectedRedemptionCount = summaryVouchers.reduce(
    (total, voucher) => total + voucher.usage,
    0
  )
  const selectedDiscountImpact = summaryVouchers.reduce(
    (total, voucher) => total + voucher.discountImpact,
    0
  )
  const isAllMonths = monthFilter === ALL_MONTHS_VALUE
  const selectedMonthLabel = getTableMonthFilterLabel(
    monthFilter,
    "Selected month"
  )

  const quantity = summaryVouchers.reduce(
    (total, voucher) => total + voucher.quantity,
    0
  )
  const redeemed = isAllMonths ? redeemedVoucherCount : selectedRedemptionCount
  const share = quantity
    ? Math.min(100, Math.round((100 * redeemed) / quantity))
    : 0
  const active = isAllMonths ? activeVoucherCount : selectedActiveVoucherCount
  const impacts = summaryVouchers
    .map((v) => v.discountImpact)
    .sort((a, b) => a - b)
    .slice(-3)
  const uses = summaryVouchers
    .map((v) => v.usage)
    .sort((a, b) => a - b)
    .slice(-10)

  return (
    <PageShell
      title="Vouchers"
      actions={<ActiveCount count={activeVoucherCount} />}
    >
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertTitle>Voucher data could not be loaded</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <OwnerVouchersTable
        renderSummary={(show) => (
          <SummaryGrid label="Voucher summary">
            <Metric
              title="Discount impact"
              value={
                isAllMonths
                  ? discountImpactLabel
                  : currencyFormatter.format(selectedDiscountImpact)
              }
              caption={
                isAllMonths
                  ? facilityLabel
                  : "Codes starting in " + selectedMonthLabel
              }
              info="Total discounts applied. Bars compare the three codes with the highest discount totals."
              href="#voucher-results"
              action="See top discounts"
              onAction={() => show("impact_desc")}
            >
              <Bars values={impacts} />
            </Metric>
            <Metric
              title="Available vouchers"
              value={active.toLocaleString("en-US")}
              caption="Ready to redeem"
              info="Share of voucher codes in this selection that are currently active."
              href="#voucher-results"
              action="See active codes"
              onAction={() => show("expires_asc", "Active")}
            >
              <Ring percent={shareOf(active, summaryVouchers.length)} />
            </Metric>
            <Metric
              title="Redemptions"
              value={redeemed.toLocaleString("en-US")}
              caption={`Across ${summaryVouchers.length} ${summaryVouchers.length === 1 ? "code" : "codes"}`}
              info="Total uses of the selected codes. Bars compare the ten most used codes."
              href="#voucher-results"
              action="See most used"
              onAction={() => show("usage_desc")}
            >
              <Bars thin={uses.length > 4} values={uses} />
            </Metric>
            <Metric
              title="Redemption rate"
              value={share + "%"}
              caption={`${redeemed.toLocaleString("en-US")} of ${quantity.toLocaleString("en-US")} uses`}
              info="Total redemptions divided by the combined usage limits of the selected vouchers."
              href="#voucher-results"
              action="Compare rates"
              onAction={() => show("rate_desc")}
            >
              <Ring percent={share} />
            </Metric>
          </SummaryGrid>
        )}
        vouchers={vouchers}
        canManage={canManage}
        monthFilter={monthFilter}
        onMonthFilterChange={setMonthFilter}
      />
    </PageShell>
  )
}
