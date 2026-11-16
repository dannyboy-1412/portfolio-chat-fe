import { Color } from "three"

export function tokenColor(variable: string): Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
  const parts = raw.match(/[\d.]+%?/g)
  if (!parts || parts.length < 3) return new Color("white")
  const [hue, saturation, lightness] = parts
  return new Color(`hsl(${hue}, ${saturation}, ${lightness})`)
}
