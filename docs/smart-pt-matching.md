# AI Smart PT Matching

Managers used to compare free-text goals, trainer profiles and recurring bookings manually. Two separate writes could leave a proposal without slots. This feature shortlists up to three trainers, shows the evidence and leaves the final draft and member decision in human hands.

## Install and release

1. Use the JimFort baseline database with Supabase Auth and the earlier notifications, messages and make-up migrations. A fresh empty database is insufficient. Use disposable staging accounts. Keep the existing environment settings and add the server variables from [the example](../.env.example) to .env.local. Only the URL and publishable Supabase key use NEXT_PUBLIC_. The snapshot needs SUPABASE_SERVICE_ROLE_KEY.
2. Review [the migration](../supabase/migrations/20261214120000_smart_pt_matching.sql). Test on a local baseline using `supabase migration up --local` or run the reviewed SQL once in staging. It adds profiles, private quotas, functions and a session guard. It revokes direct proposal writes and preserves the member's status and note updates. Coordinate deployment with the new app version because old clients that insert assignments directly will fail. Back up permissions first. Roll back code and grants together if necessary.
3. Set PT_AI_KEY in the server environment. PT_AI_URL defaults to the OpenAI Chat Completions endpoint and PT_AI_MODEL to gpt-4.1-mini. Other providers must accept the same [structured output contract](https://developers.openai.com/api/docs/guides/structured-outputs), store flag and token parameter. Only use trusted endpoints. With no key the deterministic path remains available. No SDK install required.
4. Run `npm ci` on a clean checkout, then `npm run dev:app`. In Staffs, open a PT login account as a manager, enter specialties, levels and working hours for that facility, then save. Repeat for each trainer. See [demo instructions](smart-pt-matching-demo.md).
5. Use the same environment settings on Vercel, with the correct Supabase project for each environment. Allow more than 13 seconds plus database overhead for the action. Run the staging checks below before promoting the migration and build together. The linked project now has both the matching migration and the [member workout](member-workouts.md) migration applied.

## Architecture

```mermaid
flowchart LR
  M[Manager response form] --> A[Next.js server actions]
  A --> R[Supabase Auth and RLS preferences]
  A --> S[Facility snapshot and quota]
  S --> DB[(PostgreSQL)]
  A --> P[Filtered goal and notes]
  P --> L[Structured model adapter]
  L --> Z[Zod validation]
  Z --> E[Constraint search and scoring]
  S --> E
  E --> F[Verified facts]
  F --> L
  F --> M
  M --> W[Atomic proposal RPC]
  W --> DB
  DB --> D[Member decision and payment]
```

```mermaid
sequenceDiagram
  participant M as Manager
  participant A as Server action
  participant D as Supabase
  participant L as LLM
  M->>A: Generate for request ID
  A->>D: Verify user and claim facility-scoped lease
  D-->>A: Eligible PTs and calendar intervals
  A->>D: Read preferences with member data policies
  A->>L: Filtered phrases only
  L-->>A: Goal tags or fallback
  A->>A: Expand courses, filter, score, sort
  A->>L: Anonymous lists of true statements
  L-->>A: Selected sentences or fallback
  A->>D: Release matching lease
  A-->>M: Shortlist and exclusions
  M->>M: Apply and edit locally
  M->>D: Send via server action and propose_pt
  D->>D: Lock, recheck, write assignment and slots
  D-->>M: Pending member decision or conflict
```

## Scheduling and scoring

The existing member action records one interval per selected weekday and sets frequency to the number of days. PT subscriptions have a session count and no duration in days or session minutes. Preserve each requested interval in full. The manager may edit within that window. Asia/Ho_Chi_Minh uses Sunday index 0 and Monday-based workload weeks. A course starts on an eligible day in the seven days beginning tomorrow. Enumerate distinct weekday subsets of size min(frequency, session count), try each first weekday, and expand chronologically until all sessions are placed. Choose the earliest feasible plan. An adjacent appointment is allowed. The schedule uses the same weekday ordering as the activation trigger. Only full plans are actionable. If none fit, search lower frequencies for one discussion-only alternative.

Hard filters include an active PT account in this facility, pending setup with PT entitlement, known hours, member availability, required specialty tags when recognized, trainer and member occupancy, and configured weekly capacity. Pending proposals and accepted courses awaiting payment reserve projected dates. Active courses use actual dated rows including reschedules. Cancelled rows free time. Feedback contains no verified specialty or hour data and does not enter scoring. Late payment can move dates. The session trigger checks real bookings again and may block activation if circumstances have changed.

Base score = 100 × (0.35 G + 0.35 T + 0.15 P + 0.15 L). Omit unavailable criteria and divide by remaining weight. Round to an integer. Weights in engine.ts are design choices. They have no statistical calibration.

- G counts matched specialty tags with primary goals weighted twice as much as secondary goals.
- T multiplies frequency coverage by 0.8 plus 0.2 times the share of feasible starting options among working-hour-compatible plans.
- P averages known preferred PT, gender, level and coaching matches. Structured fields take precedence. Flexibility in notes never broadens availability.
- L uses the peak existing sessions in a proposed week. With a cap it is the fraction remaining before assignment. Without one it is 1 / (1 + peak). The hard check includes all proposed sessions.
- Ties favor earlier starts, then lighter peak loads, then stable trainer IDs. Unknown specialties and missing limits are shown. Missing hours permit manual review only.

For N trainers and B input intervals, grouping costs O(B). Per trainer with b relevant bookings, sorting and indexing costs O(b log b). A prefix maximum of end times supports O(log(b+2)) interval checks. For k ≤ 7 slots, frequency f, C course sessions and H = binomial(k,f), the full search costs O(7H f log(f+1) + H f C log(b+2)) per trainer. A failed full search may repeat for each lower frequency. Sorting costs O(N log N). The recommendation action caps courses at 1,000 sessions. The database expands pending reservations in a batch. Monitor large rosters and long courses before increasing limits.

## Trust and operations

- The action accepts a UUID only. Supabase verifies the session and manager claim. The service-only snapshot verifies the active account, role, facility and request again. It returns busy intervals for applicable trainers and the member without other members' identities. No raw calendar leaves the server. Profile writes use the session and facility RLS.
- The provider receives filtered English or Vietnamese training words from at most 1,500 characters and 100 retained words per field. Filtering may discard context or negation. Managers must check the original text, especially mandatory or unusual requirements. The model never receives database credentials, trainer names, contact fields, payment data or raw notes. The explanation step uses extractive summarization. Each sentence must exactly match a fact for that candidate. Invalid responses fall back to verified facts. Free-text requirements are advisory during manual review. SQL enforces structured scheduling constraints independently.
- Matching leases allow one in-flight request per manager for up to 30 seconds and six attempts per minute across replicas. Each worker permits four distinct concurrent model calls, coalesces duplicates, and caches validated results by model, endpoint, task and filtered content for five minutes, up to 128 entries. Every generation reloads schedules and preferences. Only identical provider inputs are reused. Two sequential calls maximum, 450 output tokens and 6.5 seconds each for hosted calls or 20 seconds each locally, no automatic retry. Retry is user-initiated. A global provider quota would need additional coordination.
- The authenticated proposal function locks the subscription, takes trainer and member transaction locks, rereads eligibility and occupancy and inserts both records atomically. Scores are never submitted. Direct client slot writes are disabled. New or moved sessions share the locks. The existing member decision and paid activation flows remain in place. Limits are configured per facility profile and count the trainer's work across facilities.
- Rehearse on staging with a real manager, a manager from another facility, a member and an active PT. Verify profile save, refusal across facilities, generation, editing, rejection, re-proposal, acceptance and payment. Repeat with a disabled PT and simultaneous sends. Verify each enabled theme. These hosted checks and live model token/latency measurements remain unexecuted.

## Reproduction and measurements

From repository root, using Node 26, Chrome and a built app, run the following. PostgreSQL tests use an isolated temporary cluster on port 55483. No seed touches the configured project.

```sh
npm run typecheck
npm run lint
npm run build
node --import tsx --test tests/smart-pt-matching/matching.test.ts
npx tsx tests/smart-pt-matching/load.ts
deps=$(mktemp -d)
npm install --prefix "$deps" embedded-postgres@19.0.0-beta.20 pg playwright
MATCH_PG="$deps" node tests/smart-pt-matching/database.mjs
PLAYWRIGHT_PATH="$deps/node_modules/playwright" node tests/smart-pt-matching/ui.mjs
# Optional live smoke test, makes paid requests when a key is configured
node --env-file=.env.local --import tsx --test tests/smart-pt-matching/matching.test.ts
```

Local results on 14 December 2026

- Eight deterministic and mocked tests passed. The live test subsequently passed with the local Qwen provider. Embedded PostgreSQL passed with selected baseline tables and triggers and stubbed auth. Two concurrent managers yielded one committed proposal. Tests covered authorization, profile isolation, quota, manual validation, acceptance, session generation, cancellation and rescheduling. This harness omits full hosted Supabase policies and payment processing.
- Chrome component harness with built CSS and a fixture action passed at 320, 768 and 1440 px. Applying populated trainer, date and times, cleared unused days, allowed editing and did not submit. Build and typecheck passed. Lint reported two existing unused imports. Vendored agent skill scripts are excluded.
- Four fictional requests from fixtures.ts use four trainers. Both first-feasible and ranked methods accommodated 3/4. Mean score among those three was 66.7 versus 93.7. First-feasible selected A three times. Ranking selected B, A, C. Both use the same feasibility logic. This tiny sample evaluates the specified objective only. No independent violation-rate estimate or real member outcomes were measured.

The local HTTP benchmark sends 960 requests per level through a loopback server calling the ranking engine with fixed structured inputs. No Supabase, authentication, Vercel, external load balancer or model call participates. Zero AI tokens consumed. These numbers cannot establish deployed capacity.

| Concurrent | Requests/s | p50 ms | p95 ms | Errors |
|---:|---:|---:|---:|---:|
| 1 | 6,362 | 0.123 | 0.290 | 0% |
| 8 | 8,695 | 0.799 | 1.685 | 0% |
| 32 | 9,934 | 2.756 | 4.500 | 0% |
