import { cn } from "@/lib/utils"

function Bone({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-md bg-muted motion-safe:animate-pulse", className)}
    />
  )
}

/**
 * Skeleton that mirrors the PageShell layout (header, metric row, table card)
 * so route transitions don't jump when the real content streams in.
 */
export function WorkspaceLoadingScreen() {
  return (
    <div
      role="status"
      aria-label="Loading workspace"
      className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6 px-4 py-6 sm:px-6 md:gap-8 md:py-8 xl:px-10"
    >
      <span className="sr-only">Loading workspace</span>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <Bone className="h-3 w-24" />
          <Bone className="h-10 w-64 max-w-full" />
          <Bone className="h-4 w-96 max-w-full" />
        </div>
        <div className="relative h-px w-full bg-border after:absolute after:top-0 after:left-0 after:h-px after:w-16 after:bg-brand" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-4 rounded-xl bg-card p-5 shadow-card ring-1 ring-border"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-2">
                <Bone className="h-4 w-24" />
                <Bone className="h-3 w-32" />
              </div>
              <Bone className="size-10 rounded-lg" />
            </div>
            <Bone className="h-8 w-20" />
          </div>
        ))}
      </div>

      <div className="flex flex-col overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-border">
        <div className="h-10 border-b bg-muted" />
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 border-b px-3 py-3 last:border-0"
          >
            <Bone className="size-8 rounded-full" />
            <Bone className="h-4 flex-1" />
            <Bone className="hidden h-4 w-24 sm:block" />
            <Bone className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
