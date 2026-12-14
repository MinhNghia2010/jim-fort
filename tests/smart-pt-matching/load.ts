import { createServer } from "node:http"
import { once } from "node:events"
import { rank } from "../../lib/features/smart-pt-matching/engine"
import { cases } from "./fixtures"
for (const first of [true, false]) {
  const winners = cases
    .map(({ s, p, i }) =>
      first
        ? s.trainers.flatMap(
            (t) => rank({ ...s, trainers: [t] }, p, i).candidates
          )[0]
        : rank(s, p, i).candidates[0]
    )
    .filter(Boolean)
  console.log(
    first ? "first feasible" : "ranked",
    winners.map((w) => w.id),
    winners.length + "/" + cases.length,
    winners.reduce((n, w) => n + w.score, 0) / winners.length
  )
}
let index = 0
const server = createServer((_, res) => {
  const { s, p, i } = cases[index++ % cases.length]
  res.end(JSON.stringify(rank(s, p, i)))
}).listen(0, "127.0.0.1")
await once(server, "listening")
const address = server.address()
if (!address || typeof address === "string") throw Error()
try {
  for (const concurrency of [1, 8, 32]) {
    const times: number[] = []
    let errors = 0
    const begin = performance.now()
    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        for (let j = 0; j < 960 / concurrency; j++) {
          const start = performance.now()
          try {
            const res = await fetch("http://127.0.0.1:" + address.port)
            if (!res.ok || !(await res.json()).candidates) errors++
          } catch {
            errors++
          }
          times.push(performance.now() - start)
        }
      })
    )
    times.sort((a, b) => a - b)
    console.log({
      concurrency,
      rps: Math.round((times.length * 1000) / (performance.now() - begin)),
      p50: times[479],
      p95: times[911],
      errorRate: errors / 960,
    })
  }
} finally {
  server.close()
}
