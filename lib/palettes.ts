/**
 * Accent palettes. "mono" is the default look and sets nothing; the others
 * override the primary, ring and chart colors in app/globals.css through
 * `html[data-palette]`. The choice is kept in this browser's localStorage.
 */
export const palettes = [
  { id: "mono", label: "Mono", light: "#121212", dark: "#ededeb" },
  { id: "ocean", label: "Ocean", light: "#1f5fd1", dark: "#7fb0ff" },
  { id: "forest", label: "Forest", light: "#1f6f50", dark: "#6fd3a5" },
  { id: "ember", label: "Ember", light: "#c2410c", dark: "#ff8a4c" },
  { id: "violet", label: "Violet", light: "#6d3fd6", dark: "#b49cff" },
] as const

export type PaletteId = (typeof palettes)[number]["id"]

export const PALETTE_STORAGE_KEY = "jf:palette"

export function isPaletteId(value: unknown): value is PaletteId {
  return palettes.some((palette) => palette.id === value)
}

/**
 * Inline script for <head>: applies the saved palette before first paint so
 * the page never flashes the default colors.
 */
export const paletteScript = `try{var p=localStorage.getItem(${JSON.stringify(
  PALETTE_STORAGE_KEY
)});if(${JSON.stringify(
  palettes.map((palette) => palette.id).filter((id) => id !== "mono")
)}.indexOf(p)>-1)document.documentElement.dataset.palette=p}catch(e){}`
