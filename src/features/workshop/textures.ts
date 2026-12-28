import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three"
import type { Mark } from "@/features/workshop/test-line"
import { tokenCss, type Token } from "@/features/workshop/token-color"

export type FontFace = "display" | "body" | "mono"

const FAMILIES: Record<FontFace, string> = {
  display: '"Instrument Serif", Georgia, serif',
  body: 'Geist, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
}

const FACES: readonly FontFace[] = ["display", "body", "mono"]

export async function loadCanvasFonts(): Promise<void> {
  await Promise.allSettled(
    FACES.map((face) => document.fonts.load(fontCss(face, 64))),
  )
}

export function fontCss(face: FontFace, pixels: number): string {
  return `${face === "mono" ? 500 : 400} ${pixels}px ${FAMILIES[face]}`
}

export function paint(
  width: number,
  height: number,
  draw: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext("2d")
  if (!context) throw new Error("2D canvas is not available")
  draw(context)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export type SignLine = {
  text: string
  size: number
  face: FontFace
  color: Token
  gap?: number
}

export function signTexture(
  width: number,
  height: number,
  lines: readonly SignLine[],
  align: "left" | "center",
): CanvasTexture {
  const scale = Math.min(320, 2048 / Math.max(width, height))
  return paint(width * scale, height * scale, (context) => {
    context.textAlign = align
    context.textBaseline = "alphabetic"
    const x = align === "center" ? (width * scale) / 2 : 0
    let y = 0
    for (const line of lines) {
      const size = line.size * scale
      const leading = line.face === "display" ? 1.02 : 1.42
      context.font = fontCss(line.face, size)
      context.fillStyle = tokenCss(line.color)
      y += (line.gap ?? 0) * scale
      for (const row of wrap(context, line.text, width * scale)) {
        y += size * leading
        context.fillText(row, x, y - size * (leading - 1) * 0.5 - size * 0.18)
      }
    }
  })
}

export function testDocumentTexture(mark: Mark): CanvasTexture {
  return paint(304, 400, (context) => {
    context.fillStyle = tokenCss("paper")
    context.fillRect(0, 0, 304, 400)
    context.strokeStyle = tokenCss("concrete")
    context.lineWidth = 8
    context.strokeRect(0, 0, 304, 400)
    context.fillStyle = tokenCss("ink")
    context.fillRect(30, 34, 130, 18)
    context.globalAlpha = 0.35
    for (let row = 0; row < 9; row += 1) {
      context.fillRect(30, 84 + row * 32, row % 3 === 2 ? 170 : 244, 8)
    }
    context.globalAlpha = 1
    if (mark === "none") return
    context.fillStyle = tokenCss(mark === "wrong" ? "stamp" : "ink")
    context.beginPath()
    context.arc(152, 220, 92, 0, Math.PI * 2)
    context.fill()
    context.strokeStyle = tokenCss("paper")
    context.lineWidth = 20
    context.lineCap = "round"
    context.lineJoin = "round"
    context.beginPath()
    if (mark === "right") {
      context.moveTo(108, 222)
      context.lineTo(140, 256)
      context.lineTo(200, 186)
    } else {
      context.moveTo(118, 186)
      context.lineTo(186, 254)
      context.moveTo(186, 186)
      context.lineTo(118, 254)
    }
    context.stroke()
  })
}

export function oakTexture(): CanvasTexture {
  const random = seeded(7)
  const texture = paint(1024, 1024, (context) => {
    const boards = 8
    const boardWidth = 1024 / boards
    for (let board = 0; board < boards; board += 1) {
      let y = -random() * 700
      while (y < 1024) {
        const length = 500 + random() * 400
        context.fillStyle = tokenCss("oak", (random() - 0.5) * 7)
        context.fillRect(board * boardWidth, y, boardWidth, length)
        for (let grain = 0; grain < 26; grain += 1) {
          context.globalAlpha = 0.05 + random() * 0.08
          context.fillStyle = tokenCss("oak", -16)
          const inset = random() * boardWidth
          context.fillRect(board * boardWidth + inset, y, 1 + random() * 1.5, length)
        }
        context.globalAlpha = 0.55
        context.fillStyle = tokenCss("oak", -30)
        context.fillRect(board * boardWidth, y, boardWidth, 2)
        context.globalAlpha = 1
        y += length
      }
      context.globalAlpha = 0.55
      context.fillStyle = tokenCss("oak", -30)
      context.fillRect(board * boardWidth, 0, 2, 1024)
      context.globalAlpha = 1
    }
  })
  return tile(texture, 1 / 1.6)
}

export function concreteTexture(): CanvasTexture {
  const random = seeded(19)
  const texture = paint(1024, 1024, (context) => {
    context.fillStyle = tokenCss("concrete")
    context.fillRect(0, 0, 1024, 1024)
    for (let fleck = 0; fleck < 5200; fleck += 1) {
      context.globalAlpha = 0.1 + random() * 0.3
      context.fillStyle = tokenCss("concrete", (random() - 0.55) * 34)
      context.beginPath()
      context.arc(random() * 1024, random() * 1024, 0.6 + random() * 2.6, 0, Math.PI * 2)
      context.fill()
    }
    context.globalAlpha = 0.5
    context.fillStyle = tokenCss("concrete", -22)
    context.fillRect(0, 0, 1024, 3)
    context.fillRect(0, 0, 3, 1024)
    context.globalAlpha = 1
  })
  return tile(texture, 1 / 2.4)
}

export function viewTexture(): CanvasTexture {
  return paint(1024, 512, (context) => {
    const sky = context.createLinearGradient(0, 0, 0, 300)
    sky.addColorStop(0, tokenCss("sky-high"))
    sky.addColorStop(1, tokenCss("sky-low"))
    context.fillStyle = sky
    context.fillRect(0, 0, 1024, 512)
    context.fillStyle = tokenCss("bay", 16)
    context.beginPath()
    context.moveTo(0, 300)
    context.lineTo(0, 284)
    context.bezierCurveTo(200, 268, 330, 262, 470, 280)
    context.bezierCurveTo(640, 292, 800, 270, 1024, 278)
    context.lineTo(1024, 300)
    context.fill()
    const water = context.createLinearGradient(0, 300, 0, 512)
    water.addColorStop(0, tokenCss("bay", 6))
    water.addColorStop(1, tokenCss("bay", -8))
    context.fillStyle = water
    context.fillRect(0, 300, 1024, 212)
  })
}

function tile(texture: CanvasTexture, repeat: number): CanvasTexture {
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set(repeat, repeat)
  return texture
}

function wrap(context: CanvasRenderingContext2D, text: string, limit: number): string[] {
  const rows: string[] = []
  let row = ""
  for (const word of text.split(" ")) {
    const next = row ? `${row} ${word}` : word
    if (row && context.measureText(next).width > limit) {
      rows.push(row)
      row = word
    } else {
      row = next
    }
  }
  rows.push(row)
  return rows
}

function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}
