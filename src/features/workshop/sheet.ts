import type { CanvasTexture } from "three"
import {
  COLUMNS,
  FIELDS,
  TABLES,
  wrongText,
  type Slot,
} from "@/features/workshop/document-reading"
import { fontCss, paint } from "@/features/workshop/textures"
import { tokenCss } from "@/features/workshop/token-color"

export const SHEET_WIDTH = 5.2
export const SHEET_HEIGHT = 5.6
export const CELL_WIDTH = 0.92
export const CELL_HEIGHT = 0.26

const TABLE_TOP = 1.02
const TABLE_PITCH = 1.5
const HEADING_HEIGHT = 0.32
const ROW_HEIGHT = 0.28
const LABEL_LEFT = 0.32
const FIRST_COLUMN = 2.44
const COLUMN_PITCH = 1

export const CROP = {
  left: 0.2,
  width: SHEET_WIDTH - 0.4,
  height: HEADING_HEIGHT + ROW_HEIGHT * 4 + 0.03,
}

export function cropTop(table: number): number {
  return TABLE_TOP + table * TABLE_PITCH - 0.02
}

export function slotCenter(slot: Slot): { x: number; y: number } {
  const left = FIRST_COLUMN + slot.col * COLUMN_PITCH
  const top =
    TABLE_TOP + slot.table * TABLE_PITCH + HEADING_HEIGHT + (slot.row + 0.5) * ROW_HEIGHT
  return { x: left - SHEET_WIDTH / 2, y: SHEET_HEIGHT / 2 - top }
}

export function sheetTexture(): CanvasTexture {
  const scale = 360
  return paint(SHEET_WIDTH * scale, SHEET_HEIGHT * scale, (context) => {
    const at = (metres: number) => metres * scale
    context.fillStyle = tokenCss("paper")
    context.fillRect(0, 0, at(SHEET_WIDTH), at(SHEET_HEIGHT))

    context.fillStyle = tokenCss("ink")
    context.textBaseline = "middle"
    context.font = fontCss("display", at(0.42))
    context.fillText("Closing Disclosure", at(LABEL_LEFT), at(0.42))
    context.font = fontCss("body", at(0.125))
    context.fillStyle = tokenCss("ink-soft")
    context.fillText("Sample figures", at(LABEL_LEFT), at(0.78))
    context.textAlign = "center"
    COLUMNS.forEach((column, index) => {
      context.fillText(column, at(FIRST_COLUMN + index * COLUMN_PITCH), at(0.78))
    })

    TABLES.forEach((table, t) => {
      const top = TABLE_TOP + t * TABLE_PITCH
      context.textAlign = "left"
      context.fillStyle = tokenCss("ink")
      context.fillRect(at(0.22), at(top), at(SHEET_WIDTH - 0.44), at(HEADING_HEIGHT - 0.04))
      context.fillStyle = tokenCss("paper")
      context.font = fontCss("body", at(0.155))
      context.fillText(table.name, at(LABEL_LEFT), at(top + (HEADING_HEIGHT - 0.04) / 2))

      table.rows.forEach((row, r) => {
        const middle = top + HEADING_HEIGHT + (r + 0.5) * ROW_HEIGHT
        context.fillStyle = tokenCss("ink")
        context.font = fontCss("body", at(0.15))
        context.textAlign = "left"
        context.fillText(row.label, at(LABEL_LEFT), at(middle))
        context.globalAlpha = 0.25
        context.fillRect(at(0.22), at(middle + ROW_HEIGHT / 2), at(SHEET_WIDTH - 0.44), 2)
        context.globalAlpha = 0.9
        context.textAlign = "center"
        context.font = fontCss("mono", at(0.155))
        row.values.forEach((value, c) => {
          context.fillText(value, at(FIRST_COLUMN + c * COLUMN_PITCH), at(middle))
        })
        context.globalAlpha = 1
      })
    })
  })
}

export const ATLAS_COLUMNS = 6
export const ATLAS_ROWS = (FIELDS.length * 2) / ATLAS_COLUMNS

export function atlasTexture(): CanvasTexture {
  const cellWidth = 340
  const cellHeight = Math.round((cellWidth * CELL_HEIGHT) / CELL_WIDTH)
  return paint(cellWidth * ATLAS_COLUMNS, cellHeight * ATLAS_ROWS, (context) => {
    context.textAlign = "center"
    context.textBaseline = "middle"
    context.font = fontCss("mono", cellHeight * 0.6)
    FIELDS.forEach((field, index) => {
      for (const wrong of [false, true]) {
        const tile = index * 2 + (wrong ? 1 : 0)
        const x = (tile % ATLAS_COLUMNS) * cellWidth
        const y = Math.floor(tile / ATLAS_COLUMNS) * cellHeight
        context.fillStyle = tokenCss(wrong ? "stamp" : "paper", wrong ? 0 : 3)
        context.fillRect(x, y, cellWidth, cellHeight)
        context.fillStyle = tokenCss(wrong ? "paper" : "ink")
        context.fillText(wrong ? wrongText(field) : field.value, x + cellWidth / 2, y + cellHeight / 2)
      }
    })
  })
}
