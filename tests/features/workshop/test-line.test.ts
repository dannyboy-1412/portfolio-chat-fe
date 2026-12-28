import { describe, expect, it } from "vitest"
import {
  DOCUMENT_COUNT,
  documentAt,
  LINE_SECONDS,
  REPORT_STEP,
  STEPS,
} from "@/features/workshop/test-line"

const documents = Array.from({ length: DOCUMENT_COUNT }, (_, index) => index)

describe("test line", () => {
  it("queues every document unmarked on the first rail before the run", () => {
    for (const index of documents) {
      expect(documentAt(index, 0)).toMatchObject({ step: 0, drop: 0, mark: "none" })
    }
  })

  it("finishes with every document marked and in its own place on the report", () => {
    const end = documents.map((index) => documentAt(index, LINE_SECONDS))
    expect(end.every((state) => state.step === REPORT_STEP && state.drop === 0)).toBe(true)
    expect(end.filter((state) => state.mark === "wrong")).toHaveLength(1)
    expect(end.filter((state) => state.mark === "right")).toHaveLength(DOCUMENT_COUNT - 1)
    expect(new Set(end.map((state) => state.along.toFixed(3))).size).toBe(DOCUMENT_COUNT)
    expect(end.every((state) => state.along > 0 && state.along < 1)).toBe(true)
  })

  it("moves each document through every step in order without going back", () => {
    for (const index of documents) {
      const seen: number[] = []
      let last = -1
      for (let seconds = 0; seconds <= LINE_SECONDS; seconds += 1 / 60) {
        const { step, along, drop } = documentAt(index, seconds)
        const position = step * 2 + along + drop
        expect(position).toBeGreaterThanOrEqual(last - 1e-6)
        last = position
        if (seen[seen.length - 1] !== step) seen.push(step)
      }
      expect(seen).toEqual(STEPS.map((_, step) => step))
    }
  })
})
