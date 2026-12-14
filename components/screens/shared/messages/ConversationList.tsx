"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"

export function ConversationList({ children }: { children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null)

  useLayoutEffect(() => {
    const root = list.current!
    const row = root.querySelector<HTMLElement>(
      'li > button[aria-current="true"]'
    )?.parentElement

    function align() {
      if (!row?.offsetHeight) {
        root.removeAttribute("data-selected")
        return
      }
      // Layout offsets ignore the row's entrance transform and scroll position.
      root.style.setProperty("--selection-y", row.offsetTop + "px")
      root.style.setProperty("--selection-height", row.offsetHeight + "px")
      root.setAttribute("data-selected", "")
    }

    align()
    if (!row) return
    const observer = new ResizeObserver(align)
    observer.observe(root)
    observer.observe(row)
    return () => observer.disconnect()
  }, [children])

  return (
    <ul
      ref={list}
      aria-label="Conversations"
      className="conversation-list relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-2"
    >
      {children}
    </ul>
  )
}
