import {
  getEquipmentHref,
  resolveSegment,
  withSlugs,
  equipmentSku,
} from "@/lib/facility-paths"
export {
  getEquipmentHref,
  getFacilityHref,
  getRoomHref,
  getCreateRoomHref,
  getRoomEquipmentHref,
  getCreateEquipmentHref,
} from "@/lib/facility-paths"
import { cache } from "react"
import type {
  OwnerRoomEquipmentRow,
  RoomEquipmentStatus,
} from "@/components/screens/owner/facility/OwnerRoomEquipmentTable"
import { createClient } from "@/lib/supabase/server"
import { getAuthenticatedUser } from "@/lib/auth/current-user"

export type RoomStatus = "active" | "maintenance" | "closed"

export interface FacilityListItem {
  slug: string
  id: string
  name: string
  address: string
  phone: string
  description: string
  roomCount: number
  equipmentCount: number
  activeEquipmentCount: number
  maintenanceEquipmentCount: number
  activeStaffCount: number
  activeMemberCount: number
}

export interface FacilityRoomView {
  slug: string
  id: string
  name: string
  description: string
  status: RoomStatus
  equipmentCount: number
  activeEquipmentCount: number
  issueEquipmentCount: number
  updatedAtLabel: string
}

export interface FacilityDetailView extends FacilityListItem {
  totalStaff: number
  totalMembers: number
  statusCounts: Record<RoomEquipmentStatus, number>
  createdAtLabel: string
  updatedAtLabel: string
  rooms: FacilityRoomView[]
}

export interface FacilityPageData {
  facilities: FacilityListItem[]
  totalRooms: number
  totalEquipment: number
  activeEquipment: number
  activeMembers: number
  errorMessage?: string
}

export interface FacilityDetailPageData {
  facility: FacilityDetailView | null
  errorMessage?: string
}

export interface FacilityRoomPageData {
  facility: FacilityListItem | null
  room: FacilityRoomView | null
  statusCounts: Record<RoomEquipmentStatus, number>
  equipmentPreview: OwnerRoomEquipmentRow[]
  errorMessage?: string
}

export interface RoomEquipmentPageData {
  statusCounts: Record<RoomEquipmentStatus, number>
  facility: FacilityListItem | null
  room: FacilityRoomView | null
  equipments: OwnerRoomEquipmentRow[]
  errorMessage?: string
}

export interface EquipmentDetailView extends OwnerRoomEquipmentRow {
  category: string
  description: string
  createdAtLabel: string
  updatedAtLabel: string
}

export interface EquipmentIssueReportView {
  id: string
  previousStatus: RoomEquipmentStatus
  newStatus: RoomEquipmentStatus
  issue: string
  createdAt: string
  createdAtLabel: string
  reporterName: string
}

export interface EquipmentDetailPageData {
  facility: FacilityListItem | null
  room: FacilityRoomView | null
  equipment: EquipmentDetailView | null
  issueReports: EquipmentIssueReportView[]
  errorMessage?: string
}

type FacilityRecord = {
  slug: string
  id: string
  name: string
  address: string | null
  phone: string | null
  description: string | null
  created_at: string
  updated_at: string
}

type RoomRecord = {
  slug: string
  id: string
  facility_id: string
  name: string
  description: string | null
  status: string | null
  created_at: string
  updated_at: string
}

type EquipmentRecord = {
  id: string
  facility_id: string
  room_id: string | null
  name: string
  category: string | null
  equipment_code: string | null
  serial_number: string | null
  brand: string | null
  model: string | null
  description: string | null
  purchase_date: string | null
  purchase_price: string | number | null
  status: string | null
  note: string | null
  created_at: string
  updated_at: string
}

type UserRelation = {
  full_name: string | null
}

type EquipmentIssueReportRecord = {
  id: string
  previous_status: string
  new_status: string
  issue: string
  created_at: string
  reporter: UserRelation | UserRelation[] | null
}

type StaffRecord = {
  id: string
  facility_id: string
  status: string
}

type SubscriptionRecord = {
  id: string
  facility_id: string
  member_id: string
  status: string
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
})

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
})

function normalizeRoomStatus(status: string | null | undefined): RoomStatus {
  if (status === "maintenance" || status === "closed") {
    return status
  }

  return "active"
}

function normalizeEquipmentStatus(
  status: string | null | undefined
): RoomEquipmentStatus {
  if (status === "maintenance" || status === "broken" || status === "retired") {
    return status
  }

  return "active"
}

function toNumber(value: string | number | null | undefined) {
  const number = Number(value ?? 0)

  return Number.isFinite(number) ? number : 0
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "Not recorded"
  }

  const date = new Date(value)

  return Number.isNaN(date.valueOf())
    ? "Not recorded"
    : dateFormatter.format(date)
}

function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return "Not recorded"
  }

  const date = new Date(value)

  return Number.isNaN(date.valueOf())
    ? "Not recorded"
    : dateTimeFormatter.format(date)
}

function getSingleRelation<T>(relation: T | T[] | null | undefined) {
  if (Array.isArray(relation)) {
    return relation[0] ?? null
  }

  return relation ?? null
}

function groupByFacility<T extends { facility_id: string }>(
  rows: readonly T[]
) {
  const grouped = new Map<string, T[]>()

  for (const row of rows) {
    const facilityRows = grouped.get(row.facility_id) ?? []
    facilityRows.push(row)
    grouped.set(row.facility_id, facilityRows)
  }

  return grouped
}

function countActiveMembers(subscriptions: readonly SubscriptionRecord[]) {
  return new Set(
    subscriptions
      .filter((subscription) => subscription.status === "active")
      .map((subscription) => subscription.member_id)
  ).size
}

function buildFacilityListItem({
  facility,
  rooms,
  equipments,
  staffs,
  subscriptions,
}: {
  facility: FacilityRecord
  rooms: readonly RoomRecord[]
  equipments: readonly EquipmentRecord[]
  staffs: readonly StaffRecord[]
  subscriptions: readonly SubscriptionRecord[]
}): FacilityListItem {
  return {
    id: facility.id,
    slug: facility.slug,
    name: facility.name,
    address: facility.address ?? "No address recorded",
    phone: facility.phone ?? "No phone recorded",
    description:
      facility.description ?? "No facility description has been added.",
    roomCount: rooms.length,
    equipmentCount: equipments.length,
    activeEquipmentCount: equipments.filter(
      (equipment) => normalizeEquipmentStatus(equipment.status) === "active"
    ).length,
    maintenanceEquipmentCount: equipments.filter(
      (equipment) =>
        normalizeEquipmentStatus(equipment.status) === "maintenance"
    ).length,
    activeStaffCount: staffs.filter((staff) => staff.status === "active")
      .length,
    activeMemberCount: countActiveMembers(subscriptions),
  }
}

function buildRoomView({
  room,
  equipments,
}: {
  room: RoomRecord
  equipments: readonly EquipmentRecord[]
}): FacilityRoomView {
  return {
    id: room.id,
    slug: room.slug,
    name: room.name,
    description: room.description ?? "No room description has been added.",
    status: normalizeRoomStatus(room.status),
    equipmentCount: equipments.length,
    activeEquipmentCount: equipments.filter(
      (equipment) => normalizeEquipmentStatus(equipment.status) === "active"
    ).length,
    issueEquipmentCount: equipments.filter((equipment) => {
      const status = normalizeEquipmentStatus(equipment.status)

      return status === "maintenance" || status === "broken"
    }).length,
    updatedAtLabel: formatDate(room.updated_at),
  }
}

function mapEquipment(
  equipment: EquipmentRecord & { slug: string }
): OwnerRoomEquipmentRow {
  const cost = toNumber(equipment.purchase_price)

  return {
    id: equipment.id,
    slug: equipment.slug,
    name: equipment.name,
    status: normalizeEquipmentStatus(equipment.status),
    code: equipment.equipment_code ?? "No code",
    serial: equipment.serial_number ?? "No serial",
    brand: equipment.brand ?? "Unknown brand",
    model: equipment.model ?? "Unknown model",
    purchasedAt: equipment.purchase_date,
    purchasedAtLabel: formatDate(equipment.purchase_date),
    cost,
    costLabel: currencyFormatter.format(cost),
    note: equipment.note,
  }
}

function mapEquipmentDetail(
  equipment: EquipmentRecord & { slug: string }
): EquipmentDetailView {
  return {
    ...mapEquipment(equipment),
    category: equipment.category ?? "Uncategorized",
    description:
      equipment.description ?? "No equipment description has been added.",
    createdAtLabel: formatDate(equipment.created_at),
    updatedAtLabel: formatDate(equipment.updated_at),
  }
}

function mapEquipmentIssueReport(
  report: EquipmentIssueReportRecord
): EquipmentIssueReportView {
  const reporter = getSingleRelation(report.reporter)

  return {
    id: report.id,
    previousStatus: normalizeEquipmentStatus(report.previous_status),
    newStatus: normalizeEquipmentStatus(report.new_status),
    issue: report.issue,
    createdAt: report.created_at,
    createdAtLabel: formatDateTime(report.created_at),
    reporterName: reporter?.full_name?.trim() || "Manager",
  }
}

// One request-scoped lookup for the user's facilities and their room paths.
export const getFacilityDirectory = cache(async () => {
  const user = await getAuthenticatedUser()
  if (user.role !== "manager" && user.role !== "owner") return []
  const supabase = await createClient()
  const fields =
    "id, name, address, phone, description, created_at, updated_at, rooms(id, facility_id, name, description, status, created_at, updated_at)"
  const query = supabase.from("gym_facilities")
  const result = await (
    user.role === "manager"
      ? query
          .select(fields + ", facility_managers!inner(manager_id)")
          .eq("facility_managers.manager_id", user.id)
      : query.select(fields).eq("owner_id", user.id)
  ).order("created_at")
  if (result.error)
    throw new Error(`Unable to load facilities: ${result.error.message}`)
  const rows = (result.data ?? []) as unknown as (Omit<
    FacilityRecord,
    "slug"
  > & { rooms: Omit<RoomRecord, "slug">[] })[]
  return withSlugs(rows, "facility").map((facility) => ({
    ...facility,
    rooms: withSlugs(facility.rooms, "room").sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  }))
})

export async function getEquipmentLinks(
  items: {
    id: string
    facility_id: string
    room_id: string | null
    equipment_code: string | null
  }[]
) {
  const links = new Map<string, string>()
  if (!items.length) return links
  const directory = await getFacilityDirectory()
  // Missing SKUs need the complete room's name ordering to resolve duplicates.
  const rooms = [
    ...new Set(
      items.flatMap((item) =>
        item.room_id && !equipmentSku(item.equipment_code) ? [item.room_id] : []
      )
    ),
  ]
  const names = new Map<string, string>()
  if (rooms.length) {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("gym_equipments")
      .select("id, room_id, name, equipment_code, created_at")
      .in("room_id", rooms)
    if (error) throw error
    for (const room of rooms) {
      const rows = (data ?? []).filter((row) => row.room_id === room)
      for (const row of withSlugs(rows, "equipment"))
        names.set(row.id, row.slug)
    }
  }
  for (const item of items) {
    const facility = directory.find((f) => f.id === item.facility_id)
    const room = facility?.rooms.find((r) => r.id === item.room_id)
    const slug = equipmentSku(item.equipment_code) ?? names.get(item.id)
    if (facility && room && slug)
      links.set(item.id, getEquipmentHref(facility.slug, room.slug, slug))
  }
  return links
}

export async function getFacilityPageData(): Promise<FacilityPageData> {
  const facilities = await getFacilityDirectory()
  const allowedFacilityIds = facilities.map((f) => f.id)
  if (!allowedFacilityIds.length) {
    return {
      facilities: [],
      totalRooms: 0,
      totalEquipment: 0,
      activeEquipment: 0,
      activeMembers: 0,
    }
  }
  const supabase = await createClient()

  const equipmentQuery = supabase
    .from("gym_equipments")
    .select(
      "id, facility_id, room_id, name, category, equipment_code, serial_number, brand, model, description, purchase_date, purchase_price, status, note, created_at, updated_at"
    )

  equipmentQuery.in("facility_id", allowedFacilityIds)

  const staffsQuery = supabase.from("staffs").select("id, facility_id, status")

  staffsQuery.in("facility_id", allowedFacilityIds)

  const subscriptionsQuery = supabase
    .from("membership_subscriptions")
    .select("id, facility_id, member_id, status")

  subscriptionsQuery.in("facility_id", allowedFacilityIds)

  const [equipmentResult, staffsResult, subscriptionsResult] =
    await Promise.all([equipmentQuery, staffsQuery, subscriptionsQuery])

  const rooms = facilities.flatMap((f) => f.rooms)
  const equipments = (equipmentResult.data ?? []) as EquipmentRecord[]
  const staffs = (staffsResult.data ?? []) as StaffRecord[]
  const subscriptions = (subscriptionsResult.data ?? []) as SubscriptionRecord[]
  const equipmentByFacility = groupByFacility(equipments)
  const staffsByFacility = groupByFacility(staffs)
  const subscriptionsByFacility = groupByFacility(subscriptions)
  const facilityItems = facilities.map((facility) =>
    buildFacilityListItem({
      facility,
      rooms: facility.rooms,
      equipments: equipmentByFacility.get(facility.id) ?? [],
      staffs: staffsByFacility.get(facility.id) ?? [],
      subscriptions: subscriptionsByFacility.get(facility.id) ?? [],
    })
  )
  const queryError = [
    equipmentResult.error,
    staffsResult.error,
    subscriptionsResult.error,
  ].find(Boolean)

  return {
    facilities: facilityItems,
    totalRooms: rooms.length,
    totalEquipment: equipments.length,
    activeEquipment: equipments.filter(
      (equipment) => normalizeEquipmentStatus(equipment.status) === "active"
    ).length,
    activeMembers: countActiveMembers(subscriptions),
    errorMessage: queryError?.message,
  }
}

export async function getFacilityDetailPageData(
  facilityId: string
): Promise<FacilityDetailPageData> {
  const facility = resolveSegment(await getFacilityDirectory(), facilityId)
  if (!facility) return { facility: null }
  const rooms = facility.rooms
  const supabase = await createClient()
  const [equipmentResult, staffsResult, subscriptionsResult] =
    await Promise.all([
      supabase
        .from("gym_equipments")
        .select(
          "id, facility_id, room_id, name, category, equipment_code, serial_number, brand, model, description, purchase_date, purchase_price, status, note, created_at, updated_at"
        )
        .eq("facility_id", facility.id),
      supabase
        .from("staffs")
        .select("id, facility_id, status")
        .eq("facility_id", facility.id),
      supabase
        .from("membership_subscriptions")
        .select("id, facility_id, member_id, status")
        .eq("facility_id", facility.id),
    ])
  const equipments = (equipmentResult.data ?? []) as EquipmentRecord[]
  const equipmentsByRoom = new Map<string, EquipmentRecord[]>()

  for (const equipment of equipments) {
    if (!equipment.room_id) {
      continue
    }

    const roomEquipments = equipmentsByRoom.get(equipment.room_id) ?? []
    roomEquipments.push(equipment)
    equipmentsByRoom.set(equipment.room_id, roomEquipments)
  }

  const staffs = (staffsResult.data ?? []) as StaffRecord[]
  const subscriptions = (subscriptionsResult.data ?? []) as SubscriptionRecord[]
  const queryError = [
    equipmentResult.error,
    staffsResult.error,
    subscriptionsResult.error,
  ].find(Boolean)

  return {
    facility: {
      ...buildFacilityListItem({
        facility,
        rooms,
        equipments,
        staffs,
        subscriptions,
      }),
      totalStaff: staffs.length,
      totalMembers: new Set(subscriptions.map((row) => row.member_id)).size,
      statusCounts: getEquipmentStatusCounts(equipments),
      createdAtLabel: formatDate(facility.created_at),
      updatedAtLabel: formatDate(facility.updated_at),
      rooms: rooms.map((room) =>
        buildRoomView({
          room,
          equipments: equipmentsByRoom.get(room.id) ?? [],
        })
      ),
    },
    errorMessage: queryError?.message,
  }
}

function getEmptyEquipmentStatusCounts() {
  return {
    active: 0,
    maintenance: 0,
    broken: 0,
    retired: 0,
  } satisfies Record<RoomEquipmentStatus, number>
}

function getEquipmentStatusCounts(equipments: readonly EquipmentRecord[]) {
  const counts = getEmptyEquipmentStatusCounts()

  for (const equipment of equipments) {
    counts[normalizeEquipmentStatus(equipment.status)] += 1
  }

  return counts
}

async function getFacilityRoomContext(facilityId: string, roomId: string) {
  const facility = resolveSegment(await getFacilityDirectory(), facilityId)
  const room = facility && resolveSegment(facility.rooms, roomId)
  if (!facility || !room) {
    return {
      facility: null,
      room: null,
      equipmentRecords: [],
      statusCounts: getEmptyEquipmentStatusCounts(),
    }
  }
  const supabase = await createClient()
  const equipmentResult = await supabase
    .from("gym_equipments")
    .select(
      "id, facility_id, room_id, name, category, equipment_code, serial_number, brand, model, description, purchase_date, purchase_price, status, note, created_at, updated_at"
    )
    .eq("room_id", room.id)
    .eq("facility_id", facility.id)
    .order("name", { ascending: true })
  const equipmentRecords = withSlugs(
    (equipmentResult.data ?? []) as EquipmentRecord[],
    "equipment"
  )
  const rooms = [room]
  const facilityView = buildFacilityListItem({
    facility,
    rooms,
    equipments: equipmentRecords,
    staffs: [],
    subscriptions: [],
  })

  return {
    facility: facilityView,
    room: buildRoomView({ room, equipments: equipmentRecords }),
    equipmentRecords,
    statusCounts: getEquipmentStatusCounts(equipmentRecords),
    errorMessage: equipmentResult.error?.message,
  }
}

export async function getFacilityRoomPageData(
  facilityId: string,
  roomId: string
): Promise<FacilityRoomPageData> {
  const roomData = await getFacilityRoomContext(facilityId, roomId)

  return {
    facility: roomData.facility,
    room: roomData.room,
    statusCounts: roomData.statusCounts,
    equipmentPreview: roomData.equipmentRecords.slice(0, 5).map(mapEquipment),
    errorMessage: roomData.errorMessage,
  }
}

export async function getRoomEquipmentPageData(
  facilityId: string,
  roomId: string
): Promise<RoomEquipmentPageData> {
  const roomData = await getFacilityRoomContext(facilityId, roomId)

  return {
    facility: roomData.facility,
    room: roomData.room,
    statusCounts: roomData.statusCounts,
    equipments: roomData.equipmentRecords.map(mapEquipment),
    errorMessage: roomData.errorMessage,
  }
}

export async function getEquipmentDetailPageData(
  facilityId: string,
  roomId: string,
  equipmentId: string
): Promise<EquipmentDetailPageData> {
  const roomData = await getFacilityRoomContext(facilityId, roomId)
  const equipmentRecord =
    resolveSegment(roomData.equipmentRecords, equipmentId) ?? null
  const supabase = await createClient()
  const issueReportsResult = equipmentRecord
    ? await supabase
        .from("equipment_issue_reports")
        .select(
          `
            id,
            previous_status,
            new_status,
            issue,
            created_at,
            reporter:users!equipment_issue_reports_reported_by_manager_id_fkey(
              full_name
            )
          `
        )
        .eq("equipment_id", equipmentRecord.id)
        .order("created_at", { ascending: false })
    : { data: [], error: null }

  return {
    facility: roomData.facility,
    room: roomData.room,
    equipment: equipmentRecord ? mapEquipmentDetail(equipmentRecord) : null,
    issueReports: (
      (issueReportsResult.data ?? []) as unknown as EquipmentIssueReportRecord[]
    ).map(mapEquipmentIssueReport),
    errorMessage: roomData.errorMessage ?? issueReportsResult.error?.message,
  }
}
