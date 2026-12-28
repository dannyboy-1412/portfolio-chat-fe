import { BufferAttribute, BufferGeometry } from "three"

export type Opening = { u0: number; u1: number; v0: number; v1: number }

const CORNER_STEPS = [0.08, 0.2, 0.4, 0.75, 1.2]
const CORNER_DARKNESS = 0.34
const CORNER_REACH = 0.55

export function panelGeometry(
  width: number,
  height: number,
  openings: readonly Opening[] = [],
): BufferGeometry {
  const us = breakpoints(width, openings.flatMap((hole) => [hole.u0, hole.u1]))
  const vs = breakpoints(height, openings.flatMap((hole) => [hole.v0, hole.v1]))
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []

  for (const v of vs) {
    for (const u of us) {
      positions.push(u, v, 0)
      normals.push(0, 0, 1)
      uvs.push(u, v)
      const shade = cornerShade(u, width) * cornerShade(v, height)
      colors.push(shade, shade, shade)
    }
  }

  for (let j = 0; j < vs.length - 1; j += 1) {
    for (let i = 0; i < us.length - 1; i += 1) {
      const u = (us[i] + us[i + 1]) / 2
      const v = (vs[j] + vs[j + 1]) / 2
      if (openings.some((hole) => u > hole.u0 && u < hole.u1 && v > hole.v0 && v < hole.v1)) {
        continue
      }
      const a = j * us.length + i
      const b = a + 1
      const c = a + us.length
      indices.push(a, b, c + 1, a, c + 1, c)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2))
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3))
  geometry.setIndex(indices)
  return geometry
}

function breakpoints(length: number, extra: readonly number[]): number[] {
  const near = CORNER_STEPS.filter((step) => step < length / 2)
  const all = [0, length, ...near, ...near.map((step) => length - step), ...extra]
  return [...new Set(all.map((value) => Number(value.toFixed(4))))].sort((a, b) => a - b)
}

function cornerShade(at: number, length: number): number {
  const distance = Math.min(at, length - at)
  return 1 - CORNER_DARKNESS * Math.exp(-distance / CORNER_REACH)
}
