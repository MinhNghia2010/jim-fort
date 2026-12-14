"use client"

import { useSyncExternalStore } from "react"
import { useTheme } from "next-themes"

import {
  DEFAULT_PALETTE,
  isPaletteId,
  PALETTE_STORAGE_KEY,
  palettes,
  type PaletteId,
} from "@/lib/palettes"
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
  return isPaletteId(value) ? value : DEFAULT_PALETTE
}

function applyPalette(id: PaletteId) {
  const root = document.documentElement

  root.dataset.palette = id

  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, id)
  } catch {
    // Private mode: the palette lasts until the page reloads.
  }

  paletteListeners.forEach((listener) => listener())
}

const themes = ["light", "dark"] as const

export function AppearanceSettings() {
  const { resolvedTheme, setTheme } = useTheme()
  const palette = useSyncExternalStore(
    subscribePalette,
    currentPalette,
    () => DEFAULT_PALETTE
  )
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  return (
    <div className="settings-appearance">
      <div className="settings-row">
        <div>
          <h3>Theme</h3>
          <p>Choose a light or dark workspace.</p>
        </div>
        <div
          className="settings-switch grid-cols-2"
          role="radiogroup"
          aria-label="Theme"
        >
          <span
            aria-hidden="true"
            className="w-[calc(50%-3px)] dark:translate-x-full"
          />
          {themes.map((theme) => (
            <label key={theme}>
              <input
                className="sr-only"
                type="radio"
                name="theme"
                value={theme}
                checked={hydrated && resolvedTheme === theme}
                onChange={(event) => {
                  const root = document.documentElement
                  revealFrom(
                    event.currentTarget.closest("label") ?? event.currentTarget,
                    () => {
                      root.classList.toggle("dark", theme === "dark")
                      root.style.colorScheme = theme
                      setTheme(theme)
                    }
                  )
                }}
              />
              {theme === "light" ? "Light" : "Dark"}
            </label>
          ))}
        </div>
      </div>
      <div className="settings-row">
        <div>
          <h3>Colour</h3>
          <p>Status colours keep their meaning in every palette.</p>
        </div>
        <div className="flex min-w-0 items-center gap-2 sm:justify-end">
          <div
            className="grid min-w-0 grid-cols-2 gap-2.5 lg:flex lg:flex-wrap lg:justify-end"
            role="radiogroup"
            aria-label="Colour palette"
          >
            {palettes.map(({ id, label, colors: [a, b, c, d] }) => (
              <label className="settings-swatch" key={id}>
                <input
                  className="sr-only"
                  type="radio"
                  name="palette"
                  value={id}
                  checked={palette === id}
                  onChange={(event) =>
                    revealFrom(
                      event.currentTarget.closest("label") ??
                        event.currentTarget,
                      () => applyPalette(id)
                    )
                  }
                />
                <span
                  aria-hidden="true"
                  className="size-8 rounded-full"
                  style={{
                    background: `conic-gradient(${b} 25%, ${d} 25% 50%, ${c} 50% 75%, ${a} 75%)`,
                  }}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function subscribeNothing() {
  return () => {}
}
