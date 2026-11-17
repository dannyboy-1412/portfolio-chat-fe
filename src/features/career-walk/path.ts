import {
  CAREER_STOPS,
  MIN_STOP_GAP,
  PATH_YEAR_END,
  PATH_YEAR_START,
  type CareerStop,
  type Vec3,
} from "@/features/career-walk/stops"

const YEAR_SPAN = PATH_YEAR_END - PATH_YEAR_START

export function progressForYears(years: readonly number[]): number[] {
  if (years.length === 0) return []
  if (years.length === 1) return [0]

  const raw = years.map((year) => (year - PATH_YEAR_START) / YEAR_SPAN)
  const first = raw[0] ?? 0
  const last = raw[raw.length - 1] ?? first
  const width = last - first
  const fitted =
    width === 0 ? raw.map(() => 0) : raw.map((value) => (value - first) / width)

  const spaced = [...fitted]
  for (let index = 1; index < spaced.length; index += 1) {
    const previous = spaced[index - 1] ?? 0
    const current = spaced[index] ?? previous
    spaced[index] = Math.max(current, previous + MIN_STOP_GAP)
  }

  const end = spaced[spaced.length - 1] ?? 0
  if (end <= 1) return spaced

  const gapCount = spaced.length - 1
  if (gapCount * MIN_STOP_GAP > 1) {
    return spaced.map((_, index) => index / gapCount)
  }

  spaced[spaced.length - 1] = 1
  for (let index = spaced.length - 2; index >= 0; index -= 1) {
    const next = spaced[index + 1] ?? 1
    const current = spaced[index] ?? next
    spaced[index] = Math.min(current, next - MIN_STOP_GAP)
  }
  return spaced
}

export function stopProgresses(
  stops: readonly CareerStop[] = CAREER_STOPS,
): number[] {
  if (stops.length <= 1) return stops.map(() => 0)
  const last = stops.length - 1
  return stops.map((_, index) => index / last)
}

export function progressForStopId(id: string | null | undefined): number | null {
  if (!id) return null
  const index = CAREER_STOPS.findIndex((stop) => stop.id === id)
  if (index < 0) return null
  return stopProgresses()[index] ?? null
}

export function nearestStopIndex(
  progresses: readonly number[],
  progress: number,
): number {
  let bestIndex = 0
  let bestDistance = Number.POSITIVE_INFINITY
  for (let index = 0; index < progresses.length; index += 1) {
    const stopProgress = progresses[index] ?? 0
    const distance = Math.abs(stopProgress - progress)
    if (distance < bestDistance) {
      bestIndex = index
      bestDistance = distance
    }
  }
  return bestIndex
}

export function pointOnPath(stops: readonly CareerStop[], progress: number): Vec3 {
  if (stops.length === 0) return [0, 0, 1]
  const anchors = stops.map((stop) => normalize(stop.anchor))
  if (stops.length === 1) return anchors[0] ?? [0, 0, 1]

  const progresses = stopProgresses(stops)
  const clamped = clamp01(progress)
  const segment = segmentIndex(progresses, clamped)
  const local = localProgress(progresses, segment, clamped)
  const p0 = anchors[Math.max(0, segment - 1)] ?? anchors[segment]
  const p1 = anchors[segment]
  const p2 = anchors[Math.min(anchors.length - 1, segment + 1)]
  const p3 = anchors[Math.min(anchors.length - 1, segment + 2)]
  if (!p0 || !p1 || !p2 || !p3) return anchors[0] ?? [0, 0, 1]
  return normalize(catmull(p0, p1, p2, p3, local))
}

export function tangentOnPath(stops: readonly CareerStop[], progress: number): Vec3 {
  const behind = pointOnPath(stops, clamp01(progress - 0.002))
  const ahead = pointOnPath(stops, clamp01(progress + 0.002))
  return normalize([
    ahead[0] - behind[0],
    ahead[1] - behind[1],
    ahead[2] - behind[2],
  ])
}

function segmentIndex(progresses: readonly number[], progress: number): number {
  for (let index = 0; index < progresses.length - 1; index += 1) {
    const next = progresses[index + 1] ?? 1
    if (progress < next) return index
  }
  return Math.max(0, progresses.length - 2)
}

function localProgress(
  progresses: readonly number[],
  segment: number,
  progress: number,
): number {
  const start = progresses[segment] ?? 0
  const end = progresses[segment + 1] ?? start
  if (end === start) return 0
  return clamp01((progress - start) / (end - start))
}

function catmull(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Vec3 {
  const t2 = t * t
  const t3 = t2 * t
  return [
    catmullAxis(p0[0], p1[0], p2[0], p3[0], t, t2, t3),
    catmullAxis(p0[1], p1[1], p2[1], p3[1], t, t2, t3),
    catmullAxis(p0[2], p1[2], p2[2], p3[2], t, t2, t3),
  ]
}

function catmullAxis(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number,
  t2: number,
  t3: number,
): number {
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  )
}

function normalize(vector: Vec3): Vec3 {
  const length = Math.hypot(vector[0], vector[1], vector[2]) || 1
  return [vector[0] / length, vector[1] / length, vector[2] / length]
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}
