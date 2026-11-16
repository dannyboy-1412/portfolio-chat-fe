import { describe, expect, it } from "vitest"
import { HINT_OFFSET, HOBBY_HINTS, hintPoses } from "@/features/career-walk/hints"
import { stopProgresses } from "@/features/career-walk/path"
import { pointOnRoad } from "@/features/career-walk/world"
import { INTERESTS } from "@/shared/profile"

const ARRIVE_DISTANCE = 4.2

describe("hobby hints", () => {
  it("lists football, films, and gaming once each", () => {
    expect(HOBBY_HINTS.map((hint) => hint.kind)).toEqual(["football", "films", "gaming"])
  })

  it("uses an interest id for each kind", () => {
    const ids = INTERESTS.map((interest) => interest.id)
    for (const hint of HOBBY_HINTS) {
      expect(ids).toContain(hint.kind)
    }
  })

  it("places one pose per hint beside the road", () => {
    const poses = hintPoses()
    expect(poses.map((pose) => pose.id)).toEqual(HOBBY_HINTS.map((hint) => hint.id))

    for (const hint of HOBBY_HINTS) {
      const pose = poses.find((item) => item.id === hint.id)
      expect(pose).toBeDefined()
      if (!pose) continue
      const road = pointOnRoad(hint.progress)
      const distance = Math.hypot(pose.x - road.x, pose.z - road.z)
      expect(distance).toBeCloseTo(HINT_OFFSET)
      expect(distance).toBeGreaterThan(1.35)
      expect(distance).toBeLessThan(6)
    }
  })

  it("faces back down the road", () => {
    const poses = hintPoses()
    for (const hint of HOBBY_HINTS) {
      const pose = poses.find((item) => item.id === hint.id)
      expect(pose).toBeDefined()
      if (!pose) continue
      const behind = pointOnRoad(hint.progress - 0.01)
      const ahead = pointOnRoad(hint.progress + 0.01)
      const dx = ahead.x - behind.x
      const dz = ahead.z - behind.z
      const length = Math.hypot(dx, dz)
      const forwardX = Math.sin(pose.yaw)
      const forwardZ = Math.cos(pose.yaw)
      const towardWalker = (forwardX * -dx + forwardZ * -dz) / length
      expect(towardWalker).toBeGreaterThan(0.95)
    }
  })

  it("stands clear of every career stop", () => {
    const stops = stopProgresses().map((progress) => pointOnRoad(progress))
    for (const pose of hintPoses()) {
      for (const stop of stops) {
        expect(Math.hypot(pose.x - stop.x, pose.z - stop.z)).toBeGreaterThan(ARRIVE_DISTANCE)
      }
    }
  })
})
