import type { ReactNode } from "react"

import { AppBrand } from "@/components/brand/AppBrand"

interface AuthShellProps {
  children: ReactNode
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-4 py-8 text-foreground sm:py-12">
      <AppBrand subtitle="Gym management workspace" className="animate-rise" />
      <div className="w-full max-w-[26rem] animate-rise [animation-delay:80ms]">
        {children}
      </div>
    </main>
  )
}
