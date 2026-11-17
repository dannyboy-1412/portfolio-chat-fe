import { describe, expect, it } from "vitest"
import { stopProgresses } from "@/features/career-walk/path"
import {
  FULL_PATH_MS,
  initialWalkState,
  walkReducer,
  type WalkState,
} from "@/features/career-walk/walk-state"

const stops = stopProgresses()

describe("walk reducer", () => {
  it("starts idle at VIT", () => {
    expect(initialWalkState).toEqual({ progress: 0, phase: "idle", target: null })
  })

  it("walks forward while a direction is held and drops a seek", () => {
    const seeking: WalkState = { progress: 0.2, phase: "walking", target: 1 }
    const next = walkReducer(seeking, { type: "hold", direction: 1, dtMs: FULL_PATH_MS / 10 })
    expect(next.progress).toBeCloseTo(0.3)
    expect(next.phase).toBe("walking")
    expect(next.target).toBeNull()
  })

  it("clamps at the ends of the path", () => {
    const back = walkReducer(initialWalkState, { type: "hold", direction: -1, dtMs: 500 })
    expect(back.progress).toBe(0)
    const end = walkReducer(
      { progress: 1, phase: "idle", target: null },
      { type: "hold", direction: 1, dtMs: 500 },
    )
    expect(end.progress).toBe(1)
  })

  it("snaps onto a nearby stop when the walk is released", () => {
    const wipro = stops[1] ?? 0
    const released = walkReducer(
      { progress: wipro + 0.01, phase: "walking", target: null },
      { type: "release", stopProgresses: stops },
    )
    expect(released.progress).toBeCloseTo(wipro)
    expect(released.phase).toBe("idle")
    expect(released.target).toBeNull()
  })

  it("idles in place when the release is far from every stop", () => {
    const released = walkReducer(
      { progress: 0.1, phase: "walking", target: 1 },
      { type: "release", stopProgresses: stops },
    )
    expect(released.progress).toBeCloseTo(0.1)
    expect(released.phase).toBe("idle")
    expect(released.target).toBeNull()
  })

  it("seeks a stop and arrives on tick", () => {
    const started = walkReducer(initialWalkState, { type: "seek", progress: 1 })
    expect(started).toMatchObject({ phase: "walking", target: 1 })
    const arrived = walkReducer(started, { type: "tick", dtMs: FULL_PATH_MS })
    expect(arrived).toEqual({ progress: 1, phase: "idle", target: null })
  })

  it("moves part of the way toward a seek target", () => {
    const started = walkReducer(initialWalkState, { type: "seek", progress: 1 })
    const next = walkReducer(started, { type: "tick", dtMs: FULL_PATH_MS / 4 })
    expect(next.progress).toBeCloseTo(0.25)
    expect(next.target).toBe(1)
    expect(next.phase).toBe("walking")
  })

  it("drags by a delta and clears a seek", () => {
    const seeking: WalkState = { progress: 0.4, phase: "walking", target: 1 }
    const next = walkReducer(seeking, { type: "drag", deltaProgress: -0.1 })
    expect(next.progress).toBeCloseTo(0.3)
    expect(next.target).toBeNull()
    expect(next.phase).toBe("walking")
  })

  it("idles immediately when seeking the current progress", () => {
    const next = walkReducer(
      { progress: 0.5, phase: "walking", target: 1 },
      { type: "seek", progress: 0.5 },
    )
    expect(next).toEqual({ progress: 0.5, phase: "idle", target: null })
  })
})
