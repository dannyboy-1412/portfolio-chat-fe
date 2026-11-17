export const ROAD_LENGTH = 86
export const WORLD_LIMIT_X = 34
export const LANE_LIMIT = 0.45
export const ROAD_PAD = 0.045
export const PATH_HALF = 0.95
export const FLARE_HALF = 2.15

export type RoadPoint = { x: number; z: number }

export type RoadPose = RoadPoint & { yaw: number }

export function pointOnRoad(progress: number): RoadPoint {
  const t = clamp01(progress)
  return {
    x: Math.sin(t * Math.PI) * 16,
    z: -6 + t * ROAD_LENGTH,
  }
}

export function pointAlongRoad(progress: number): RoadPoint {
  if (progress >= 0 && progress <= 1) return pointOnRoad(progress)
  const edge = progress < 0 ? 0 : 1
  const inward = progress < 0 ? 0.012 : 0.988
  const end = pointOnRoad(edge)
  const inner = pointOnRoad(inward)
  const dx = end.x - inner.x
  const dz = end.z - inner.z
  const length = Math.hypot(dx, dz) || 1
  const distance = Math.abs(progress - edge) * ROAD_LENGTH
  return {
    x: end.x + (dx / length) * distance,
    z: end.z + (dz / length) * distance,
  }
}

export function yawAlongRoad(progress: number): number {
  const behind = pointAlongRoad(progress - 0.008)
  const ahead = pointAlongRoad(progress + 0.008)
  return Math.atan2(ahead.x - behind.x, ahead.z - behind.z)
}

export function poseOnRoad(progress: number, lane: number): RoadPose {
  const clamped = clamp01(progress)
  const road = pointOnRoad(clamped)
  const yaw = yawAlongRoad(clamped)
  const side = Math.min(LANE_LIMIT, Math.max(-LANE_LIMIT, lane))
  return {
    x: road.x - Math.cos(yaw) * side,
    z: road.z + Math.sin(yaw) * side,
    yaw,
  }
}

export function advanceProgress(progress: number, distance: number): number {
  const clamped = clamp01(progress)
  if (distance === 0) return clamped
  const direction = Math.sign(distance)
  const ahead = pointOnRoad(clamp01(clamped + direction * 0.01))
  const here = pointOnRoad(clamped)
  const span = Math.hypot(ahead.x - here.x, ahead.z - here.z)
  if (span < 1e-4) return clamped
  return clamp01(clamped + distance / (span / 0.01))
}

export function pathHalfWidth(progress: number, stops: readonly number[]): number {
  let flare = 0
  for (const stop of stops) {
    const distance = Math.abs(progress - stop) * ROAD_LENGTH
    const influence = Math.max(0, 1 - distance / 3.4)
    flare = Math.max(flare, influence * influence)
  }
  return PATH_HALF + (FLARE_HALF - PATH_HALF) * flare
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}
