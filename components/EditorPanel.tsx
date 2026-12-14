"use client"

import {
  Suspense,
  createContext,
  useContext,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { Dialog } from "radix-ui"
import { Pencil, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { PageShell } from "@/components/PageShell"
import { Button } from "@/components/ui/button"
import { EditorPanel, type PanelProps } from "@/components/ui/editor-panel"

const EditorContext = createContext<{
  close: () => void
} | null>(null)
export const useEditor = () => useContext(EditorContext)

// Routed forms keep their full-page layout when opened via a direct URL.
export function EditorPage(props: ComponentProps<typeof PageShell>) {
  return useEditor() ? (
    <div className="editor-page">{props.children}</div>
  ) : (
    <PageShell {...props} />
  )
}
export function EditorCancel({ children }: { children?: ReactNode }) {
  return useEditor() ? (
    <Dialog.Close asChild>
      <Button type="button" variant="outline">
        Cancel
      </Button>
    </Dialog.Close>
  ) : (
    children
  )
}

export function FormPanel({
  mode,
  title,
  children,
  trigger,
}: PanelProps & { trigger?: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(!trigger)
  const Icon = mode === "add" ? Plus : Pencil
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      {trigger && (
        <Dialog.Trigger asChild>
          <Button type="button" size="sm">
            <Icon />
            {trigger}
          </Button>
        </Dialog.Trigger>
      )}
      <EditorPanel
        mode={mode}
        title={title}
        onCloseAutoFocus={
          trigger
            ? undefined
            : (event) => {
                event.preventDefault()
                if (!open) router.back()
              }
        }
      >
        <EditorContext.Provider value={{ close: () => setOpen(false) }}>
          <div className="editor-body min-h-0 flex-auto overflow-y-auto overscroll-contain px-5">
            <Suspense
              fallback={
                <p
                  role="status"
                  className="py-8 text-center text-muted-foreground"
                >
                  Loading…
                </p>
              }
            >
              {children}
            </Suspense>
          </div>
        </EditorContext.Provider>
      </EditorPanel>
    </Dialog.Root>
  )
}
