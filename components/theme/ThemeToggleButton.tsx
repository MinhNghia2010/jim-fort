"use client"

import type { ComponentProps } from "react"
import { flushSync } from "react-dom"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

const REVEAL_DURATION_MS = 620

export function ThemeToggleButton({
  onClick,
  ...props
}: ComponentProps<"button">) {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <button
      type="button"
      aria-label="Toggle dark mode"
      {...props}
      onClick={(event) => {
        onClick?.(event)

        const next = resolvedTheme === "dark" ? "light" : "dark"
        const root = document.documentElement
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches

        if (!("startViewTransition" in document) || reduceMotion) {
          setTheme(next)
          return
        }

        // The new theme grows out of the button as a circle.
        const rect = event.currentTarget.getBoundingClientRect()
        const x = rect.left + rect.width / 2
        const y = rect.top + rect.height / 2
        const radius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        )

        const transition = document.startViewTransition(() => {
          root.classList.toggle("dark", next === "dark")
          root.style.colorScheme = next
          flushSync(() => setTheme(next))
        })

        void transition.ready.then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${radius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: REVEAL_DURATION_MS,
              easing: "cubic-bezier(0.65, 0, 0.35, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          )
        })
      }}
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
    </button>
  )
}
