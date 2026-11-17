import { describe, expect, it } from "vitest"
import {
  advanceProgress,
  LANE_LIMIT,
  pathHalfWidth,
  pointOnRoad,
  poseOnRoad,
} from "@/features/career-walk/world"

describe("road pose", () => {
  it("stands on the road center when the lane is zero", () => {
    const pose = poseOnRoad(0.25, 0)
    const road = pointOnRoad(0.25)
    expect(pose.x).toBeCloseTo(road.x)
    expect(pose.z).toBeCloseTo(road.z)
  })

  it("shifts sideways by the lane and no further than the limit", () => {
    const center = poseOnRoad(0.25, 0)
    const shifted = poseOnRoad(0.25, 0.3)
    const distance = Math.hypot(shifted.x - center.x, shifted.z - center.z)
    expect(distance).toBeCloseTo(0.3)
    const capped = poseOnRoad(0.25, 4)
    const capDistance = Math.hypot(capped.x - center.x, capped.z - center.z)
    expect(capDistance).toBeCloseTo(LANE_LIMIT)
  })

  it("faces the next point on the road", () => {
    const pose = poseOnRoad(0.25, 0)
    const ahead = pointOnRoad(0.27)
    const toward = Math.sin(pose.yaw) * (ahead.x - pose.x) + Math.cos(pose.yaw) * (ahead.z - pose.z)
    expect(toward).toBeGreaterThan(0)
  })

  it("advances along the road and clamps at the ends", () => {
    const next = advanceProgress(0.2, 4)
    expect(next).toBeGreaterThan(0.2)
    expect(next).toBeLessThan(0.3)
    expect(advanceProgress(0, -5)).toBe(0)
    expect(advanceProgress(1, 5)).toBe(1)
  })

  it("flares the path at a stop and keeps the open road narrow", () => {
    const stops = [0, 0.5, 1]
    expect(pathHalfWidth(0.5, stops)).toBeGreaterThan(pathHalfWidth(0.25, stops))
    expect(pathHalfWidth(0.25, stops)).toBeLessThan(1.2)
  })
})
