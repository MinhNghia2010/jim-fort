export function WorkspaceLoadingScreen() {
  return (
    <div
      role="status"
      aria-label="Loading workspace"
      className="delayed-reveal flex flex-col gap-5 py-6 md:gap-6 md:py-8"
    >
      <div className="h-11 w-56 animate-pulse rounded-full bg-foreground/[0.06]" />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-card bg-card shadow-card first:bg-primary/90"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-card bg-card shadow-card" />
      <span className="sr-only">Loading workspace</span>
    </div>
  )
}
