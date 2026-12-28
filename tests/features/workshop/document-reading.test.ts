import { describe, expect, it } from "vitest"
import {
  accuracyPercent,
  countRight,
  FIELDS,
  readField,
  type Method,
} from "@/features/workshop/document-reading"
import { getExperienceById } from "@/shared/profile"

describe("document reading", () => {
  it("lands on the accuracy figures the profile claims", () => {
    expect(`${accuracyPercent("whole")}% → ${accuracyPercent("cropped")}% field extraction accuracy`).toBe(
      getExperienceById("infrrd")?.keyMetric,
    )
  })

  it("gets 31 of 36 fields right in one pass and 35 when cropped", () => {
    expect(FIELDS).toHaveLength(36)
    expect(countRight("whole")).toBe(31)
    expect(countRight("cropped")).toBe(35)
  })

  it("never drops two fields into one slot", () => {
    for (const method of ["whole", "cropped"] satisfies Method[]) {
      const slots = FIELDS.map((field) => {
        const outcome = readField(method, field.slot).settled
        return JSON.stringify(outcome.kind === "moved" ? outcome.slot : field.slot)
      })
      expect(new Set(slots).size).toBe(slots.length)
    }
  })

  it("lets validation fix one misread field in the cropped run", () => {
    const fixed = FIELDS.filter((field) => {
      const reading = readField("cropped", field.slot)
      return reading.landed.kind !== "right" && reading.settled.kind === "right"
    })
    expect(fixed).toHaveLength(1)
  })
})
