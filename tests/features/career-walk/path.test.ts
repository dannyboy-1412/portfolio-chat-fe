import { describe, expect, it } from "vitest"
import {
  nearestStopIndex,
  pointOnPath,
  progressForStopId,
  progressForYears,
  stopProgresses,
} from "@/features/career-walk/path"
import { CAREER_STOPS, MIN_STOP_GAP } from "@/features/career-walk/stops"
import { PROFILE, getExperienceById } from "@/shared/profile"

describe("career path", () => {
  it("orders the career from VIT to Deakin", () => {
    expect(CAREER_STOPS.map((stop) => stop.id)).toEqual([
      "vit",
      "wipro",
      "propellyr",
      "mesha",
      "infrrd",
      "deakin",
    ])
    const years = CAREER_STOPS.map((stop) => stop.yearStart)
    expect([...years].sort((a, b) => a - b)).toEqual(years)
  })

  it("spaces the real stops evenly from VIT at 0 to Deakin at 1", () => {
    const [vit, wipro, propellyr, mesha, infrrd, deakin] = stopProgresses()
    expect(vit).toBeCloseTo(0)
    expect(wipro).toBeCloseTo(0.2)
    expect(propellyr).toBeCloseTo(0.4)
    expect(mesha).toBeCloseTo(0.6)
    expect(infrrd).toBeCloseTo(0.8)
    expect(deakin).toBeCloseTo(1)
  })

  it("resolves a stop id to its progress", () => {
    expect(progressForStopId("vit")).toBeCloseTo(0)
    expect(progressForStopId("deakin")).toBeCloseTo(1)
    expect(progressForStopId("missing")).toBeNull()
    expect(progressForStopId(null)).toBeNull()
  })

  it("pushes stops that would share a marker at least the minimum gap apart", () => {
    const progresses = progressForYears([2017, 2020, 2020.2, 2026])
    expect(progresses[0]).toBeCloseTo(0)
    expect(progresses[3]).toBeCloseTo(1)
    const squeezed = (progresses[2] ?? 0) - (progresses[1] ?? 0)
    expect(squeezed).toBeGreaterThanOrEqual(MIN_STOP_GAP - 1e-9)
  })

  it("picks the nearest stop", () => {
    const progresses = [0, 0.5, 1]
    expect(nearestStopIndex(progresses, 0.2)).toBe(0)
    expect(nearestStopIndex(progresses, 0.4)).toBe(1)
    expect(nearestStopIndex(progresses, 0.76)).toBe(2)
  })

  it("stands on the first and last anchors at the ends of the path", () => {
    const start = pointOnPath(CAREER_STOPS, 0)
    const end = pointOnPath(CAREER_STOPS, 1)
    expect(start[0]).toBeCloseTo(normalize(CAREER_STOPS[0].anchor)[0])
    expect(end[0]).toBeCloseTo(normalize(CAREER_STOPS[5].anchor)[0])
    expect(Math.hypot(start[0], start[1], start[2])).toBeCloseTo(1)
    expect(Math.hypot(end[0], end[1], end[2])).toBeCloseTo(1)
  })

  it("points every stop at a real education or job record", () => {
    for (const stop of CAREER_STOPS) {
      if (stop.kind === "education") {
        expect(PROFILE.education[stop.educationIndex]).toBeDefined()
      } else {
        expect(getExperienceById(stop.experienceId)).toBeDefined()
      }
    }
    expect(PROFILE.education[0]?.institution).toContain("Deakin")
    expect(PROFILE.education[1]?.institution).toContain("VIT")
  })
})

function normalize(vector: readonly [number, number, number]) {
  const length = Math.hypot(vector[0], vector[1], vector[2]) || 1
  return [vector[0] / length, vector[1] / length, vector[2] / length] as const
}
