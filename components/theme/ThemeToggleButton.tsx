"use client"

import type { ComponentProps } from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { revealFrom } from "@/lib/view-transition"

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

        // The new theme grows out of the button as a circle.
        revealFrom(event.currentTarget, () => {
          root.classList.toggle("dark", next === "dark")
          root.style.colorScheme = next
          setTheme(next)
        })
      }}
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
    </button>
  )
}
