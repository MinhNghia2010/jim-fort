"use client"
import type { ReactNode, ComponentProps } from "react"
import { Dialog } from "radix-ui"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
export type PanelProps = {
  title: string
  mode: "add" | "edit"
  children: ReactNode
}
export function EditorPanel({
  title,
  mode,
  children,
  onCloseAutoFocus,
}: PanelProps &
  Pick<ComponentProps<typeof Dialog.Content>, "onCloseAutoFocus">) {
  const adding = mode === "add"
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[7px] duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
      <Dialog.Content
        aria-describedby={undefined}
        onCloseAutoFocus={onCloseAutoFocus}
        className={`fixed z-50 flex flex-col overflow-hidden rounded-[26px] border bg-popover text-sm text-popover-foreground shadow-pop duration-300 ease-out outline-none data-open:animate-in data-closed:animate-out data-closed:duration-200 ${
          adding
            ? "top-1/2 left-1/2 max-h-[calc(100dvh-24px)] w-[min(520px,calc(100%-24px))] -translate-x-1/2 -translate-y-1/2 data-open:fade-in-0 data-open:zoom-in-95 data-closed:fade-out-0 data-closed:zoom-out-95"
            : "inset-y-3 right-3 w-[min(460px,calc(100%-24px))] data-open:slide-in-from-right-full data-closed:slide-out-to-right-full"
        }`}
      >
        <header
          className={`flex shrink-0 items-center justify-between gap-3 px-5 py-4 ${adding ? "" : "border-b"}`}
        >
          <Dialog.Title className="truncate text-xl font-bold tracking-tight">
            {title}
          </Dialog.Title>
          <Dialog.Close asChild>
            <Button size="icon" variant="ghost" aria-label="Close">
              <X />
            </Button>
          </Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  )
}
