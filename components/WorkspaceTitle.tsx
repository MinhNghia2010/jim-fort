"use client"

import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { SectionTabs, SectionTabsProvider } from "@/components/SectionTabs"
import { AnimatedTitle } from "@/components/AnimatedTitle"

type HeaderLayout = {
  title: string
  breadcrumbs?: ReactNode
  height: number
  titleTop: number
  titleWidth: number
  tabs?: { href: string; top: number; left: number; width: number }
}

const LastTitle = createContext<HeaderLayout | null>(null)
const CommitTitle = createContext<((title: HeaderLayout) => void) | null>(null)

export function WorkspaceTitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState<HeaderLayout | null>(null)
  return (
    <CommitTitle value={setTitle}>
      <SectionTabsProvider>
        <LastTitle value={title}>{children}</LastTitle>
      </SectionTabsProvider>
    </CommitTitle>
  )
}

const headingClass =
  "font-heading text-[2rem] leading-[1.05] font-semibold tracking-[-0.025em] wrap-anywhere sm:text-[2.35rem]"

function CommittedTitle({ title }: { title: string }) {
  const previous = useContext(LastTitle)
  // Decide once per title so measuring the new header never interrupts its reveal.
  const [from] = useState(previous?.title)
  const mode = !from ? "enter" : from === title ? "static" : "replace"
  return <AnimatedTitle text={title} mode={mode} />
}

export function PageHeading({
  children,
  breadcrumbs,
}: {
  children: ReactNode
  breadcrumbs?: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const commit = useContext(CommitTitle)
  const title = typeof children === "string" ? children : null

  useLayoutEffect(() => {
    const element = heading.current
    const header = element?.closest("header")
    if (!element || !header || !commit || !title) return

    // Keep the committed trail and title together through every loading stage.
    const measure = () => {
      const bounds = header.getBoundingClientRect()
      const text = element.getBoundingClientRect()
      if (bounds.height && text.width) {
        // Preserve the tab position even when the outgoing page has extra actions.
        const nav = header.querySelector<HTMLElement>("[data-section-tabs]")
        const href = nav?.dataset.sectionTabs
        const rect = nav?.getBoundingClientRect()
        commit({
          tabs:
            href && rect
              ? {
                  href,
                  top: rect.top - bounds.top,
                  left: rect.left - bounds.left,
                  width: rect.width,
                }
              : undefined,
          title,
          breadcrumbs,
          height: bounds.height,
          titleTop: text.top - bounds.top,
          titleWidth: text.width,
        })
      }
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    observer.observe(element)
    return () => observer.disconnect()
  }, [breadcrumbs, commit, title])

  return (
    <h1 ref={heading} className={headingClass}>
      {title ? <CommittedTitle key={title} title={title} /> : children}
    </h1>
  )
}

export function PendingHeader({ children }: { children?: ReactNode }) {
  const layout = useContext(LastTitle)
  if (!layout) return children

  return (
    <header
      className="retained-header relative"
      style={{ minHeight: layout.height }}
    >
      <div style={{ height: layout.titleTop }} />
      <h1
        className={headingClass}
        style={{ width: layout.titleWidth, maxWidth: "100%" }}
      >
        <AnimatedTitle text={layout.title} mode="static" />
      </h1>
      {layout.tabs && (
        <div
          className="absolute max-w-full"
          style={{
            top: layout.tabs.top,
            left: layout.tabs.left,
            width: layout.tabs.width,
          }}
        >
          <SectionTabs retainedPath={layout.tabs.href} />
        </div>
      )}
      {layout.breadcrumbs && <div className="pt-3">{layout.breadcrumbs}</div>}
    </header>
  )
}
