import { Suspense, useEffect, useMemo, useRef } from "react"
import { Billboard, Text } from "@react-three/drei"
import { Canvas, useFrame } from "@react-three/fiber"
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MathUtils,
  Vector3,
  type GridHelper,
  type Group,
} from "three"
import { chapterForStop } from "@/features/career-walk/chapter"
import { HobbyHints } from "@/features/career-walk/hobby-hints"
import { stopProgresses } from "@/features/career-walk/path"
import { CAREER_STOPS } from "@/features/career-walk/stops"
import { tokenColor } from "@/features/career-walk/token-color"
import { WalkerBody } from "@/features/career-walk/walker"
import { pointOnRoad, ROAD_LENGTH, WORLD_LIMIT_X } from "@/features/career-walk/world"

const ARRIVE_DISTANCE = 4.2
const WALK_SPEED = 7.2
const TURN_SPEED = 2.1

export type WorldPlace = {
  id: string
  title: string
  role: string
  line: string
  x: number
  z: number
}

type CareerSceneProps = {
  started: boolean
  onArrive: (place: WorldPlace | null) => void
}

export function CareerScene({ started, onArrive }: CareerSceneProps) {
  const clear = useMemo(() => tokenColor("--surface-950"), [])

  return (
    <Canvas
      className="h-full w-full"
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false }}
      camera={{ fov: 42, near: 0.1, far: 220, position: [10, 7, 14] }}
      onCreated={({ gl }) => {
        gl.setClearColor(clear)
      }}
    >
      <World started={started} onArrive={onArrive} />
    </Canvas>
  )
}

function World({ started, onArrive }: CareerSceneProps) {
  const places = useMemo(() => placesAlongRoad(), [])
  const floor = useMemo(() => tokenColor("--surface-950"), [])
  const fog = useMemo(() => tokenColor("--surface-950"), [])
  const start = places[0]

  return (
    <>
      <color attach="background" args={[floor]} />
      <fog attach="fog" args={[fog, 14, 52]} />
      <ambientLight intensity={0.62} />
      <directionalLight position={[18, 24, 10]} intensity={1.15} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, ROAD_LENGTH / 2]}>
        <planeGeometry args={[220, 180]} />
        <meshStandardMaterial color={floor} />
      </mesh>
      <GlowGrid />
      <Road />
      <Trees />
      <HobbyHints />
      <Suspense fallback={null}>
        {places.map((place) => (
          <PlaceMarker key={place.id} place={place} />
        ))}
      </Suspense>
      {start ? <Explorer started={started} places={places} origin={start} onArrive={onArrive} /> : null}
    </>
  )
}

function Explorer({
  started,
  places,
  origin,
  onArrive,
}: {
  started: boolean
  places: WorldPlace[]
  origin: WorldPlace
  onArrive: (place: WorldPlace | null) => void
}) {
  const figure = useRef<Group>(null)
  const keys = useRef({ forward: 0, turn: 0 })
  const player = useRef({ x: origin.x, z: origin.z, yaw: facingNext(origin, places[1] ?? origin) })
  const moving = useRef(false)
  const arrived = useRef<string | null>(null)
  const desired = useMemo(() => new Vector3(), [])
  const look = useMemo(() => new Vector3(), [])
  const ahead = useMemo(() => new Vector3(), [])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (!started) return
      if (isField(event.target)) return
      assignKey(keys.current, event.key, true)
      if (isMoveKey(event.key)) event.preventDefault()
    }
    const up = (event: KeyboardEvent) => {
      assignKey(keys.current, event.key, false)
    }
    const blur = () => {
      keys.current.forward = 0
      keys.current.turn = 0
    }
    window.addEventListener("keydown", down)
    window.addEventListener("keyup", up)
    window.addEventListener("blur", blur)
    return () => {
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", blur)
    }
  }, [started])

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05)
    const body = player.current
    const group = figure.current
    if (!group) return

    if (started) {
      body.yaw += keys.current.turn * TURN_SPEED * step
      const distance = keys.current.forward * WALK_SPEED * step
      body.x = MathUtils.clamp(body.x + Math.sin(body.yaw) * distance, -WORLD_LIMIT_X, WORLD_LIMIT_X)
      body.z = MathUtils.clamp(body.z + Math.cos(body.yaw) * distance, -18, ROAD_LENGTH + 12)
      moving.current = keys.current.forward !== 0
    }

    group.position.set(body.x, 0, body.z)
    group.up.set(0, 1, 0)
    ahead.set(body.x + Math.sin(body.yaw), 0, body.z + Math.cos(body.yaw))
    group.lookAt(ahead)

    const camera = state.camera
    if (!started) {
      camera.position.set(origin.x + 4.4, 3.1, origin.z - 5.4)
      camera.lookAt(origin.x, 1.15, origin.z + 1.2)
    } else {
      desired.set(
        body.x - Math.sin(body.yaw) * 6.4,
        3.4,
        body.z - Math.cos(body.yaw) * 6.4,
      )
      camera.position.lerp(desired, 1 - Math.exp(-4.5 * step))
      look.set(body.x, 1.3, body.z)
      camera.lookAt(look)
    }

    const nearest = nearestPlace(places, body.x, body.z)
    const id = nearest?.id ?? null
    if (id === arrived.current) return
    arrived.current = id
    onArrive(nearest)
  })

  return (
    <group ref={figure} scale={1.45}>
      <WalkerBody moving={moving} />
    </group>
  )
}

function GlowGrid() {
  const color = useMemo(() => tokenColor("--glow"), [])
  const grid = useRef<GridHelper>(null)

  useEffect(() => {
    const material = grid.current?.material
    if (!material) return
    const entries = Array.isArray(material) ? material : [material]
    for (const entry of entries) {
      entry.transparent = true
      entry.opacity = 0.28
    }
  }, [])

  return <gridHelper ref={grid} args={[200, 64, color, color]} position={[0, 0.01, ROAD_LENGTH / 2]} />
}

function Road() {
  const glow = useMemo(() => tokenColor("--glow"), [])
  const geometry = useMemo(() => roadGeometry(), [])

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color={glow} side={DoubleSide} transparent opacity={0.9} />
    </mesh>
  )
}

function PlaceMarker({ place }: { place: WorldPlace }) {
  const glow = useMemo(() => tokenColor("--glow"), [])
  const cream = useMemo(() => tokenColor("--cream"), [])
  const post = useMemo(() => tokenColor("--surface-300"), [])

  return (
    <group position={[place.x, 0, place.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[2.15, 2.32, 48]} />
        <meshBasicMaterial color={glow} side={DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[2.15, 40]} />
        <meshBasicMaterial color={glow} transparent opacity={0.16} />
      </mesh>
      <mesh position={[1.7, 1.15, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 2.3, 8]} />
        <meshStandardMaterial color={post} roughness={0.7} />
      </mesh>
      <mesh position={[1.7, 2.35, 0]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial color={glow} />
      </mesh>
      <pointLight position={[1.7, 2.35, 0]} color={glow} intensity={8} distance={9} />
      <Billboard position={[0, 2.85, 0]}>
        <Text fontSize={0.38} color={cream} anchorX="center" anchorY="middle" maxWidth={5.5}>
          {place.title}
        </Text>
      </Billboard>
    </group>
  )
}

function Trees() {
  const leaf = useMemo(() => tokenColor("--surface-400"), [])
  const trunk = useMemo(() => tokenColor("--surface-300"), [])
  const spots = useMemo(() => treeSpots(), [])

  return (
    <>
      {spots.map((spot) => (
        <group key={`${spot[0]}-${spot[2]}`} position={spot}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 0.9, 6]} />
            <meshStandardMaterial color={trunk} />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <coneGeometry args={[0.72, 1.5, 7]} />
            <meshStandardMaterial color={leaf} />
          </mesh>
        </group>
      ))}
    </>
  )
}

function placesAlongRoad(): WorldPlace[] {
  const progresses = stopProgresses(CAREER_STOPS)
  return CAREER_STOPS.map((stop, index) => {
    const chapter = chapterForStop(stop)
    const point = pointOnRoad(progresses[index] ?? 0)
    return {
      id: stop.id,
      title: chapter.label,
      role: chapter.role,
      line: chapter.kind === "work" ? chapter.metric : chapter.summary,
      x: point.x,
      z: point.z,
    }
  })
}

function roadGeometry(): BufferGeometry {
  const samples = Array.from({ length: 48 }, (_, index) => pointOnRoad(index / 47))
  const positions: number[] = []
  const indices: number[] = []
  const half = 1.35

  for (let index = 0; index < samples.length; index += 1) {
    const current = samples[index]
    const previous = samples[Math.max(0, index - 1)]
    const next = samples[Math.min(samples.length - 1, index + 1)]
    if (!current || !previous || !next) continue
    const dx = next.x - previous.x
    const dz = next.z - previous.z
    const length = Math.hypot(dx, dz) || 1
    const px = (-dz / length) * half
    const pz = (dx / length) * half
    positions.push(current.x + px, 0.05, current.z + pz, current.x - px, 0.05, current.z - pz)
  }

  for (let index = 0; index < samples.length - 1; index += 1) {
    const a = index * 2
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  return geometry
}

function treeSpots(): Array<[number, number, number]> {
  const spots: Array<[number, number, number]> = []
  for (let index = 0; index < 16; index += 1) {
    const point = pointOnRoad(index / 15)
    const side = index % 2 === 0 ? 1 : -1
    const offset = 6 + (index % 3) * 1.4
    spots.push([point.x + side * offset, 0, point.z + (index % 4) * 0.6])
  }
  return spots
}

function facingNext(from: WorldPlace, to: WorldPlace): number {
  return Math.atan2(to.x - from.x, to.z - from.z)
}

function nearestPlace(places: readonly WorldPlace[], x: number, z: number): WorldPlace | null {
  let best: WorldPlace | null = null
  let bestDistance = ARRIVE_DISTANCE
  for (const place of places) {
    const distance = Math.hypot(place.x - x, place.z - z)
    if (distance < bestDistance) {
      best = place
      bestDistance = distance
    }
  }
  return best
}

function assignKey(keys: { forward: number; turn: number }, key: string, pressed: boolean) {
  const name = key.toLowerCase()
  if (name === "w" || name === "arrowup") {
    if (pressed) keys.forward = 1
    else if (keys.forward === 1) keys.forward = 0
  }
  if (name === "s" || name === "arrowdown") {
    if (pressed) keys.forward = -1
    else if (keys.forward === -1) keys.forward = 0
  }
  if (name === "a" || name === "arrowleft") {
    if (pressed) keys.turn = 1
    else if (keys.turn === 1) keys.turn = 0
  }
  if (name === "d" || name === "arrowright") {
    if (pressed) keys.turn = -1
    else if (keys.turn === -1) keys.turn = 0
  }
}

function isMoveKey(key: string): boolean {
  const name = key.toLowerCase()
  return name === "w" || name === "a" || name === "s" || name === "d" || name.startsWith("arrow")
}

function isField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable
}
