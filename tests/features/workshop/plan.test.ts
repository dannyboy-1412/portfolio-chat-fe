import { describe, expect, it } from "vitest"
import { SHEET_WIDTH } from "@/features/workshop/sheet"
import {
  approach,
  canStand,
  INFRRD,
  LINE_LENGTH,
  PORTRAIT_FOV,
  SHEET_Z,
  STATIONS,
  stationView,
  LOBBY,
  openRoomById,
  resolveMove,
  ROOMS,
  roomAt,
  routeTo,
  stationAt,
  type Point,
  VIEWING_DISTANCE,
} from "@/features/workshop/plan"

function walk(from: Point, to: Point): Point {
  let at = from
  for (const target of routeTo(from, to)) {
    for (let step = 0; step < 2000; step += 1) {
      const dx = target.x - at.x
      const dz = target.z - at.z
      const distance = Math.hypot(dx, dz)
      if (distance < 0.05) break
      const stride = Math.min(0.05, distance)
      at = resolveMove(at, {
        x: at.x + (dx / distance) * stride,
        z: at.z + (dz / distance) * stride,
      })
    }
  }
  return at
}

describe("workshop plan", () => {
  it("starts every open room on standable floor inside that room", () => {
    for (const room of [LOBBY, INFRRD]) {
      expect(canStand(room.view)).toBe(true)
      expect(roomAt(room.view).id).toBe(room.id)
    }
  })

  it("walks from a lobby corner to the exhibit and back through the doorway", () => {
    const there = walk({ x: 5, z: 4 }, INFRRD.view)
    expect(there.x).toBeCloseTo(INFRRD.view.x, 1)
    expect(there.z).toBeCloseTo(INFRRD.view.z, 1)
    const back = walk({ x: -5, z: -12 }, LOBBY.view)
    expect(back.z).toBeCloseTo(LOBBY.view.z, 1)
  })

  it("stops at walls and slides along them", () => {
    const from = { x: 5.6, z: 0 }
    expect(resolveMove(from, { x: 5.8, z: 0.2 })).toEqual({ x: 5.6, z: 0.2 })
    expect(resolveMove({ x: 5.65, z: 4.65 }, { x: 6, z: 5 })).toEqual({ x: 5.65, z: 4.65 })
  })

  it("keeps people out of the console and the hanging sheet", () => {
    expect(canStand({ x: 0, z: -13.2 })).toBe(false)
    expect(canStand({ x: 0, z: -18.5 })).toBe(false)
  })

  it("offers the document controls where the room view opens", () => {
    expect(stationAt(INFRRD.view)).toBe("document")
    expect(stationAt(LOBBY.view)).toBeNull()
  })

  it("offers each exhibit only while a visitor faces it", () => {
    const facing = (yaw: number) => stationAt({ x: -1.5, z: -10.4, yaw, pitch: 0 })
    expect(facing(0)).toBe("document")
    expect(facing(Math.PI / 2)).toBe("dociq")
    expect(facing(Math.PI)).toBeNull()
    expect(facing(-Math.PI / 2)).toBeNull()
  })

  it("gives every station a standable spot that faces it", () => {
    for (const station of STATIONS) {
      expect(canStand(station.view)).toBe(true)
      expect(stationAt(station.view)).toBe(station.id)
    }
  })

  it("fits both exhibits across a narrow phone from their viewing spots", () => {
    const narrowPhone = 360 / 800
    const across = (distance: number) =>
      2 * distance * Math.tan((PORTRAIT_FOV / 2) * (Math.PI / 180)) * narrowPhone
    const line = stationView("dociq")
    const page = stationView("document")
    if (!line || !page) throw new Error("Missing station")
    expect(across(line.x - INFRRD.rect.minX - 0.4)).toBeGreaterThan(LINE_LENGTH)
    expect(across(page.z - SHEET_Z - 0.7)).toBeGreaterThan(SHEET_WIDTH)
  })

  it("offers contact links once a visitor turns to the contact wall", () => {
    expect(stationAt({ ...LOBBY.view, yaw: Math.PI })).toBe("contact")
    expect(stationAt({ ...LOBBY.view, yaw: -Math.PI })).toBe("contact")
  })

  it("walks up to a tapped object without touching it", () => {
    const stop = approach({ x: 0, z: 0 }, { x: 0, z: -10 })
    expect(stop.x).toBeCloseTo(0)
    expect(stop.z).toBeCloseTo(-10 + VIEWING_DISTANCE)
    expect(approach({ x: 1, z: 1 }, { x: 1, z: 0 })).toEqual({ x: 1, z: 1 })
  })

  it("only jumps to rooms that are built", () => {
    expect(openRoomById("infrrd")?.id).toBe("infrrd")
    expect(openRoomById("mesha")).toBeNull()
    expect(openRoomById(null)).toBeNull()
  })

  it("lays rooms out without overlaps", () => {
    ROOMS.forEach((a, i) => {
      ROOMS.slice(i + 1).forEach((b) => {
        const apart =
          a.rect.maxX <= b.rect.minX ||
          b.rect.maxX <= a.rect.minX ||
          a.rect.maxZ <= b.rect.minZ ||
          b.rect.maxZ <= a.rect.minZ
        expect(apart, `${a.id} and ${b.id}`).toBe(true)
      })
    })
  })
})
