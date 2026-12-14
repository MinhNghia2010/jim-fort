import {
  Bars,
  Metric,
  Ring,
  SummaryGrid,
  Trend,
} from "@/components/screens/shared/DashboardSummary"
import {
  currencyFormatter,
  type OwnerOverviewPageProps,
} from "@/lib/owner-overview"

function UnavailableMetric({ title, href }: { title: string; href: string }) {
  return (
    <Metric
      title={title}
      info="Refresh to try again"
      value="—"
      caption="Temporarily unavailable"
      href={href}
      action="View details"
    >
      {null}
    </Metric>
  )
}

export function OwnerSummary(props: OwnerOverviewPageProps) {
  const {
    unavailable,
    totalRevenue,
    revenueGrowth,
    periodLabel,
    monthlyRevenue,
    monthlyRevenueGrowth,
    totalMembers,
    memberGrowth,
    totalActiveMemberships,
    membershipTypes,
    membersByMonth,
    revenueByMonth,
  } = props
  const revenue = revenueByMonth.map((m) => m.value)
  const recent = membersByMonth.at(-1)?.value ?? 0
  const share = totalMembers ? Math.round((recent / totalMembers) * 100) : 0
  const types = membershipTypes
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
  return (
    <SummaryGrid label="Owner summary">
      {unavailable?.revenue ? (
        <UnavailableMetric title="Total revenue" href="/revenue" />
      ) : (
        <Metric
          title="Total revenue"
          info={`Payments received during ${periodLabel}. Bars show the last three months.`}
          value={currencyFormatter.format(totalRevenue)}
          growth={revenueGrowth}
          caption={revenueGrowth === undefined ? periodLabel : "vs last period"}
          href="/revenue"
          action="See revenue"
        >
          <Bars values={revenue.slice(-3)} />
        </Metric>
      )}
      {unavailable?.revenue ? (
        <UnavailableMetric title="This month" href="/revenue" />
      ) : (
        <Metric
          title="This month"
          info="Membership payments this month. The line shows monthly revenue over the last five months."
          value={currencyFormatter.format(monthlyRevenue)}
          growth={monthlyRevenueGrowth}
          caption={
            monthlyRevenueGrowth === undefined
              ? "Membership payments"
              : "vs last month"
          }
          href="/revenue"
          action="See payments"
        >
          <Trend values={revenue} />
        </Metric>
      )}
      {unavailable?.members ? (
        <UnavailableMetric title="Active members" href="/members" />
      ) : (
        <Metric
          title="Active members"
          info={`${share}% of active members started a current plan this month.`}
          value={totalMembers.toLocaleString("en-US")}
          growth={memberGrowth}
          caption={
            memberGrowth === undefined ? "With a live plan" : "vs last month"
          }
          href="/members"
          action="See members"
        >
          <Ring percent={share} />
        </Metric>
      )}
      {unavailable?.members ? (
        <UnavailableMetric title="Active plans" href="/memberships" />
      ) : (
        <Metric
          title="Active plans"
          info="Running subscriptions. Bars compare the ten most popular plan types, largest on the right."
          value={totalActiveMemberships.toLocaleString("en-US")}
          caption={
            unavailable?.types
              ? "Running subscriptions"
              : types.length +
                " plan " +
                (types.length === 1 ? "type" : "types")
          }
          href="/memberships"
          action="See plans"
        >
          {!unavailable?.types && (
            <Bars
              thin
              values={types
                .slice(0, 10)
                .reverse()
                .map((t) => t.count)}
            />
          )}
        </Metric>
      )}
    </SummaryGrid>
  )
}
