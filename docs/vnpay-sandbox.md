# VNPay sandbox for GymFort

**Test only, disabled by default.** This is a separate option on a member's
pending subscription. It activates a *local test membership* on a successful
signed IPN. It does not change the existing Card or Bank transfer demo.
Do not enter real card details or use real accounts.

## Local prerequisites

Use a disposable local Supabase instance with the GymFort schema and test data.
The Supabase URL and browser return origin must both be loopback addresses.
Keep the existing service-role key on the server for the payment status update.
Never point a local proxy or port forward at a production database.

Set these server-side variables in your untracked local environment and restart
the app. Supply your own **sandbox** terminal and signing secret privately;
do not commit them or expose them through NEXT_PUBLIC variables.

| Variable | Test setting |
| --- | --- |
| VNPAY_SANDBOX_ENABLED | true |
| VNPAY_SANDBOX_TMN_CODE | Your eight-character test terminal |
| VNPAY_SANDBOX_HASH_SECRET | Your sandbox signing secret |
| VNPAY_SANDBOX_RETURN_ORIGIN | http://localhost:3000 (match the app's actual origin) |
| VNPAY_SANDBOX_VND_PER_USD | 25000 (example synthetic rate, **not** a currency quote) |

Sign in as a test member with no active plan at that gym. Pick a new plan,
complete PT setup if needed and apply any voucher first. In **Subscriptions →
pending plan → VNPay sandbox**, review the test total before opening VNPay.
Example: 10.95 USD at a test rate of 25,000 becomes 273,750 VND. The app
rounds to whole VND and sends 27,375,000 in VNPay's hundredths-of-VND units.
The database retains the original USD amount. Do not change the test rate
or secret while an attempt is pending.

## What confirms a test payment

- The authenticated action rechecks the member, pending subscription and final
  price, writes one new pending e-wallet attempt and signs a 15-minute URL
  for the [VNPay 2.1.0 sandbox](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html).
- The browser return at `/auth/vnpay/return` is informational. It redirects
  to the member's receipt and never changes payment state.
- A provider round trip requires an approved, reachable HTTPS IPN endpoint
  registered with the sandbox merchant. Only **GET /auth/vnpay/ipn** needs
  to reach that local test application's IPN handler. Do not expose the dev
  server or database. No endpoint is published or registered by this code.
  Without IPN delivery the attempt stays pending.
- The handler verifies the signature, terminal, order binding, amount and
  both result codes. Only a matching pending row can transition. Existing
  database constraints and triggers enforce one paid payment per subscription
  and activate the membership. A retry cannot apply the transition twice.
- Renewals/replacements are intentionally excluded. If the quote or plan
  changes, do not assume payment succeeded; inspect the local test record.
  The sandbox is not a production reconciliation or refund system.

## Offline regression checks

Run `node --test tests/payments/vnpay.mjs` with the project's installed
dev dependencies. This bundles the real checkout action and both callback
handlers against in-memory fixtures. No network calls, real credentials,
or database are used. Passing these checks does not establish delivery by VNPay.
