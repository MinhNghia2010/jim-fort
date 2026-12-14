// Run with MATCH_PG pointing at a temporary npm prefix containing embedded-postgres.
import { createRequire } from "node:module"
import { readFileSync, mkdtempSync } from "node:fs"
import { randomUUID } from "node:crypto"
import { tmpdir } from "node:os"
import assert from "node:assert/strict"
const { default: Postgres } = await import(
  createRequire(
    (process.env.MATCH_PG ?? "/private/tmp/jim-match-pg") + "/package.json"
  ).resolve("embedded-postgres")
)
const pg = new Postgres({
  databaseDir: mkdtempSync(tmpdir() + "/matching-"),
  port: 55483,
  user: "postgres",
  password: randomUUID(),
  persistent: false,
  autoRehydrateSymlinks: true,
  onLog: () => {},
})
await pg.initialise()
await pg.start()
const clients = []
async function connect() {
  const c = pg.getPgClient()
  await c.connect()
  clients.push(c)
  return c
}
try {
  const c = await connect()
  const q = (sql) => c.query(sql)
  await q(`create schema private; create schema extensions; create schema auth;
create role authenticated; create role anon; create role service_role;
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select '{"app_metadata":{"app_role":"manager"}}'::jsonb$$;
create function extensions.gen_random_uuid() returns uuid language sql as $$select gen_random_uuid()$$;`)
  const schema = readFileSync("supabase-backup/schema.sql", "utf8")
  await q(
    schema
      .match(/CREATE TABLE IF NOT EXISTS "public"\."[\s\S]*?\n\);/g)
      .join("\n")
  )
  await q("alter table facility_pts add primary key(facility_id,pt_id)")
  for (const name of [
    "is_current_user_facility_manager",
    "ensure_membership_pt_assignment_integrity",
    "apply_membership_pt_assignment_status",
    "generate_membership_pt_sessions",
    "ensure_membership_pt_session_integrity",
  ]) {
    const start = schema.indexOf(
      'CREATE OR REPLACE FUNCTION "private"."' + name + '"'
    )
    await q(schema.slice(start, schema.indexOf("ALTER FUNCTION", start)))
    for (const trigger of schema
      .split("\n")
      .filter(
        (l) =>
          l.startsWith("CREATE OR REPLACE TRIGGER") &&
          l.includes('"' + name + '"')
      ))
      await q(trigger)
  }
  await q(
    readFileSync(
      "supabase/migrations/20261214120000_smart_pt_matching.sql",
      "utf8"
    )
  )
  const [m, n, pt, a, b, f, r, s] = Array.from({ length: 8 }, () =>
    randomUUID()
  )
  for (const [id, role] of [
    [m, "manager"],
    [n, "manager"],
    [pt, "pt"],
    [a, "member"],
    [b, "member"],
  ]) {
    await q(
      `insert into accounts(id,email,password_hash) values ('${id}','${id}@example.org','-');insert into users(id,account_id,full_name,role) values ('${id}','${id}','Example','${role}')`
    )
  }
  await q(`insert into facility_managers(facility_id,manager_id) values ('${f}','${m}'),('${f}','${n}');
insert into facility_pts(facility_id,pt_id) values ('${f}','${pt}');`)
  for (const [id, user] of [
    [r, a],
    [s, b],
  ])
    await q(`insert into membership_subscriptions(id,facility_id,member_id,package_id,status,has_pt_snapshot,session_count_snapshot) values ('${id}','${f}','${user}',gen_random_uuid(),'pending_pt_setup',true,4);
insert into membership_pt_preferences(id,subscription_id,sessions_per_week) values ('${id}','${id}',1);
insert into membership_pt_preference_time_slots(pt_preference_id,day_of_week,start_time,end_time) values ('${id}',1,'09:00','11:00')`)
  await assert.rejects(
    q(`select pt_match_snapshot('${a}','${r}',gen_random_uuid())`),
    /unavailable/
  )
  const lease = randomUUID()
  const snapshot = await q(
    `select pt_match_snapshot('${m}','${r}','${lease}') as data`
  )
  assert.equal(snapshot.rows[0].data.trainers[0].id, pt)
  assert.deepEqual(snapshot.rows[0].data.trainers[0].hours, [])
  await assert.rejects(
    q(`select pt_match_snapshot('${m}','${r}',gen_random_uuid())`),
    /limit/
  )
  await q(`select pt_release('${m}','${lease}')`)
  const send = (id, time = "09:00") =>
    `select propose_pt('${id}','${pt}',current_date+2,'[{"day_of_week":1,"start_time":"${time}","end_time":"10:00"}]',null)`
  const d = await connect()
  await q(`set test.uid='${m}';set role authenticated`)
  await d.query(`set test.uid='${n}';set role authenticated`)
  await assert.rejects(
    q(`select pt_match_snapshot('${m}','${r}',gen_random_uuid())`),
    /permission/
  )
  await assert.rejects(
    q("insert into membership_pt_assignments default values"),
    /permission/
  )
  await q(
    `insert into pt_matching_profiles(facility_id,pt_id,hours,capacity) values ('${f}','${pt}','[{"day":1,"start_time":"09:00","end_time":"11:00"}]',3)`
  )
  await q(`set test.uid='${a}'`)
  assert.equal((await q("select * from pt_matching_profiles")).rowCount, 0)
  await assert.rejects(q(send(r)), /unavailable/)
  await q(`set test.uid='${m}'`)
  await assert.rejects(q(send(r, "08:00")), /availability/)
  const results = await Promise.allSettled([q(send(r)), d.query(send(s))])
  for (const x of results)
    if (x.status === "rejected" && !/conflict/.test(x.reason.message))
      throw x.reason
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1)
  await q("reset role")
  assert.equal((await q("select * from membership_pt_assignments")).rowCount, 1)
  await q(
    "update membership_pt_assignments set status='accepted';update membership_subscriptions set status='active' where status='pending_payment'"
  )
  assert.equal((await q("select * from membership_pt_sessions")).rowCount, 4)
  await assert.rejects(
    q(
      "update membership_pt_sessions set starts_at=starts_at+interval '7 days',ends_at=ends_at+interval '7 days' where session_number=1"
    ),
    /booked/
  )
  await q(
    "update membership_pt_sessions set status='cancelled' where session_number=2"
  )
  const busy = await q(
    `select * from private.pt_busy(array['${pt}'::uuid],'${a}')`
  )
  assert.equal(busy.rowCount, 3)
  await q(
    "update membership_pt_sessions set starts_at=starts_at+interval '7 days',ends_at=ends_at+interval '7 days',status='rescheduled' where session_number=1"
  )
  assert.equal(
    (await q(`select * from private.pt_busy(array['${pt}'::uuid],'${a}')`))
      .rowCount,
    3
  )
  console.log(
    "PASS authorization, quota, manual validation, concurrent proposals, acceptance, activation and reschedule conflict"
  )
} finally {
  await Promise.all(clients.map((c) => c.end()))
  await pg.stop()
}
