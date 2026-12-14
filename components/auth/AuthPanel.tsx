import type { ReactNode } from "react"

import { AppBrand } from "@/components/brand/AppBrand"

interface AuthPanelProps {
  children: ReactNode
  title: string
}

export function AuthPanel({ children, title }: AuthPanelProps) {
  return (
    <section className="flex flex-col gap-4 px-5 py-4 sm:gap-6 sm:p-8">
      <AppBrand showSubtitle={false} />
      <h1 className="font-heading text-[1.9rem] leading-tight font-semibold tracking-[-0.025em]">
        {title}
      </h1>
      {children}
    </section>
  )
}
