import type { ReactNode } from "react"

interface AuthShellProps {
  children: ReactNode
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-4 text-foreground sm:py-8 [@media(max-height:600px)]:py-2">
      <div className="workspace-mesh" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="w-full max-w-[28rem] animate-rise">
        {children}
      </div>
    </main>
  )
}
