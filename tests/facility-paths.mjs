import assert from "node:assert/strict"
import { build } from "esbuild"
import { test } from "node:test"

// Exercise the actual loaders and redirects with a small scoped dataset.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from "./app/(main)/facility/data"
      export * from "./app/(main)/facility/legacy-links"
      export * from "./lib/facility-paths"
    `,
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  plugins: [
    {
      name: "facility-fixtures",
      setup(builder) {
        builder.onResolve(
          {
            filter:
              /^(react|next\/navigation|@\/lib\/(auth\/current-user|supabase\/server))$/,
          },
          (args) => ({ path: args.path, namespace: "fixture" })
        )
        builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          contents: `
        export const cache = fn => fn
        export const getAuthenticatedUser = async () => ({role:"owner", id:"owner"})
        export const createClient = async () => globalThis.facilityFixture
        export const redirect = href => {throw new Error(href)}
        export const notFound = () => {throw new Error("not found")}
      `,
        }))
      },
    },
  ],
})
const paths = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
)
const facilityId = "10000000-0000-4000-8000-000000000001"
const roomId = "20000000-0000-4000-8000-000000000002"
const equipmentId = "30000000-0000-4000-8000-000000000003"
const created_at = "2026-01-01"
const room = {
  id: roomId,
  name: "Phòng Đạp Xe",
  facility_id: facilityId,
  created_at,
}
const machine = {
  id: equipmentId,
  name: "Bike",
  facility_id: facilityId,
  room_id: roomId,
  equipment_code: "BK-01",
  created_at,
}
const records = {
  gym_facilities: [
    {
      id: facilityId,
      name: "Jim Fort Gym",
      owner_id: "owner",
      rooms: [room],
      created_at,
    },
  ],
  gym_equipments: [
    machine,
    { ...machine, id: "other", room_id: "elsewhere", equipment_code: "OTHER" },
  ],
  equipment_issue_reports: [],
}
globalThis.facilityFixture = {
  from(table) {
    let data = records[table]
    return {
      select() {
        return this
      },
      eq(col, value) {
        data = data.filter((row) => row[col] === value)
        return this
      },
      order() {
        return { data, error: null }
      },
    }
  },
}
const base = "/facility/jim-fort-gym/rooms/phong-dap-xe/equipments"
test("links, room inventory and equipment details agree", async () => {
  const links = await paths.getEquipmentLinks([machine])
  assert.equal(links.get(equipmentId), base + "/BK-01")
  const record = await paths.getEquipmentDetailPageData(
    "jim-fort-gym",
    "phong-dap-xe",
    "BK-01"
  )
  assert.equal(record.equipment.id, equipmentId)
  assert.equal(record.room.slug, "phong-dap-xe")
  assert.equal(record.facility.slug, "jim-fort-gym")
  const other = await paths.getEquipmentDetailPageData(
    "jim-fort-gym",
    "phong-dap-xe",
    "OTHER"
  )
  assert.equal(other.equipment, null)
})
test("old URLs redirect to readable paths and preserve quick views", async () => {
  const params = { facilityId, roomId }
  await assert.rejects(
    paths.redirectLegacyLink("equipment", { ...params, equipmentId }, {}),
    { message: base + "/BK-01" }
  )
  await assert.rejects(
    paths.redirectLegacyLink("inventory", params, {
      view: equipmentId,
      page: "2",
    }),
    { message: base + "?view=BK-01&page=2" }
  )
  await assert.rejects(
    paths.redirectLegacyLink("room", { ...params, roomId: "elsewhere" }, {}),
    /not found/
  )
  await assert.rejects(
    paths.redirectLegacyLink("facility", { facilityId: roomId }, {}),
    /not found/
  )
})
test("missing SKUs, reserved names, accents and collisions", () => {
  const rows = paths.withSlugs(
    [
      { ...machine, id: "b", equipment_code: null },
      { ...machine, id: "a", equipment_code: null },
    ],
    "equipment"
  )
  assert.deepEqual(
    rows.map((r) => r.slug),
    ["bike~2", "bike"]
  )
  assert.equal(paths.nameSlug("Create", "room"), "room-create")
  assert.equal(paths.nameSlug("  Đà Nẵng / Gym  ", "facility"), "da-nang-gym")
  assert.equal(paths.nameSlug(facilityId, "facility"), "facility")
})
