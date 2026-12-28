export type Method = "whole" | "cropped"
export type Slot = { table: number; row: number; col: number }

export type Outcome =
  | { kind: "right" }
  | { kind: "moved"; slot: Slot }
  | { kind: "misread"; text: string }

export type Field = { slot: Slot; value: string }
export type Reading = { landed: Outcome; settled: Outcome }

export const COLUMNS = ["At closing", "Before", "By others"] as const

export const TABLES = [
  {
    name: "A. Loan costs",
    rows: [
      { label: "Origination", values: ["1,802.00", "405.00", "210.00"] },
      { label: "Appraisal", values: ["95.00", "405.50", "60.00"] },
      { label: "Credit report", values: ["29.80", "18.40", "12.00"] },
      { label: "Title search", values: ["800.00", "120.00", "75.00"] },
    ],
  },
  {
    name: "B. Taxes and prepaids",
    rows: [
      { label: "Recording", values: ["85.00", "40.00", "15.00"] },
      { label: "Insurance", values: ["1,209.96", "302.50", "88.00"] },
      { label: "Interest", values: ["279.04", "64.20", "31.10"] },
      { label: "Property tax", values: ["631.80", "210.60", "105.30"] },
    ],
  },
  {
    name: "C. Cash to close",
    rows: [
      { label: "Down payment", values: ["18,000.00", "2,500.00", "950.00"] },
      { label: "Deposit", values: ["10,000.00", "1,000.00", "640.00"] },
      { label: "Credits", values: ["2,500.50", "716.00", "340.00"] },
      { label: "Adjustments", values: ["1,035.04", "368.00", "127.00"] },
    ],
  },
] as const

export const FIELDS: readonly Field[] = TABLES.flatMap((table, t) =>
  table.rows.flatMap((row, r) =>
    row.values.map((value, c) => ({ slot: { table: t, row: r, col: c }, value })),
  ),
)

const RIGHT: Outcome = { kind: "right" }

const WHOLE_PAGE_ERRORS: Readonly<Record<string, Outcome>> = {
  "1-1-1": { kind: "moved", slot: { table: 1, row: 2, col: 1 } },
  "1-2-1": { kind: "moved", slot: { table: 1, row: 3, col: 1 } },
  "1-3-1": { kind: "moved", slot: { table: 1, row: 4, col: 1 } },
  "2-2-0": { kind: "moved", slot: { table: 2, row: 2, col: 1 } },
  "2-2-1": { kind: "moved", slot: { table: 2, row: 2, col: 0 } },
}

const CORRECTED_BY_VALIDATION = "0-1-0"
const STILL_WRONG = "2-3-2"

const MISREADS: Readonly<Record<string, Outcome>> = {
  [CORRECTED_BY_VALIDATION]: { kind: "misread", text: "96.00" },
  [STILL_WRONG]: { kind: "misread", text: "121.00" },
}

export function readField(method: Method, slot: Slot): Reading {
  const key = slotKey(slot)
  if (method === "whole") {
    const outcome = WHOLE_PAGE_ERRORS[key] ?? RIGHT
    return { landed: outcome, settled: outcome }
  }
  const landed = MISREADS[key] ?? RIGHT
  return { landed, settled: key === CORRECTED_BY_VALIDATION ? RIGHT : landed }
}

export function wrongText(field: Field): string {
  const misread = MISREADS[slotKey(field.slot)]
  return misread?.kind === "misread" ? misread.text : field.value
}

export function countRight(method: Method): number {
  return FIELDS.filter((field) => readField(method, field.slot).settled.kind === "right").length
}

export function accuracyPercent(method: Method): number {
  return Math.round((countRight(method) / FIELDS.length) * 100)
}

function slotKey(slot: Slot): string {
  return `${slot.table}-${slot.row}-${slot.col}`
}
