"use client"

// Keep dashboard HTML server-rendered, but send metric values rather than
// every digit, tooltip and chart element in the React Server Component payload.
// The shared module still exports shareOf for use in server components.
export { Bars, Metric, Ring, SummaryGrid, Trend } from "./OverviewSummary"
