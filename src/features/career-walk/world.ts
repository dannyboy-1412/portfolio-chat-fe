export const ROAD_LENGTH = 86
export const WORLD_LIMIT_X = 34

export function pointOnRoad(progress: number): { x: number; z: number } {
  const t = Math.min(1, Math.max(0, progress))
  return {
    x: Math.sin(t * Math.PI) * 16,
    z: -6 + t * ROAD_LENGTH,
  }
}
