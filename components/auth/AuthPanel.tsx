import type { ReactNode } from "react"

interface AuthPanelProps {
  children: ReactNode
  title: string
}

export function AuthPanel({ children, title }: AuthPanelProps) {
  return (
    <section className="flex flex-col gap-6 p-5 sm:p-8">
      <h1 className="text-center text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
        {title}
      </h1>
      {children}
    </section>
  )
}
