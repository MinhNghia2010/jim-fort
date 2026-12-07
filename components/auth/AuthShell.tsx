import type { ReactNode } from "react"

interface AuthShellProps {
  children: ReactNode
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-6 text-foreground sm:py-10">
      <div className="w-full max-w-md">{children}</div>
    </main>
  )
}
