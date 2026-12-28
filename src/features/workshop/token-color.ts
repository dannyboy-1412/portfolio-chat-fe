import { Color } from "three"

export type Token =
  | "plaster"
  | "ceiling"
  | "oak"
  | "concrete"
  | "ink"
  | "ink-soft"
  | "paper"
  | "stamp"
  | "steel"
  | "shutter"
  | "daylight"
  | "sky-high"
  | "sky-low"
  | "bay"

export function tokenCss(token: Token, lightnessShift = 0): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`)
  const parts = raw.match(/[\d.]+/g)
  if (!parts || parts.length < 3) throw new Error(`Missing colour token --${token}`)
  const [hue, saturation, lightness] = parts.map(Number)
  return `hsl(${hue}, ${saturation}%, ${lightness + lightnessShift}%)`
}

export function tokenColor(token: Token): Color {
  return new Color(tokenCss(token))
}
