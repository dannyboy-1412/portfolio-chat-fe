export type Rect = { minX: number; maxX: number; minZ: number; maxZ: number }
export type Point = { x: number; z: number }
export type Pose = Point & { yaw: number; pitch: number }

type RoomBase = { id: RoomId; name: string; period: string; rect: Rect }
export type OpenRoom = RoomBase & { status: "open"; height: number; view: Pose }
export type PlannedRoom = RoomBase & { status: "planned" }
export type Room = OpenRoom | PlannedRoom

export type RoomId = "lobby" | "infrrd" | "mesha" | "propellyr" | "early" | "courtyard"
export type StationId = "contact" | "document" | "dociq"
export type Station = Point & { id: StationId; radius: number; view: Pose }

export const EYE_HEIGHT = 1.62
export const LANDSCAPE_FOV = 58
export const PORTRAIT_FOV = 78
export const BODY_RADIUS = 0.35
export const VIEWING_DISTANCE = 3.4
const MIN_FACING = 0.4

export const LOBBY: OpenRoom = {
  id: "lobby",
  name: "Lobby",
  period: "Now",
  status: "open",
  height: 5.2,
  rect: { minX: -6, maxX: 6, minZ: -5, maxZ: 5 },
  view: { x: 0, z: 3.4, yaw: 0, pitch: 0.05 },
}

export const INFRRD: OpenRoom = {
  id: "infrrd",
  name: "INFRRD",
  period: "2025 – 2026",
  status: "open",
  height: 7,
  rect: { minX: -7, maxX: 7, minZ: -20, maxZ: -5.6 },
  view: { x: 0, z: -10.4, yaw: 0, pitch: 0.12 },
}

export const ROOMS: readonly Room[] = [
  LOBBY,
  INFRRD,
  {
    id: "mesha",
    name: "Mesha",
    period: "2024 – 2025",
    status: "planned",
    rect: { minX: 7.6, maxX: 20, minZ: -20, maxZ: -8 },
  },
  {
    id: "propellyr",
    name: "Propellyr",
    period: "2022 – 2024",
    status: "planned",
    rect: { minX: 7.6, maxX: 20, minZ: -7.4, maxZ: 4.4 },
  },
  {
    id: "early",
    name: "Wipro and VIT",
    period: "2017 – 2022",
    status: "planned",
    rect: { minX: 7.6, maxX: 20, minZ: 5, maxZ: 8.6 },
  },
  {
    id: "courtyard",
    name: "Courtyard",
    period: "Personal work",
    status: "planned",
    rect: { minX: -6, maxX: 7, minZ: 5.6, maxZ: 14 },
  },
]

export const DOORWAY = { minX: -1.4, maxX: 1.4, minZ: INFRRD.rect.maxZ, maxZ: LOBBY.rect.minZ, height: 2.9 }

export const BENCH: Rect = { minX: -5.6, maxX: -4.9, minZ: -1.6, maxZ: 2.6 }
export const CONSOLE: Rect = { minX: -0.78, maxX: 0.78, minZ: -13.6, maxZ: -12.9 }
export const SHEET_Z = -18.7
export const LINE_Z = -10.4
export const LINE_LENGTH = 2.9
export const DOCIQ_CONSOLE: Rect = { minX: -4.6, maxX: -3.95, minZ: LINE_Z - 0.42, maxZ: LINE_Z + 0.42 }
const LINE_FOOTPRINT: Rect = {
  minX: INFRRD.rect.minX,
  maxX: INFRRD.rect.minX + 0.5,
  minZ: LINE_Z - LINE_LENGTH / 2,
  maxZ: LINE_Z + LINE_LENGTH / 2,
}
const SHEET_FOOTPRINT: Rect = { minX: -2.7, maxX: 2.7, minZ: SHEET_Z - 0.2, maxZ: SHEET_Z + 0.8 }

const OBSTACLES: readonly Rect[] = [
  BENCH,
  CONSOLE,
  SHEET_FOOTPRINT,
  DOCIQ_CONSOLE,
  LINE_FOOTPRINT,
]

const WALKABLE: readonly Rect[] = [
  grow(LOBBY.rect, -BODY_RADIUS),
  grow(INFRRD.rect, -BODY_RADIUS),
  {
    minX: DOORWAY.minX + BODY_RADIUS,
    maxX: DOORWAY.maxX - BODY_RADIUS,
    minZ: DOORWAY.minZ - BODY_RADIUS,
    maxZ: DOORWAY.maxZ + BODY_RADIUS,
  },
]

export const STATIONS: readonly Station[] = [
  { id: "contact", x: 0, z: 5, radius: 2.8, view: { ...LOBBY.view, yaw: Math.PI } },
  { id: "document", x: 0, z: -12, radius: 3.8, view: INFRRD.view },
  {
    id: "dociq",
    x: -4,
    z: LINE_Z,
    radius: 5.4,
    view: { x: -1.5, z: LINE_Z, yaw: Math.PI / 2, pitch: 0.25 },
  },
]

export function canStand(point: Point): boolean {
  return (
    WALKABLE.some((rect) => contains(rect, point)) &&
    !OBSTACLES.some((rect) => contains(grow(rect, BODY_RADIUS), point))
  )
}

export function resolveMove(from: Point, to: Point): Point {
  if (canStand(to)) return to
  const alongX = { x: to.x, z: from.z }
  if (canStand(alongX)) return alongX
  const alongZ = { x: from.x, z: to.z }
  if (canStand(alongZ)) return alongZ
  return from
}

export function roomAt(point: Point): OpenRoom {
  return point.z < (DOORWAY.minZ + DOORWAY.maxZ) / 2 ? INFRRD : LOBBY
}

export function routeTo(from: Point, to: Point): Point[] {
  if (roomAt(from).id === roomAt(to).id) return [to]
  const lobbySide = { x: 0, z: DOORWAY.maxZ + 0.6 }
  const infrrdSide = { x: 0, z: DOORWAY.minZ - 0.6 }
  return roomAt(from).id === "lobby" ? [lobbySide, infrrdSide, to] : [infrrdSide, lobbySide, to]
}

export function approach(from: Point, thing: Point): Point {
  const distance = Math.hypot(thing.x - from.x, thing.z - from.z)
  if (distance <= VIEWING_DISTANCE) return { x: from.x, z: from.z }
  const share = (distance - VIEWING_DISTANCE) / distance
  return { x: from.x + (thing.x - from.x) * share, z: from.z + (thing.z - from.z) * share }
}

export function stationAt(pose: Pose): StationId | null {
  let best: { id: StationId; facing: number } | null = null
  for (const station of STATIONS) {
    if (Math.hypot(station.x - pose.x, station.z - pose.z) > station.radius) continue
    const facing = Math.cos(pose.yaw - station.view.yaw)
    if (facing > MIN_FACING && facing > (best?.facing ?? 0)) best = { id: station.id, facing }
  }
  return best?.id ?? null
}

export function stationView(id: unknown): Pose | null {
  return STATIONS.find((station) => station.id === id)?.view ?? null
}

export function rectCenter(rect: Rect): Point {
  return { x: (rect.minX + rect.maxX) / 2, z: (rect.minZ + rect.maxZ) / 2 }
}

export function openRoomById(id: string | null | undefined): OpenRoom | null {
  const room = ROOMS.find((item) => item.id === id)
  return room?.status === "open" ? room : null
}

function contains(rect: Rect, point: Point): boolean {
  return (
    point.x >= rect.minX && point.x <= rect.maxX && point.z >= rect.minZ && point.z <= rect.maxZ
  )
}

function grow(rect: Rect, by: number): Rect {
  return {
    minX: rect.minX - by,
    maxX: rect.maxX + by,
    minZ: rect.minZ - by,
    maxZ: rect.maxZ + by,
  }
}
