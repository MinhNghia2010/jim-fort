// Names are scoped to a directory, rooms to a facility, and equipment to a room.
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i

export function isLegacyId(value: string | undefined) {
  return !!value && uuid.test(value)
}

export function nameSlug(name: string, kind: string) {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
  if (!slug || uuid.test(slug)) return kind
  return slug === "create" ? kind + "-create" : slug
}

export function equipmentSku(code: string | null) {
  const sku = code?.trim()
  return sku && /^[A-Z0-9][A-Z0-9_-]*$/.test(sku) && !uuid.test(sku)
    ? sku
    : null
}

type NamedRecord = {
  id: string
  name: string
  created_at: string
  equipment_code?: string | null
}

export function withSlugs<T extends NamedRecord>(
  rows: readonly T[],
  kind: "facility" | "room" | "equipment"
) {
  const counts = new Map<string, number>()
  const slugs = new Map<string, string>()
  // Allocate duplicate names in creation order, independent of display sorting.
  const ordered = [...rows].sort(
    (a, b) =>
      a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
  )
  for (const row of ordered) {
    const sku = equipmentSku(row.equipment_code ?? null)
    let base = sku ?? nameSlug(row.name, kind)
    if (kind === "equipment" && !sku && /^[0-9-]+$/.test(base))
      base = "equipment-" + base
    const count = (counts.get(base) ?? 0) + 1
    counts.set(base, count)
    slugs.set(row.id, count === 1 ? base : base + "~" + count)
  }
  return rows.map((row) => ({ ...row, slug: slugs.get(row.id)! }))
}

export function resolveSegment<T extends { id: string; slug: string }>(
  rows: readonly T[],
  segment: string
) {
  return (
    rows.find((row) => row.slug === segment) ??
    rows.find((row) => row.id === segment)
  )
}

export function getFacilityHref(facility: string) {
  return `/facility/${encodeURIComponent(facility)}`
}

export function getRoomHref(facility: string, room: string) {
  return `${getFacilityHref(facility)}/rooms/${encodeURIComponent(room)}`
}

export function getCreateRoomHref(facility: string) {
  return `${getFacilityHref(facility)}/rooms/create`
}

export function getRoomEquipmentHref(facility: string, room: string) {
  return `${getRoomHref(facility, room)}/equipments`
}

export function getCreateEquipmentHref(facility: string, room: string) {
  return `${getRoomEquipmentHref(facility, room)}/create`
}

export function getEquipmentHref(
  facility: string,
  room: string,
  equipment: string
) {
  return `${getRoomEquipmentHref(facility, room)}/${encodeURIComponent(equipment)}`
}
