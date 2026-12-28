import { useEffect, useMemo, useRef, type RefObject } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import {
  MathUtils,
  Raycaster,
  Vector2,
  type Mesh,
  type Object3D,
  type PerspectiveCamera,
} from "three"
import { isExhibitAction, type ExhibitAction } from "@/features/workshop/exhibits"
import {
  approach,
  EYE_HEIGHT,
  LANDSCAPE_FOV,
  PORTRAIT_FOV,
  resolveMove,
  roomAt,
  routeTo,
  stationAt,
  stationView,
  type OpenRoom,
  type Point,
  type Pose,
  type StationId,
} from "@/features/workshop/plan"
import { tokenColor } from "@/features/workshop/token-color"

const WALK_SPEED = 3.1
const RUN_SPEED = 5.2
const TURN_SPEED = 1.9
const MOUSE_LOOK = 0.0021
const DRAG_LOOK = 0.0046
const MAX_PITCH = 1.2
const REACH = 5
const TAP_PIXELS = 9
const TAP_MS = 450
const STUCK_SECONDS = 0.35
const LEARNED_METRES = 1.5
const GAZE_SPEED = 3.2
const CENTER = new Vector2(0, 0)

export type MouseLook = "free" | "locked" | "refused"
export type Whereabouts = { room: OpenRoom["id"]; station: StationId | null }

type PlayerProps = {
  poseRef: RefObject<Pose>
  active: boolean
  onWhereabouts: (whereabouts: Whereabouts) => void
  onAction: (action: ExhibitAction) => void
  onMouseLook: (state: MouseLook) => void
  onWalked: () => void
}

type Keys = { forward: number; strafe: number; turn: number; run: boolean }

export function Player({ poseRef, active, onWhereabouts, onAction, onMouseLook, onWalked }: PlayerProps) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const canvas = useThree((state) => state.gl.domElement)
  const scene = useThree((state) => state.scene)
  const size = useThree((state) => state.size)
  const marker = useRef<Mesh>(null)
  const held = useRef(new Set<string>())
  const route = useRef<Point[]>([])
  const gaze = useRef<Pose | null>(null)
  const stuck = useRef(0)
  const speed = useRef(0)
  const stride = useRef(0)
  const walked = useRef(false)
  const last = useRef<Whereabouts | null>(null)
  const raycaster = useMemo(() => new Raycaster(), [])
  const markerColor = useMemo(() => tokenColor("stamp"), [])

  useEffect(() => {
    camera.fov = size.width < size.height ? PORTRAIT_FOV : LANDSCAPE_FOV
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])

  useEffect(() => {
    if (active) return
    held.current.clear()
    route.current = []
    gaze.current = null
  }, [active])

  useEffect(() => {
    if (!active) return
    const keys = held.current
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (!MOVE_KEYS.has(event.code)) return
      keys.add(event.code)
      route.current = []
      gaze.current = null
      event.preventDefault()
    }
    const up = (event: KeyboardEvent) => keys.delete(event.code)
    const release = () => keys.clear()
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    window.addEventListener("blur", release)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", release)
      keys.clear()
    }
  }, [active])

  useEffect(() => {
    if (!active) return
    let press: { id: number; x: number; y: number; at: number; moved: boolean } | null = null
    let lockRefused = false

    const look = (dx: number, dy: number, sensitivity: number) => {
      gaze.current = null
      const pose = poseRef.current
      pose.yaw += dx * sensitivity
      pose.pitch = MathUtils.clamp(pose.pitch + dy * sensitivity, -MAX_PITCH, MAX_PITCH)
    }
    const locked = () => document.pointerLockElement === canvas

    const interact = (at: Vector2, walk: boolean) => {
      raycaster.setFromCamera(at, camera)
      const hit = raycaster.intersectObjects(scene.children, true).find((item) => isSolid(item.object))
      if (!hit) return
      const action: unknown = hit.object.userData.action
      if (isExhibitAction(action) && hit.distance <= REACH) {
        onAction(action)
        return
      }
      if (!walk) return
      const pose = poseRef.current
      const view = stationView(stationOf(hit.object))
      gaze.current = view
      stuck.current = 0
      if (view) {
        route.current = routeTo(pose, { x: view.x, z: view.z })
        return
      }
      const onFloor = hit.object.userData.floor === true
      route.current = routeTo(
        pose,
        onFloor ? { x: hit.point.x, z: hit.point.z } : approach(pose, hit.point),
      )
    }

    const refuseLock = () => {
      lockRefused = true
      onMouseLook("refused")
    }
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      if (locked()) {
        interact(CENTER, false)
        return
      }
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, at: event.timeStamp, moved: false }
      canvas.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (locked()) {
        look(-event.movementX, -event.movementY, MOUSE_LOOK)
        return
      }
      if (!press || press.id !== event.pointerId) return
      const dx = event.clientX - press.x
      const dy = event.clientY - press.y
      if (!press.moved && Math.hypot(dx, dy) < TAP_PIXELS) return
      press = { ...press, x: event.clientX, y: event.clientY, moved: true }
      look(dx, dy, DRAG_LOOK)
    }
    const up = (event: PointerEvent) => {
      if (!press || press.id !== event.pointerId) return
      const tapped = !press.moved && event.timeStamp - press.at < TAP_MS
      press = null
      if (!tapped) return
      if (event.pointerType === "mouse" && !lockRefused) {
        lockPointer(canvas, refuseLock)
        return
      }
      const bounds = canvas.getBoundingClientRect()
      interact(
        new Vector2(
          ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
          -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
        ),
        true,
      )
    }
    const cancel = () => {
      press = null
    }
    const lockChange = () => onMouseLook(locked() ? "locked" : "free")

    canvas.addEventListener("pointerdown", down)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerup", up)
    canvas.addEventListener("pointercancel", cancel)
    document.addEventListener("pointerlockchange", lockChange)
    document.addEventListener("pointerlockerror", refuseLock)
    return () => {
      canvas.removeEventListener("pointerdown", down)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerup", up)
      canvas.removeEventListener("pointercancel", cancel)
      document.removeEventListener("pointerlockchange", lockChange)
      document.removeEventListener("pointerlockerror", refuseLock)
      if (locked()) document.exitPointerLock()
      onMouseLook("free")
    }
  }, [active, camera, canvas, onAction, onMouseLook, poseRef, raycaster, scene])

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05)
    const pose = poseRef.current
    const keys = readKeys(held.current)
    pose.yaw -= keys.turn * TURN_SPEED * step

    if (gaze.current) {
      const turn = shortestTurn(pose.yaw, gaze.current.yaw)
      const tilt = gaze.current.pitch - pose.pitch
      const share = 1 - Math.exp(-GAZE_SPEED * step)
      pose.yaw += turn * share
      pose.pitch += tilt * share
      if (Math.abs(turn) + Math.abs(tilt) < 0.002) gaze.current = null
    }

    const heading = keys.forward !== 0 || keys.strafe !== 0 ? keyHeading(pose.yaw, keys) : null
    const target = route.current[0]
    const wanted = heading || target ? (keys.run ? RUN_SPEED : WALK_SPEED) : 0
    speed.current = MathUtils.damp(speed.current, wanted, 11, step)

    if (heading) {
      const next = resolveMove(pose, {
        x: pose.x + heading.x * speed.current * step,
        z: pose.z + heading.z * speed.current * step,
      })
      stride.current += Math.hypot(next.x - pose.x, next.z - pose.z)
      pose.x = next.x
      pose.z = next.z
    } else if (target) {
      const dx = target.x - pose.x
      const dz = target.z - pose.z
      const distance = Math.hypot(dx, dz)
      if (distance < 0.12) {
        route.current.shift()
      } else {
        const length = Math.min(distance, speed.current * step)
        const next = resolveMove(pose, {
          x: pose.x + (dx / distance) * length,
          z: pose.z + (dz / distance) * length,
        })
        const covered = Math.hypot(next.x - pose.x, next.z - pose.z)
        stride.current += covered
        pose.x = next.x
        pose.z = next.z
        stuck.current = covered < length * 0.2 ? stuck.current + step : 0
        if (stuck.current > STUCK_SECONDS) route.current = []
      }
    }

    if (!walked.current && stride.current > LEARNED_METRES) {
      walked.current = true
      onWalked()
    }

    const bob = Math.sin(stride.current * 4.4) * 0.018 * (speed.current / WALK_SPEED)
    camera.position.set(pose.x, EYE_HEIGHT + bob, pose.z)
    camera.rotation.set(pose.pitch, pose.yaw, 0, "YXZ")

    const end = route.current[route.current.length - 1]
    if (marker.current) {
      marker.current.visible = Boolean(end)
      if (end) marker.current.position.set(end.x, 0.02, end.z)
    }

    const room = roomAt(pose).id
    const station = stationAt(pose)
    if (last.current?.room === room && last.current.station === station) return
    last.current = { room, station }
    onWhereabouts(last.current)
  })

  return (
    <mesh ref={marker} rotation={[-Math.PI / 2, 0, 0]} visible={false} userData={{ ghost: true }}>
      <ringGeometry args={[0.2, 0.26, 32]} />
      <meshBasicMaterial color={markerColor} />
    </mesh>
  )
}

const MOVE_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
])

function readKeys(held: ReadonlySet<string>): Keys {
  const on = (...codes: string[]) => (codes.some((code) => held.has(code)) ? 1 : 0)
  return {
    forward: on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown"),
    strafe: on("KeyD") - on("KeyA"),
    turn: on("ArrowRight") - on("ArrowLeft"),
    run: on("ShiftLeft", "ShiftRight") === 1,
  }
}

function keyHeading(yaw: number, keys: Keys): Point {
  const x = -Math.sin(yaw) * keys.forward + Math.cos(yaw) * keys.strafe
  const z = -Math.cos(yaw) * keys.forward - Math.sin(yaw) * keys.strafe
  const length = Math.hypot(x, z) || 1
  return { x: x / length, z: z / length }
}

function shortestTurn(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}

function stationOf(object: Object3D): unknown {
  for (let at: Object3D | null = object; at; at = at.parent) {
    if (at.userData.station !== undefined) return at.userData.station
  }
  return null
}

function isSolid(object: Object3D): boolean {
  return object.visible && object.userData.ghost !== true
}

function lockPointer(canvas: HTMLCanvasElement, onRefused: () => void): void {
  if (!("requestPointerLock" in canvas)) {
    onRefused()
    return
  }
  const pending: unknown = canvas.requestPointerLock()
  if (pending instanceof Promise) pending.catch(onRefused)
}
