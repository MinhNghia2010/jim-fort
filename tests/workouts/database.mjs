import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { createRequire } from "node:module"
import { readFileSync, mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
const { default: Postgres } = await import(
  createRequire(
    (process.env.MATCH_PG ?? "/private/tmp/jim-match-pg") + "/package.json"
  ).resolve("embedded-postgres")
)
const pg = new Postgres({
  databaseDir: mkdtempSync(tmpdir() + "/workouts-"),
  user: "postgres",
  password: randomUUID(),
  port: 55486,
  persistent: false,
  autoRehydrateSymlinks: true,
  onLog: () => {},
})
await pg.initialise()
await pg.start()
const c = pg.getPgClient()
try {
  await c.connect()
  const q = (sql) => c.query(sql)
  const a = randomUUID(),
    b = randomUUID()
  await q(`create schema auth;create schema private;create role authenticated;create role anon;
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('app_metadata',jsonb_build_object('app_role',current_setting('test.role')))$$;
create table users(id uuid primary key,account_id uuid,role text);
create table accounts(id uuid primary key,status text);
insert into users values ('${a}','${a}','member'),('${b}','${b}','member');
insert into accounts values ('${a}','active'),('${b}','active');`)
  await q(
    readFileSync(
      "supabase/migrations/20261214133000_member_workouts.sql",
      "utf8"
    )
  )
  await q(`set role authenticated;set test.uid='${a}';set test.role='member'`)
  for (let i = 0; i < 7; i++)
    assert.equal(
      (await q("select claim_workout_generation() ok")).rows[0].ok,
      i < 6
    )
  await q(
    `insert into member_workout_plans(member_id,plan) values ('${a}','{}')`
  )
  await q(
    `insert into member_workout_plans(member_id,plan) values ('${a}','{"saved":true}') on conflict(member_id) do update set plan=excluded.plan`
  )
  assert.equal(
    (await q("select * from member_workout_plans")).rows[0].plan.saved,
    true
  )
  await q(`set test.uid='${b}'`)
  assert.equal((await q("select * from member_workout_plans")).rowCount, 0)
  await assert.rejects(
    q(`insert into member_workout_plans(member_id,plan) values ('${a}','{}')`),
    /row-level security/
  )
  await q(`set test.role='manager'`)
  assert.equal(
    (await q("select claim_workout_generation() ok")).rows[0].ok,
    false
  )
  await assert.rejects(
    q(`insert into member_workout_plans(member_id,plan) values ('${b}','{}')`),
    /row-level security/
  )
  console.log("PASS member isolation, upsert, role checks and quota")
} finally {
  await c.end()
  await pg.stop()
}
