import { pointOnRoad } from "@/features/career-walk/world"

export const HINT_OFFSET = 3.6

export type HobbyKind = "films" | "football" | "gaming"

export type HobbyHint = {
  id: string
  kind: HobbyKind
  progress: number
  side: -1 | 1
}

export const HOBBY_HINTS: readonly HobbyHint[] = [
  { id: "football", kind: "football", progress: 0.18, side: -1 },
  { id: "films", kind: "films", progress: 0.34, side: 1 },
  { id: "gaming", kind: "gaming", progress: 0.67, side: -1 },
]

export type HintPose = {
  id: string
  kind: HobbyKind
  x: number
  z: number
  yaw: number
}

export function hintPoses(hints: readonly HobbyHint[] = HOBBY_HINTS): HintPose[] {
  return hints.map((hint) => {
    const road = pointOnRoad(hint.progress)
    const behind = pointOnRoad(hint.progress - 0.01)
    const ahead = pointOnRoad(hint.progress + 0.01)
    const dx = ahead.x - behind.x
    const dz = ahead.z - behind.z
    const length = Math.hypot(dx, dz) || 1
    const x = road.x + (-dz / length) * hint.side * HINT_OFFSET
    const z = road.z + (dx / length) * hint.side * HINT_OFFSET
    return {
      id: hint.id,
      kind: hint.kind,
      x,
      z,
      yaw: Math.atan2(-dx, -dz),
    }
  })
}
