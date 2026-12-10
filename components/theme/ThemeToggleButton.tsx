"use client"

import type { ComponentProps } from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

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
        setTheme(resolvedTheme === "dark" ? "light" : "dark")
      }}
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
    </button>
  )
}
