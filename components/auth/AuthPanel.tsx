import type { ReactNode } from "react"

interface AuthPanelProps {
  children: ReactNode
  title: string
  description?: string
}

export function AuthPanel({ children, title, description }: AuthPanelProps) {
  return (
    <section className="flex flex-col gap-6 p-6 sm:p-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-4xl leading-none font-bold tracking-tight">
          {title}
        </h1>
        {description ? (
          <p className="text-base text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}
