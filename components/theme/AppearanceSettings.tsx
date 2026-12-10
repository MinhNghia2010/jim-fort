"use client"

import { useSyncExternalStore, type CSSProperties } from "react"
import { Check, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import {
  isPaletteId,
  PALETTE_STORAGE_KEY,
  palettes,
  type PaletteId,
} from "@/lib/palettes"
import { cn } from "@/lib/utils"
import { revealFrom } from "@/lib/view-transition"

const paletteListeners = new Set<() => void>()

function subscribePalette(listener: () => void) {
  paletteListeners.add(listener)
  return () => {
    paletteListeners.delete(listener)
  }
}

function currentPalette(): PaletteId {
  const value = document.documentElement.dataset.palette
  return isPaletteId(value) ? value : "mono"
}

function applyPalette(id: PaletteId) {
  const root = document.documentElement

  if (id === "mono") {
    delete root.dataset.palette
  } else {
    root.dataset.palette = id
  }

  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, id)
  } catch {
    // Private mode: the palette lasts until the page reloads.
  }

  paletteListeners.forEach((listener) => listener())
}

function subscribeNothing() {
  return () => {}
}

const themes = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
] as const

/** Light/dark theme and accent palette, both saved on this device. */
export function AppearanceSettings() {
  const { resolvedTheme, setTheme } = useTheme()
  const palette = useSyncExternalStore(
    subscribePalette,
    currentPalette,
    () => "mono"
  )
  // The theme is only known in the browser; render no choice until then.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  const theme = hydrated ? resolvedTheme : undefined

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Theme</legend>
        <div className="inline-flex w-fit rounded-full bg-foreground/[0.05] p-1">
          {themes.map((option) => (
            <label
              key={option.id}
              className="relative flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-muted-foreground transition-[background-color,color,box-shadow] duration-200 has-checked:bg-card has-checked:text-foreground has-checked:shadow-card has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
            >
              <input
                type="radio"
                name="theme"
                value={option.id}
                checked={theme === option.id}
                onChange={(event) => {
                  const root = document.documentElement
                  const origin = event.currentTarget.closest("label")

                  revealFrom(origin ?? event.currentTarget, () => {
                    root.classList.toggle("dark", option.id === "dark")
                    root.style.colorScheme = option.id
                    setTheme(option.id)
                  })
                }}
                className="sr-only"
              />
              <option.icon aria-hidden="true" className="size-4" />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1">
        <legend className="text-sm font-medium">Accent color</legend>
        <p className="text-xs text-muted-foreground">
          Used for buttons, highlights and charts. Saved on this device.
        </p>
        <div className="mt-3 flex flex-wrap gap-4">
          {palettes.map((option) => {
            const selected = palette === option.id

            return (
              <label
                key={option.id}
                className="group flex cursor-pointer flex-col items-center gap-1.5 text-xs font-medium text-muted-foreground has-checked:text-foreground"
              >
                <input
                  type="radio"
                  name="palette"
                  value={option.id}
                  checked={selected}
                  onChange={(event) => {
                    const origin = event.currentTarget.closest("label")
                    revealFrom(origin ?? event.currentTarget, () =>
                      applyPalette(option.id)
                    )
                  }}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  style={
                    {
                      "--swatch-light": option.light,
                      "--swatch-dark": option.dark,
                    } as CSSProperties
                  }
                  className={cn(
                    "flex size-10 items-center justify-center rounded-full bg-[var(--swatch-light)] ring-2 ring-transparent ring-offset-2 ring-offset-card transition-[box-shadow,transform] duration-300 ease-out-quart group-hover:scale-105 peer-checked:ring-foreground/80 peer-focus-visible:ring-ring/60 dark:bg-[var(--swatch-dark)]"
                  )}
                >
                  {selected ? (
                    <Check className="size-4 animate-pop text-white dark:text-neutral-900" />
                  ) : null}
                </span>
                {option.label}
              </label>
            )
          })}
        </div>
      </fieldset>
    </div>
  )
}
