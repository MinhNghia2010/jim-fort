"use client"

import { Copy } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardTitle } from "@/components/ui/card"

export function CopyPhone({ phone }: { phone: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(phone)
      toast.success("Phone number copied")
    } catch {
      toast.error("Select the phone number in the profile to copy it.")
    }
  }
  return (
    <Button variant="outline" onClick={copy}>
      <Copy />
      Copy phone
    </Button>
  )
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})
const axis = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
})

export function MemberSpend({
  months,
}: {
  months: { label: string; amount: number }[]
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const total = months.reduce((sum, m) => sum + m.amount, 0)
  const max = Math.max(...months.map((m) => m.amount))
  const step = max > 2000 ? 1000 : max > 500 ? 250 : 100
  const scale = Math.max(step, Math.ceil(max / step) * step)
  const current = selected === null ? null : months[selected]
  return (
    <Card className="px-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle>Monthly spend</CardTitle>
        <span className="text-xs text-muted-foreground tabular-nums">
          {current
            ? current.label + " · " + dollars.format(current.amount)
            : dollars.format(total) + " in the last 12 months"}
        </span>
      </div>
      <div className="relative mt-1 mb-6 ml-10 min-h-44 grow text-[11px] text-muted-foreground">
        {[scale, scale / 2, 0].map((value, i) => (
          <div
            aria-hidden
            key={value}
            className="absolute inset-x-0 border-t border-dashed [&:nth-child(3)]:border-solid"
            style={{ top: i * 50 + "%" }}
          >
            <span className="absolute right-full mr-2 -translate-y-1/2">
              {axis.format(value)}
            </span>
          </div>
        ))}
        <div
          className="absolute inset-0 flex"
          onPointerLeave={() => setSelected(null)}
        >
          {months.map(({ label, amount }, i) => (
            <button
              type="button"
              key={label}
              aria-label={label + " " + dollars.format(amount)}
              className="member-month relative flex min-w-0 flex-1 items-end justify-center focus-visible:outline-ring"
              onPointerEnter={() => setSelected(i)}
              onFocus={() => setSelected(i)}
              onClick={() => setSelected(i)}
              onBlur={() => setSelected(null)}
            >
              <span
                className="member-bar"
                style={{
                  height: (amount / scale) * 100 + "%",
                  animationDelay: i * 40 + "ms",
                }}
              />
              <span className="absolute top-full mt-1">
                {label.slice(0, 3)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </Card>
  )
}
