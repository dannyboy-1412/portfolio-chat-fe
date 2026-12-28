import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { DoubleSide, type CanvasTexture, type DirectionalLight } from "three"
import { panelGeometry, type Opening } from "@/features/workshop/panel-geometry"
import { DOORWAY, INFRRD, LOBBY, type OpenRoom } from "@/features/workshop/plan"
import { aimLight } from "@/features/workshop/aim-light"
import { concreteTexture, oakTexture, viewTexture } from "@/features/workshop/textures"
import { tokenColor, type Token } from "@/features/workshop/token-color"

type WindowSpec = { x: number; minZ: number; maxZ: number; bottom: number; top: number; panes: number; rail: boolean }

const LOBBY_WINDOW: WindowSpec = {
  x: LOBBY.rect.minX,
  minZ: -2.6,
  maxZ: 3.4,
  bottom: 0.75,
  top: 4.3,
  panes: 4,
  rail: true,
}

const CLERESTORY: WindowSpec = {
  x: INFRRD.rect.minX,
  minZ: -14.8,
  maxZ: -7,
  bottom: 5.55,
  top: 6.6,
  panes: 6,
  rail: false,
}

type PanelProps = {
  position: [number, number, number]
  rotation?: [number, number, number]
  size: [number, number]
  openings?: readonly Opening[]
  color?: Token
  map?: CanvasTexture
  floor?: boolean
}

const CASTER_MARGIN = 0.4
const CASTER_OFFSET = 0.12

function OutsideWall({ position, rotation, size, openings = NO_OPENINGS, ...panel }: PanelProps) {
  const [width, height] = size
  const caster = useMemo(
    () =>
      panelGeometry(
        width + CASTER_MARGIN * 2,
        height + CASTER_MARGIN * 2,
        openings.map((hole) => ({
          u0: hole.u0 + CASTER_MARGIN,
          u1: hole.u1 + CASTER_MARGIN,
          v0: hole.v0 + CASTER_MARGIN,
          v1: hole.v1 + CASTER_MARGIN,
        })),
      ),
    [width, height, openings],
  )
  useEffect(() => () => caster.dispose(), [caster])

  return (
    <group position={position} rotation={rotation}>
      <Panel position={[0, 0, 0]} size={size} openings={openings} {...panel} />
      <mesh
        geometry={caster}
        position={[-CASTER_MARGIN, -CASTER_MARGIN, -CASTER_OFFSET]}
        castShadow
        userData={{ ghost: true }}
      >
        <meshBasicMaterial colorWrite={false} depthWrite={false} shadowSide={DoubleSide} />
      </mesh>
    </group>
  )
}

const NO_OPENINGS: readonly Opening[] = []

function Panel({ position, rotation, size, openings = NO_OPENINGS, color, map, floor = false }: PanelProps) {
  const [width, height] = size
  const geometry = useMemo(
    () => panelGeometry(width, height, openings),
    [width, height, openings],
  )
  const tint = useMemo(() => (color ? tokenColor(color) : undefined), [color])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      castShadow={!floor}
      receiveShadow
      userData={{ floor }}
    >
      <meshStandardMaterial
        vertexColors
        color={tint}
        map={map ?? null}
        roughness={floor ? 0.55 : 0.94}
        shadowSide={DoubleSide}
      />
    </mesh>
  )
}

const LOBBY_NORTH_DOOR: readonly Opening[] = [
  {
    u0: DOORWAY.minX - LOBBY.rect.minX,
    u1: DOORWAY.maxX - LOBBY.rect.minX,
    v0: 0,
    v1: DOORWAY.height,
  },
]

const INFRRD_SOUTH_DOOR: readonly Opening[] = [
  {
    u0: INFRRD.rect.maxX - DOORWAY.maxX,
    u1: INFRRD.rect.maxX - DOORWAY.minX,
    v0: 0,
    v1: DOORWAY.height,
  },
]

const LOBBY_WEST_WINDOW = [windowOpening(LOBBY, LOBBY_WINDOW)]
const INFRRD_CLERESTORY = [windowOpening(INFRRD, CLERESTORY)]

function windowOpening(room: OpenRoom, spec: WindowSpec): Opening {
  return {
    u0: room.rect.maxZ - spec.maxZ,
    u1: room.rect.maxZ - spec.minZ,
    v0: spec.bottom,
    v1: spec.top,
  }
}

type ShellProps = {
  room: OpenRoom
  floorMap: CanvasTexture
  walls: Record<"north" | "south" | "east" | "west", Token>
  openings: Partial<Record<"north" | "south" | "east" | "west", readonly Opening[]>>
}

function RoomShell({ room, floorMap, walls, openings }: ShellProps) {
  const { minX, maxX, minZ, maxZ } = room.rect
  const width = maxX - minX
  const depth = maxZ - minZ
  const half = Math.PI / 2
  return (
    <group>
      <Panel position={[minX, 0, maxZ]} rotation={[-half, 0, 0]} size={[width, depth]} map={floorMap} floor />
      <OutsideWall position={[minX, room.height, minZ]} rotation={[half, 0, 0]} size={[width, depth]} color="ceiling" />
      <OutsideWall position={[minX, 0, minZ]} size={[width, room.height]} color={walls.north} openings={openings.north} />
      <OutsideWall position={[maxX, 0, maxZ]} rotation={[0, Math.PI, 0]} size={[width, room.height]} color={walls.south} openings={openings.south} />
      <OutsideWall position={[minX, 0, maxZ]} rotation={[0, half, 0]} size={[depth, room.height]} color={walls.west} openings={openings.west} />
      <OutsideWall position={[maxX, 0, minZ]} rotation={[0, -half, 0]} size={[depth, room.height]} color={walls.east} openings={openings.east} />
    </group>
  )
}

function Doorway({ floorMap }: { floorMap: CanvasTexture }) {
  const { minX, maxX, minZ, maxZ, height } = DOORWAY
  const width = maxX - minX
  const depth = maxZ - minZ
  const half = Math.PI / 2
  return (
    <group>
      <Panel position={[minX, 0, maxZ]} rotation={[-half, 0, 0]} size={[width, depth]} map={floorMap} floor />
      <Panel position={[minX, height, minZ]} rotation={[half, 0, 0]} size={[width, depth]} color="stamp" />
      <Panel position={[minX, 0, maxZ]} rotation={[0, half, 0]} size={[depth, height]} color="stamp" />
      <Panel position={[maxX, 0, minZ]} rotation={[0, -half, 0]} size={[depth, height]} color="stamp" />
    </group>
  )
}

function WallWindow({ spec }: { spec: WindowSpec }) {
  const steel = useMemo(() => tokenColor("steel"), [])
  const plaster = useMemo(() => tokenColor("plaster"), [])
  const { x, minZ, maxZ, bottom, top, panes, rail } = spec
  const width = maxZ - minZ
  const height = top - bottom
  const middleZ = (minZ + maxZ) / 2
  const middleY = (bottom + top) / 2
  const uprights = Array.from({ length: panes + 1 }, (_, index) => minZ + (width * index) / panes)
  const rails = rail ? [bottom, bottom + height * 0.7, top] : [bottom, top]

  return (
    <group>
      {uprights.map((z) => (
        <mesh key={z} position={[x - 0.16, middleY, z]} castShadow>
          <boxGeometry args={[0.07, height, 0.05]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      {rails.map((y) => (
        <mesh key={y} position={[x - 0.16, y, middleZ]} castShadow>
          <boxGeometry args={[0.07, 0.05, width]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[x - 0.1, bottom - 0.03, middleZ]} receiveShadow>
        <boxGeometry args={[0.44, 0.06, width + 0.1]} />
        <meshStandardMaterial color={plaster} roughness={0.9} />
      </mesh>
    </group>
  )
}

function Outside() {
  const view = useMemo(() => viewTexture(), [])
  useEffect(() => () => view.dispose(), [view])
  return (
    <mesh position={[LOBBY.rect.minX - 26, 6, -3.6]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[110, 42]} />
      <meshBasicMaterial map={view} toneMapped={false} />
    </mesh>
  )
}

const SKIRTING_HEIGHT = 0.11
const SKIRTING_DEPTH = 0.025

function Skirting({ room, door }: { room: OpenRoom; door: "north" | "south" }) {
  const steel = useMemo(() => tokenColor("steel"), [])
  const { minX, maxX, minZ, maxZ } = room.rect
  const doorZ = door === "north" ? minZ : maxZ
  const farZ = door === "north" ? maxZ : minZ
  const side = (DOORWAY.minX - minX + (maxX - DOORWAY.maxX)) / 2
  const runs = [
    { x: 0, z: farZ, width: maxX - minX, depth: SKIRTING_DEPTH },
    { x: (minX + DOORWAY.minX) / 2, z: doorZ, width: side, depth: SKIRTING_DEPTH },
    { x: (maxX + DOORWAY.maxX) / 2, z: doorZ, width: side, depth: SKIRTING_DEPTH },
    { x: minX, z: (minZ + maxZ) / 2, width: SKIRTING_DEPTH, depth: maxZ - minZ },
    { x: maxX, z: (minZ + maxZ) / 2, width: SKIRTING_DEPTH, depth: maxZ - minZ },
  ]
  return (
    <group>
      {runs.map((run) => (
        <mesh key={`${run.x}:${run.z}`} position={[run.x, SKIRTING_HEIGHT / 2, run.z]} receiveShadow>
          <boxGeometry args={[run.width, SKIRTING_HEIGHT, run.depth]} />
          <meshStandardMaterial color={steel} roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

const STILL_SHADOW_FRAMES = 3

function Sun() {
  const light = useRef<DirectionalLight>(null)
  const frames = useRef(0)
  const color = useMemo(() => tokenColor("daylight"), [])

  useLayoutEffect(() => {
    if (light.current) aimLight(light.current, 0, 0, -7)
  }, [])

  useFrame(() => {
    if (!light.current || frames.current >= STILL_SHADOW_FRAMES) return
    light.current.shadow.autoUpdate = false
    light.current.shadow.needsUpdate = true
    frames.current += 1
  })

  return (
    <directionalLight
      ref={light}
      position={[-22, 15.5, 3]}
      intensity={5.2}
      color={color}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0006}
      shadow-normalBias={0.03}
      shadow-camera-left={-17}
      shadow-camera-right={17}
      shadow-camera-top={14}
      shadow-camera-bottom={-14}
      shadow-camera-near={1}
      shadow-camera-far={60}
    />
  )
}

export function Building() {
  const oak = useMemo(() => oakTexture(), [])
  const concrete = useMemo(() => concreteTexture(), [])
  const sky = useMemo(() => tokenColor("ceiling"), [])
  const bounce = useMemo(() => tokenColor("plaster"), [])
  useEffect(
    () => () => {
      oak.dispose()
      concrete.dispose()
    },
    [oak, concrete],
  )

  return (
    <group>
      <hemisphereLight args={[sky, bounce, 3.3]} />
      <Sun />
      <RoomShell
        room={LOBBY}
        floorMap={oak}
        walls={{ north: "plaster", south: "plaster", east: "plaster", west: "plaster" }}
        openings={{ north: LOBBY_NORTH_DOOR, west: LOBBY_WEST_WINDOW }}
      />
      <RoomShell
        room={INFRRD}
        floorMap={concrete}
        walls={{ north: "stamp", south: "plaster", east: "plaster", west: "plaster" }}
        openings={{ south: INFRRD_SOUTH_DOOR, west: INFRRD_CLERESTORY }}
      />
      <Doorway floorMap={concrete} />
      <WallWindow spec={LOBBY_WINDOW} />
      <WallWindow spec={CLERESTORY} />
      <Outside />
      <Skirting room={LOBBY} door="north" />
      <Skirting room={INFRRD} door="south" />
    </group>
  )
}
