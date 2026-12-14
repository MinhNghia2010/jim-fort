"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useRef, useState, type MouseEvent, type ReactNode } from "react"
import { ArrowUpRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

const VIEW_PARAM = "view"

function replaceViewParam(id: string | null) {
  const url = new URL(window.location.href)

  if (id) {
    url.searchParams.set(VIEW_PARAM, id)
  } else {
    url.searchParams.delete(VIEW_PARAM)
  }

  window.history.replaceState(null, "", url)
}

/**
 * Which row is open in the quick view. The id is mirrored to `?view=` so the
 * open panel survives a reload and can be shared as a link.
 *
 * `selected` stays set after `close()` so the panel keeps its content while
 * it slides out; use `isOpen` for whether it is showing.
 */
export function useQuickView<TRow>(
  rows: readonly TRow[],
  getId: (row: TRow) => string
) {
  const searchParams = useSearchParams()
  const [state, setState] = useState(() => {
    const id = searchParams.get(VIEW_PARAM)
    return { id, open: Boolean(id) }
  })
  const selected = state.id
    ? (rows.find((row) => getId(row) === state.id) ?? null)
    : null
  const isOpen = state.open && selected !== null

  function open(id: string) {
    setState({ id, open: true })
    replaceViewParam(id)
  }

  function close() {
    setState((current) => ({ ...current, open: false }))
    replaceViewParam(null)
  }

  return { selected, isOpen, open, close }
}

const interactiveSelector =
  "a,button,input,select,textarea,label,[role=button],[role=menuitem],[role=checkbox],[data-slot=dropdown-menu-content]"

/**
 * Row click handler that ignores clicks on the row's own controls and clicks
 * that end a text selection.
 */
export function rowClickHandler(onOpen: () => void) {
  return (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement

    if (target.closest(interactiveSelector)) return
    if (window.getSelection()?.toString()) return

    onOpen()
  }
}

export interface QuickViewField {
  label: string
  value: ReactNode
}

interface RowQuickViewProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  media?: ReactNode
  badge?: ReactNode
  fields: readonly QuickViewField[]
  children?: ReactNode
  primaryAction?: { label: string; href: string }
  secondaryAction?: { label: string; href: string }
}

/** A side panel that shows a table row's details without leaving the table. */
export function RowQuickView({
  open,
  onClose,
  title,
  description,
  media,
  badge,
  fields,
  children,
  primaryAction,
  secondaryAction,
}: RowQuickViewProps) {
  const opener = useRef<HTMLElement | null>(null)

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <SheetContent
        side="right"
        onOpenAutoFocus={() => {
          const active = document.activeElement
          opener.current = active instanceof HTMLElement ? active : null
        }}
        onCloseAutoFocus={(event) => {
          if (opener.current?.isConnected && opener.current !== document.body) {
            event.preventDefault()
            opener.current.focus({ preventScroll: true })
          }
        }}
        className="record-sheet gap-0 p-0"
      >
        <SheetHeader className="gap-3 border-b p-6 pr-14">
          {media}
          <div className="flex flex-col gap-1">
            <SheetTitle className="text-lg leading-snug font-semibold break-words">
              {title}
            </SheetTitle>
            {description ? (
              <SheetDescription className="break-words">
                {description}
              </SheetDescription>
            ) : null}
          </div>
          {badge ? <div className="flex flex-wrap gap-2">{badge}</div> : null}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-6">
          <dl className="rise-stagger grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.label} className="flex min-w-0 flex-col gap-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {field.label}
                </dt>
                <dd className="text-sm font-medium break-words">
                  {field.value}
                </dd>
              </div>
            ))}
          </dl>
          {children}
        </div>

        {primaryAction || secondaryAction ? (
          <SheetFooter className="flex-row gap-2 border-t p-4">
            {secondaryAction ? (
              <Button asChild variant="outline" className="flex-1">
                <Link href={secondaryAction.href} onNavigate={onClose}>
                  {secondaryAction.label}
                </Link>
              </Button>
            ) : null}
            {primaryAction ? (
              <Button asChild className="flex-1">
                <Link href={primaryAction.href} onNavigate={onClose}>
                  {primaryAction.label}
                  <ArrowUpRight data-icon="inline-end" />
                </Link>
              </Button>
            ) : null}
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
