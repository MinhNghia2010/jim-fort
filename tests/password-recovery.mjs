// node --test tests/password-recovery.mjs (no network, accounts or SMTP).
import assert from "node:assert/strict"
import { createHash, randomUUID } from "node:crypto"
import { beforeEach, test } from "node:test"
import { build } from "esbuild"

// Exercise the real @supabase/ssr PKCE and cookie flow against a fake transport.
const { outputFiles } = await build({
  entryPoints: ["app/(auth)/auth/reset-password/actions.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
  plugins: [
    {
      name: "reset-fixtures",
      setup(builder) {
        builder.onResolve({ filter: /^(zod|@supabase\/ssr)$/ }, ({ path }) => ({
          path: import.meta.resolve(path),
          external: true,
        }))
        builder.onResolve({ filter: /^next\/headers$/ }, ({ path }) => ({
          path,
          namespace: "reset",
        }))
        builder.onLoad({ filter: /.*/, namespace: "reset" }, () => ({
          contents: `
          export const headers = () => globalThis.recovery.headers
          export const cookies = () => globalThis.recovery.jar
        `,
        }))
      },
    },
  ],
})
const { requestReset, finishReset } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
)
const origin = "https://gym.example.invalid"
const form = (values) => {
  const body = new FormData()
  for (const [key, value] of Object.entries(values)) body.set(key, value)
  return body
}
const request = () =>
  requestReset(null, form({ email: "fixture@example.invalid" }))
const secret = randomUUID()
const finish = (code, confirmPassword = secret) =>
  finishReset(code, null, form({ password: secret, confirmPassword }))
let calls, jar, challenge, recoverStatus
beforeEach((t) => {
  process.env.GYMFORT_SITE_URL = origin
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://api.example.invalid"
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "fixture"
  calls = []
  challenge = null
  recoverStatus = 200
  jar = new Map()
  globalThis.recovery = {
    headers: new Headers({ origin }),
    jar: {
      getAll(name) {
        return jar.has(name) ? [jar.get(name)] : []
      },
      set(name, value, options) {
        if (!options.maxAge) jar.delete(name)
        else jar.set(name, { name, value, options })
      },
    },
  }
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const target = new URL(url)
    const resource = target.pathname.split("/").pop()
    calls.push(resource)
    const body = init.body ? JSON.parse(init.body) : {}
    switch (resource) {
      case "recover":
        assert.equal(
          target.searchParams.get("redirect_to"),
          origin + "/auth/reset-password"
        )
        assert.equal(body.code_challenge_method, "s256")
        challenge = body.code_challenge
        return Response.json({}, { status: recoverStatus })
      case "token":
        assert.equal(
          createHash("sha256").update(body.code_verifier).digest("base64url"),
          challenge
        )
        if (body.auth_code !== "fresh")
          return Response.json({ code: "flow_state_expired" }, { status: 400 })
        return Response.json({
          user: { id: "fixture" },
          access_token: "fixture",
          refresh_token: "fixture",
          expires_in: 3600,
          token_type: "bearer",
        })
      case "user":
        assert.equal(init.method, "PUT")
        assert.equal(body.password, secret)
        return Response.json({ id: "fixture" })
      case "logout":
        assert.equal(target.searchParams.get("scope"), "local")
        return Response.json({})
      default:
        throw new Error("Unexpected request")
    }
  })
})

test("no email request for invalid inputs or unconfigured origins", async () => {
  assert.equal(
    (await requestReset(null, form({ email: "bad" }))).status,
    "error"
  )
  globalThis.recovery.headers.set("origin", "https://preview.example.invalid")
  assert.equal((await request()).status, "error")
  assert.deepEqual(calls, [])
})

test("returns the same notice for existing and unknown accounts", async () => {
  const ok = await request()
  assert.equal(ok.status, "sent")
  recoverStatus = 400
  assert.deepEqual(await request(), ok)
  recoverStatus = 500
  assert.deepEqual(await request(), ok)
  assert.deepEqual(calls, ["recover", "recover", "recover"])
})

test("validates password before spending the one-time code", async () => {
  await request()
  assert.equal(
    (
      await finishReset(
        "fresh",
        null,
        form({ password: "x", confirmPassword: "x" })
      )
    ).status,
    "error"
  )
  assert.equal((await finish("fresh", "different")).status, "error")
  assert.deepEqual(calls, ["recover"])
})

test("expired code or missing verifier does not change a password", async () => {
  assert.equal((await finish("fresh")).status, "restart")
  await request()
  assert.equal((await finish("expired")).status, "restart")
  assert.deepEqual(calls, ["recover", "token"])
})

test("successful reset only persists the verifier and discards the temporary session", async () => {
  await request()
  const { options } = jar.get("gf-recovery-code-verifier")
  assert.equal(options.httpOnly, true)
  assert.equal(options.path, "/auth/reset-password")
  assert.equal((await finish("fresh")).status, "updated")
  assert.equal(jar.size, 0)
  assert.equal((await finish("fresh")).status, "restart")
  assert.deepEqual(calls, ["recover", "token", "user", "logout"])
})
