// Swatch colours are listed in reading order, starting at the top left.
export const palettes = [
  {
    id: "mono",
    label: "Mono",
    colors: ["#121212", "#ffffff", "#e2e2de", "#a6a6a1"],
  },
  {
    id: "pastel",
    label: "Pastel",
    colors: ["#a9d2f1", "#a7e1ca", "#f1e08f", "#f6b4a3"],
  },
  {
    id: "ocean",
    label: "Ocean",
    colors: ["#173f5f", "#9fcbef", "#9fdce0", "#8fc6d6"],
  },
  {
    id: "sage",
    label: "Sage",
    colors: ["#234a3a", "#bfe0c4", "#ece2a8", "#e9c9a7"],
  },
] as const

export type PaletteId = (typeof palettes)[number]["id"]

export const DEFAULT_PALETTE: PaletteId = "pastel"
export const PALETTE_STORAGE_KEY = "jf:palette"

export function isPaletteId(value: unknown): value is PaletteId {
  return palettes.some((palette) => palette.id === value)
}

/**
 * Inline script for <head>: applies the saved palette before first paint so
 * the page never flashes the default colors.
 */
// Retain the closest matching theme for browsers with an older accent saved.
export const paletteScript = `(function(){
  var choice = ${JSON.stringify(DEFAULT_PALETTE)};
  try {
    var saved = localStorage.getItem(${JSON.stringify(PALETTE_STORAGE_KEY)});
    if (${JSON.stringify(palettes.map((p) => p.id))}.includes(saved)) choice = saved;
    else if (saved === "forest") choice = "sage";
  } catch {}
  document.documentElement.dataset.palette = choice;
})()`
