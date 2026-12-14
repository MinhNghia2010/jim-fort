// Offline test. Bundle the real server action, IPN handler and browser return
// with isolated Next/Supabase substitutes. No credentials or network required.
import { strict as assert } from "node:assert"
import { createHmac } from "node:crypto"
import test from "node:test"
import { build } from "esbuild"

const env = {
  VNPAY_SANDBOX_ENABLED: "true",
  VNPAY_SANDBOX_RETURN_ORIGIN: "http://localhost:3000",
  VNPAY_SANDBOX_TMN_CODE: "MOCK0001",
  VNPAY_SANDBOX_HASH_SECRET: "offline fixture only",
  VNPAY_SANDBOX_VND_PER_USD: "25000",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "fixture",
}

const built = await build({
  stdin: {
    contents: `
    export { startSandboxCheckout } from "./app/auth/vnpay/checkout"
    export { GET as ipn } from "./app/auth/vnpay/ipn/route"
    export { GET as browserReturn } from "./app/auth/vnpay/return/route"
    export { sandboxConfig, sandboxQuote } from "./lib/features/payments/vnpay-sandbox"
    export { rows, user, config } from "offline"
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  banner: { js: "const process={env:" + JSON.stringify(env) + "}" },
  plugins: [
    {
      name: "local-only",
      setup(builder) {
        builder.onResolve(
          {
            filter:
              /^(offline|server-only|next\/(headers|navigation)|@\/lib\/supabase\/(admin|server))$/,
          },
          () => ({ path: "offline", namespace: "mock" })
        )
        builder.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
          contents: `
      export const config=process.env
      export const user={id:"member",app_metadata:{app_role:"member"}}
      export const rows={membership_subscriptions:[],membership_payments:[]}
      export const headers=()=>new Headers()
      export function redirect(url){ throw new URL(url) }
      export const createAdminClient=createClient
      export function createClient() {
        return {
          auth:{getUser:()=>({data:{user}})},
          from(table) {
            let filtered=rows[table], changes
            return {
              select(){return this},
              eq(k,v){filtered=filtered.filter(row=>row[k]===v);return this},
              limit(n){return {data:filtered.slice(0,n)}},
              insert(row){rows[table].push(row);return {}},
              update(patch){changes=patch;return this},
              maybeSingle(){
                const row=filtered[0]
                if(row && changes) Object.assign(row,changes)
                return {data:row}
              }
            }
          }
        }
      }
    `,
        }))
      },
    },
  ],
})
const api = await import(
  "data:text/javascript;base64," +
    Buffer.from(built.outputFiles[0].contents).toString("base64")
)
const { config, rows } = api
const plan = {
  id: "plan",
  facility_id: "gym",
  member_id: "member",
  final_price: "10.95",
  status: "pending_payment",
}
const form = new FormData()
form.set("subscriptionId", "plan")
form.set("displayedVnd", "273750")

function sign(params) {
  params.sort()
  return createHmac("sha512", env.VNPAY_SANDBOX_HASH_SECRET)
    .update(params.toString())
    .digest("hex")
}
function notification(url, fields = {}) {
  const query = new URLSearchParams({
    vnp_TmnCode: env.VNPAY_SANDBOX_TMN_CODE,
    vnp_Amount: url.searchParams.get("vnp_Amount"),
    vnp_TxnRef: url.searchParams.get("vnp_TxnRef"),
    vnp_ResponseCode: "00",
    vnp_TransactionStatus: "00",
    vnp_TransactionNo: "123456",
    vnp_BankCode: "NCB",
    vnp_OrderInfo: "GymFort sandbox membership",
    ...fields,
  })
  query.set("vnp_SecureHash", sign(query))
  return new Request("http://localhost:3000/auth/vnpay/ipn?" + query)
}
async function start() {
  rows.membership_subscriptions = [{ ...plan }]
  rows.membership_payments = []
  try {
    await api.startSandboxCheckout({}, form)
  } catch (url) {
    if (url instanceof URL) return url
    throw url
  }
  assert.fail("Expected a VNPay sandbox redirect")
}
async function code(request) {
  return (await (await api.ipn(request)).json()).RspCode
}

test("disabled by default; rejects hosted data and non-local returns", async () => {
  for (const [key, value] of Object.entries({
    VNPAY_SANDBOX_ENABLED: "false",
    VNPAY_SANDBOX_HASH_SECRET: "",
    NEXT_PUBLIC_SUPABASE_URL: "https://fixture.invalid",
    VNPAY_SANDBOX_RETURN_ORIGIN: "https://fixture.invalid",
  })) {
    config[key] = value
    assert.equal(api.sandboxConfig(), null)
    assert.equal((await api.ipn(new Request("http://localhost/"))).status, 404)
    config[key] = env[key]
  }
  for (const amount of ["0", "-1", "1.001", "9999999999999"])
    assert.equal(api.sandboxQuote(amount, 25000), null)
})
test("member action verifies owner, current price and no active plan", async () => {
  for (const listing of [
    [{ ...plan, member_id: "another" }],
    [{ ...plan, final_price: "11.95" }],
    [plan, { ...plan, id: "previous", status: "active" }],
  ]) {
    rows.membership_subscriptions = listing
    assert.ok((await api.startSandboxCheckout({}, form)).error)
  }
  assert.equal(rows.membership_payments.length, 0)
})
test("pending order, signed URL, read-only return, IPN and idempotent retry", async () => {
  const url = await start()
  assert.equal(
    url.origin + url.pathname,
    "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"
  )
  assert.equal(url.searchParams.get("vnp_Amount"), "27375000")
  const signature = url.searchParams.get("vnp_SecureHash")
  url.searchParams.delete("vnp_SecureHash")
  assert.equal(sign(url.searchParams), signature)
  const order = rows.membership_payments[0]
  assert.equal(order.status, "pending")
  const event = notification(url)
  const result = await api.browserReturn(event)
  assert.equal(result.status, 303)
  assert.equal(
    new URL(result.headers.get("location")).pathname,
    "/payments/" + order.id
  )
  assert.equal(order.status, "pending")
  assert.equal(await code(event), "00")
  assert.equal(order.status, "paid")
  assert.equal(await code(event), "02")
  assert.equal(rows.membership_payments.length, 1)
})
test("no settlement on unverified notification, wrong merchant or amount", async () => {
  const url = await start()
  assert.equal(await code(new Request("http://localhost/")), "97")
  assert.equal(await code(notification(url, { vnp_TmnCode: "MOCK0002" })), "97")
  assert.equal(await code(notification(url, { vnp_Amount: "100" })), "04")
  assert.equal(rows.membership_payments[0].status, "pending")
})
test("failure or mismatched status never yields a paid row", async () => {
  for (const fields of [
    { vnp_ResponseCode: "24" },
    { vnp_TransactionStatus: "02" },
  ]) {
    const url = await start()
    assert.equal(await code(notification(url, fields)), "00")
    assert.equal(rows.membership_payments[0].status, "failed")
  }
})
