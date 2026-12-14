import {
  currencyFormatter,
  dateFormatter,
  equipmentStatuses,
  formatUtcMonthKey,
  membershipColorClasses,
  monthFormatter,
  roomColorClasses,
  type AverageMonthlyMetric,
  type MembershipPackageRoomRecord,
  type RoomRecord,
  type EquipmentStatus,
  type EquipmentStatusCount,
  type FacilityDistributionItem,
  type MembershipPackageRecord,
  type MembershipTypeMetric,
  type MonthBucket,
  type MonthlyMetric,
  type OwnerOverviewPageProps,
  type PaymentRecord,
  type SubscriptionRecord,
} from "@/lib/owner-overview"
import { fetchAllPages } from "@/lib/supabase/fetch-all-pages"
import { createClient } from "@/lib/supabase/server"

function addUtcMonths(date: Date, amount: number) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1)
  )
}

function getMonthBuckets(count: number, anchor = new Date()): MonthBucket[] {
  const anchorMonth = new Date(
    Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1)
  )

  return Array.from({ length: count }, (_, index) => {
    const start = addUtcMonths(anchorMonth, index - count + 1)

    return {
      month: monthFormatter.format(start),
      monthKey: formatUtcMonthKey(start),
      start,
      end: addUtcMonths(start, 1),
    }
  })
}

function getDate(value: string | null) {
  if (!value) {
    return null
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? null : date
}

function isInRange(date: Date | null, start: Date, end: Date) {
  return date !== null && date >= start && date < end
}

function toNumber(value: number | string) {
  const numberValue = typeof value === "number" ? value : Number(value)

  return Number.isFinite(numberValue) ? numberValue : 0
}

function sumPaymentsInRange(
  payments: readonly PaymentRecord[],
  start: Date,
  end: Date
) {
  return payments.reduce((sum, payment) => {
    const paidAt = getDate(payment.paid_at)

    if (!isInRange(paidAt, start, end)) {
      return sum
    }

    return sum + toNumber(payment.amount)
  }, 0)
}

function roundToTenth(value: number) {
  return Math.round(value * 10) / 10
}

function getGrowthPercentage(current: number, previous: number) {
  if (previous === 0) {
    return undefined
  }

  return roundToTenth(((current - previous) / previous) * 100)
}

function formatAverage(value: number) {
  return Number.isInteger(value) ? value.toString() : value.toFixed(1)
}

function formatPeriodLabel(monthBuckets: readonly MonthBucket[]) {
  const firstBucket = monthBuckets[0]
  const lastBucket = monthBuckets[monthBuckets.length - 1]

  if (!firstBucket || !lastBucket) {
    return ""
  }

  const lastVisibleDay = new Date(
    lastBucket.end.getTime() - 24 * 60 * 60 * 1000
  )

  return `${dateFormatter.format(firstBucket.start)} - ${dateFormatter.format(
    lastVisibleDay
  )}`
}

function countUniqueMembers(subscriptions: readonly SubscriptionRecord[]) {
  return new Set(subscriptions.map((subscription) => subscription.member_id))
    .size
}

function getSubscriptionStartDate(subscription: SubscriptionRecord) {
  return getDate(subscription.activated_at) ?? getDate(subscription.created_at)
}

function getNewMembersByMonth(
  subscriptions: readonly SubscriptionRecord[],
  monthBuckets: readonly MonthBucket[]
): MonthlyMetric[] {
  return monthBuckets.map((bucket) => {
    const memberIds = new Set<string>()

    subscriptions.forEach((subscription) => {
      if (
        isInRange(
          getSubscriptionStartDate(subscription),
          bucket.start,
          bucket.end
        )
      ) {
        memberIds.add(subscription.member_id)
      }
    })

    return {
      month: bucket.month,
      monthKey: bucket.monthKey,
      value: memberIds.size,
    }
  })
}

function getRevenueByMonth(
  payments: readonly PaymentRecord[],
  monthBuckets: readonly MonthBucket[]
): MonthlyMetric[] {
  return monthBuckets.map((bucket) => ({
    month: bucket.month,
    monthKey: bucket.monthKey,
    value: sumPaymentsInRange(payments, bucket.start, bucket.end),
  }))
}

function buildEquipmentOverview(
  equipmentRows: readonly { status: EquipmentStatus; room_id: string | null }[],
  rooms: Map<string, string>
) {
  const roomNames = new Set<string>()
  const equipmentCountByStatus = new Map<EquipmentStatus, number>()

  equipmentRows.forEach((equipment) => {
    const room = equipment.room_id && rooms.get(equipment.room_id)

    if (room) {
      roomNames.add(room)
    }

    equipmentCountByStatus.set(
      equipment.status,
      (equipmentCountByStatus.get(equipment.status) ?? 0) + 1
    )
  })

  return {
    equipmentRooms: Array.from(roomNames).sort(),
    equipmentStatusCounts: equipmentStatuses.map((status) => ({
      status,
      count: equipmentCountByStatus.get(status) ?? 0,
    })) satisfies EquipmentStatusCount[],
  }
}

function buildFacilityDistribution(
  activeSubscriptions: readonly SubscriptionRecord[],
  access: readonly MembershipPackageRoomRecord[],
  rooms: Map<string, string>
): FacilityDistributionItem[] {
  const roomsByPackage = new Map<string, string[]>()
  for (const { package_id, room_id } of access) {
    const ids = roomsByPackage.get(package_id) ?? []
    ids.push(room_id)
    roomsByPackage.set(package_id, ids)
  }
  const roomAccessCounts = new Map<string, number>()

  activeSubscriptions.forEach((subscription) => {
    const roomIds = roomsByPackage.get(subscription.package_id) ?? []
    roomIds.forEach((id) => {
      const roomName = rooms.get(id)
      if (roomName) {
        roomAccessCounts.set(
          roomName,
          (roomAccessCounts.get(roomName) ?? 0) + 1
        )
      }
    })
  })

  const totalAccesses = Array.from(roomAccessCounts.values()).reduce(
    (sum, count) => sum + count,
    0
  )

  if (totalAccesses === 0) {
    return []
  }

  return Array.from(roomAccessCounts.entries())
    .sort(([, aCount], [, bCount]) => bCount - aCount)
    .map(([roomName, count], index) => ({
      label: roomName,
      code: roomName.trim().slice(0, 1).toUpperCase(),
      percentage: roundToTenth((count / totalAccesses) * 100),
      colorClass: roomColorClasses[index % roomColorClasses.length],
    }))
}

function buildMembershipTypes(
  activeSubscriptions: readonly SubscriptionRecord[],
  packages: readonly MembershipPackageRecord[]
): MembershipTypeMetric[] {
  const activeCountsByPackageId = new Map<string, number>()

  activeSubscriptions.forEach((subscription) => {
    activeCountsByPackageId.set(
      subscription.package_id,
      (activeCountsByPackageId.get(subscription.package_id) ?? 0) + 1
    )
  })

  const totalActive = activeSubscriptions.length

  if (totalActive === 0) {
    return []
  }

  return packages
    .map((membershipPackage, index) => {
      const count = activeCountsByPackageId.get(membershipPackage.id) ?? 0
      const colors =
        membershipColorClasses[index % membershipColorClasses.length]

      return {
        label: membershipPackage.name,
        count,
        percentage: roundToTenth((count / totalActive) * 100),
        dotColorClass: colors.dotColorClass,
        color: colors.color,
      }
    })
    .filter((membership) => membership.percentage > 0)
}

async function getOverviewData(start: Date, end: Date) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .rpc("owner_dashboard_data", {
      window_start: start.toISOString(),
      window_end: end.toISOString(),
    })
    .abortSignal(AbortSignal.timeout(5000))

  // Older deployments may not have the new RPC yet.
  if (error?.code === "PGRST202" || error?.code === "42883")
    return getLegacyOverviewData(start, end)

  if (error || !data) {
    console.error("[Owner overview]", error?.message ?? "Missing dashboard")
    return {
      unavailable: {
        revenue: true,
        members: true,
        types: true,
        distribution: true,
        equipment: true,
      },
      rooms: new Map<string, string>(),
      access: [],
      equipmentRows: [],
      paidPayments: [],
      subscriptions: [],
      membershipPackages: [],
    }
  }
  const result = data as {
    rooms: RoomRecord[]
    access: MembershipPackageRoomRecord[]
    equipmentRows: { status: EquipmentStatus; room_id: string | null }[]
    paidPayments: PaymentRecord[]
    subscriptions: SubscriptionRecord[]
    membershipPackages: MembershipPackageRecord[]
  }
  return {
    ...result,
    rooms: new Map(result.rooms.map((room) => [room.id, room.name])),
    unavailable: {
      revenue: false,
      members: false,
      types: false,
      distribution: false,
      equipment: false,
    },
  }
}

async function getLegacyOverviewData(start: Date, end: Date) {
  const supabase = await createClient()
  // One deadline across all pages. Never report a partial page set as a total.
  const signal = AbortSignal.timeout(5000)
  const [payments, subscriptions, packages, equipment, access, rooms] =
    await Promise.all([
      fetchAllPages(
        supabase
          .from("membership_payments")
          .select("amount, paid_at")
          .eq("status", "paid")
          .gte("paid_at", start.toISOString())
          .lt("paid_at", end.toISOString())
          .order("paid_at")
          .order("id")
          .abortSignal(signal)
      ),
      fetchAllPages(
        supabase
          .from("membership_subscriptions")
          .select("id, member_id, package_id, status, activated_at, created_at")
          .eq("status", "active")
          .order("id")
          .abortSignal(signal)
      ),
      fetchAllPages(
        supabase
          .from("membership_packages")
          .select("id, name")
          .order("name")
          .order("id")
          .abortSignal(signal)
      ),
      fetchAllPages(
        supabase
          .from("gym_equipments")
          .select("status, room_id")
          .order("id")
          .abortSignal(signal)
      ),
      fetchAllPages(
        supabase
          .from("membership_package_rooms")
          .select("package_id, room_id")
          .order("package_id")
          .order("room_id")
          .abortSignal(signal)
      ),
      fetchAllPages(
        supabase
          .from("rooms")
          .select("id, name")
          .order("id")
          .abortSignal(signal)
      ),
    ])

  for (const [source, result] of Object.entries({
    payments,
    subscriptions,
    packages,
    equipment,
    access,
    rooms,
  })) {
    if (result.error)
      console.error("[Owner overview]", source, result.error.message)
  }
  const roomRows: RoomRecord[] = rooms.error ? [] : rooms.data
  return {
    unavailable: {
      revenue: !!payments.error,
      members: !!subscriptions.error,
      types: !!(subscriptions.error || packages.error),
      distribution: !!(subscriptions.error || access.error || rooms.error),
      equipment: !!(equipment.error || rooms.error),
    },
    rooms: new Map(roomRows.map((room) => [room.id, room.name])),
    access: access.error ? [] : access.data,
    equipmentRows: equipment.error ? [] : equipment.data,
    paidPayments: payments.error ? [] : payments.data,
    subscriptions: subscriptions.error ? [] : subscriptions.data,
    membershipPackages: packages.error ? [] : packages.data,
  }
}

export async function getOwnerOverviewPageProps(): Promise<OwnerOverviewPageProps> {
  const monthBuckets = getMonthBuckets(5)
  const firstMonth = monthBuckets[0]
  const lastMonth = monthBuckets[monthBuckets.length - 1]
  const previousMonth = monthBuckets[monthBuckets.length - 2]
  const previousWindowStart = addUtcMonths(
    firstMonth.start,
    -monthBuckets.length
  )
  const {
    unavailable,
    rooms,
    access,
    equipmentRows,
    paidPayments,
    subscriptions: activeSubscriptions,
    membershipPackages,
  } = await getOverviewData(previousWindowStart, lastMonth.end)
  const currentRevenue = sumPaymentsInRange(
    paidPayments,
    firstMonth.start,
    lastMonth.end
  )
  const previousRevenue = sumPaymentsInRange(
    paidPayments,
    previousWindowStart,
    firstMonth.start
  )
  const monthlyRevenue = sumPaymentsInRange(
    paidPayments,
    lastMonth.start,
    lastMonth.end
  )
  const previousMonthlyRevenue = previousMonth
    ? sumPaymentsInRange(paidPayments, previousMonth.start, previousMonth.end)
    : 0
  const membersByMonth = getNewMembersByMonth(activeSubscriptions, monthBuckets)
  const averageNewMembers =
    membersByMonth.reduce((sum, month) => sum + month.value, 0) /
    monthBuckets.length
  const activeMembershipsByMonth = monthBuckets.map(
    (bucket) =>
      activeSubscriptions.filter((subscription) => {
        const startedAt = getSubscriptionStartDate(subscription)

        return startedAt !== null && startedAt < bucket.end
      }).length
  )
  const averageActiveMemberships =
    activeMembershipsByMonth.reduce((sum, count) => sum + count, 0) /
    monthBuckets.length
  const previousActiveMemberCount = countUniqueMembers(
    activeSubscriptions.filter((subscription) => {
      const startedAt = getSubscriptionStartDate(subscription)

      return startedAt !== null && startedAt < lastMonth.start
    })
  )
  const averageMonthlyMetrics: AverageMonthlyMetric[] = [
    {
      label: "Gym revenue",
      value: currencyFormatter.format(currentRevenue / monthBuckets.length),
    },
    {
      label: "New members",
      value: formatAverage(averageNewMembers),
      detail: "average joins",
    },
    {
      label: "Active memberships",
      value: formatAverage(averageActiveMemberships),
      detail: "monthly average",
    },
  ]
  const { equipmentRooms, equipmentStatusCounts } = buildEquipmentOverview(
    equipmentRows,
    rooms
  )
  const totalMembers = countUniqueMembers(activeSubscriptions)

  return {
    unavailable,
    totalRevenue: currentRevenue,
    previousRevenue,
    revenueChange: currentRevenue - previousRevenue,
    revenueGrowth: getGrowthPercentage(currentRevenue, previousRevenue),
    periodLabel: formatPeriodLabel(monthBuckets),
    totalMembers,
    memberGrowth: getGrowthPercentage(totalMembers, previousActiveMemberCount),
    monthlyRevenue,
    monthlyRevenueGrowth: getGrowthPercentage(
      monthlyRevenue,
      previousMonthlyRevenue
    ),
    revenueByMonth: getRevenueByMonth(paidPayments, monthBuckets),
    membersByMonth,
    averageMonthlyMetrics,
    facilityDistribution: buildFacilityDistribution(
      activeSubscriptions,
      access,
      rooms
    ),
    membershipTypes: buildMembershipTypes(
      activeSubscriptions,
      membershipPackages
    ),
    totalActiveMemberships: activeSubscriptions.length,
    equipmentRooms,
    equipmentStatusCounts,
  }
}
