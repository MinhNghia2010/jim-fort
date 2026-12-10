import type { ReactNode } from "react"

interface AuthPanelProps {
  children: ReactNode
  title: string
}

export function AuthPanel({ children, title }: AuthPanelProps) {
  return (
    <section className="flex flex-col gap-6 p-6 sm:p-8">
      <h1 className="font-heading text-[1.9rem] leading-tight font-semibold tracking-[-0.025em]">
        {title}
      </h1>
      {children}
    </section>
  )
}
