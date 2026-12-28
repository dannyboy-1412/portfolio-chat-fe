import { useEffect, useMemo, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MathUtils,
  MeshStandardMaterial,
  ShaderMaterial,
  Vector3,
  type Group,
} from "three"
import { chapterForStop } from "@/features/career-walk/chapter"
import { HobbyHints } from "@/features/career-walk/hobby-hints"
import { Meadow } from "@/features/career-walk/landscape"
import { stopProgresses } from "@/features/career-walk/path"
import { CAREER_STOPS } from "@/features/career-walk/stops"
import { tokenColor } from "@/features/career-walk/token-color"
import { WalkerBody } from "@/features/career-walk/walker"
import {
  advanceProgress,
  LANE_LIMIT,
  pathHalfWidth,
  pointAlongRoad,
  poseOnRoad,
  ROAD_PAD,
  yawAlongRoad,
  type RoadPose,
} from "@/features/career-walk/world"

const ARRIVE_DISTANCE = 4.2
const WALK_SPEED = 7.2
const STRAFE_SPEED = 2.4
const CAMERA_BACK = 8.5
const CAMERA_HEIGHT = 4.2
const LOOK_HEIGHT = 1.35
const FOOT_DROP = 0.1
const LAMP_SIDE = 2.85
const ROAD_SAMPLES = 72

export type WorldProject = {
  slug: string
  name: string
}

export type WorldPlace = {
  id: string
  title: string
  role: string
  period: string
  line: string
  projects: readonly WorldProject[]
  x: number
  z: number
  yaw: number
}

type CareerSceneProps = {
  started: boolean
  originProgress: number
  onArrive: (place: WorldPlace | null) => void
}

export function CareerScene({ started, originProgress, onArrive }: CareerSceneProps) {
  const clear = useMemo(() => tokenColor("--surface-950"), [])

  return (
    <Canvas
      className="h-full w-full"
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false }}
      camera={{ fov: 42, near: 0.1, far: 220, position: [0, CAMERA_HEIGHT, 12] }}
      onCreated={({ gl }) => {
        gl.setClearColor(clear)
      }}
    >
      <World started={started} originProgress={originProgress} onArrive={onArrive} />
    </Canvas>
  )
}

function World({ started, originProgress, onArrive }: CareerSceneProps) {
  const places = useMemo(() => placesAlongRoad(), [])
  const sky = useMemo(() => tokenColor("--sky"), [])
  const ground = useMemo(() => tokenColor("--grass-deep"), [])
  const sun = useMemo(() => tokenColor("--cream"), [])
  const dusk = useMemo(() => tokenColor("--sky").lerp(tokenColor("--surface-950"), 0.8), [])

  return (
    <>
      <color attach="background" args={[dusk]} />
      <fog attach="fog" args={[dusk, 16, 72]} />
      <hemisphereLight args={[sky, ground, 0.38]} />
      <ambientLight intensity={0.1} />
      <directionalLight position={[14, 26, 10]} intensity={2.6} color={sun} />
      <directionalLight position={[-12, 6, -8]} intensity={0.7} color={sun} />
      <Meadow />
      <Road />
      <HobbyHints />
      {places.map((place) => (
        <PlaceMarker key={place.id} place={place} />
      ))}
      <Explorer
        started={started}
        places={places}
        originProgress={originProgress}
        onArrive={onArrive}
      />
      <FrameFalloff />
    </>
  )
}

function Explorer({
  started,
  places,
  originProgress,
  onArrive,
}: {
  started: boolean
  places: WorldPlace[]
  originProgress: number
  onArrive: (place: WorldPlace | null) => void
}) {
  const figure = useRef<Group>(null)
  const keys = useRef({ forward: 0, turn: 0 })
  const player = useRef({ progress: originProgress, lane: 0 })
  const moving = useRef(false)
  const arrived = useRef<string | null>(null)
  const desired = useMemo(() => new Vector3(), [])
  const look = useMemo(() => new Vector3(), [])
  const ahead = useMemo(() => new Vector3(), [])
  const shadow = useMemo(() => tokenColor("--surface-950"), [])

  useEffect(() => {
    player.current.progress = originProgress
    player.current.lane = 0
  }, [originProgress])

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
      const distance = keys.current.forward * WALK_SPEED * step
      body.progress = advanceProgress(body.progress, distance)
      body.lane = MathUtils.clamp(
        body.lane + keys.current.turn * STRAFE_SPEED * step,
        -LANE_LIMIT,
        LANE_LIMIT,
      )
      moving.current = keys.current.forward !== 0
    }

    const pose = poseOnRoad(body.progress, body.lane)
    group.position.set(pose.x, 0, pose.z)
    group.up.set(0, 1, 0)
    ahead.set(pose.x + Math.sin(pose.yaw), 0, pose.z + Math.cos(pose.yaw))
    group.lookAt(ahead)
    placeCamera(state.camera, pose, started, desired, look, step)

    const nearest = nearestPlace(places, pose.x, pose.z)
    const id = nearest?.id ?? null
    if (id === arrived.current) return
    arrived.current = id
    onArrive(nearest)
  })

  return (
    <group ref={figure}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.55, 24]} />
        <meshBasicMaterial color={shadow} transparent opacity={0.45} />
      </mesh>
      <group scale={1.45} position={[0, -FOOT_DROP, 0]}>
        <WalkerBody moving={moving} />
      </group>
    </group>
  )
}

function placeCamera(
  camera: { position: Vector3; lookAt: (target: Vector3) => void },
  pose: RoadPose,
  started: boolean,
  desired: Vector3,
  look: Vector3,
  step: number,
) {
  desired.set(
    pose.x - Math.sin(pose.yaw) * CAMERA_BACK,
    CAMERA_HEIGHT,
    pose.z - Math.cos(pose.yaw) * CAMERA_BACK,
  )
  look.set(pose.x + Math.sin(pose.yaw) * 1.4, LOOK_HEIGHT, pose.z + Math.cos(pose.yaw) * 1.4)
  if (!started) {
    camera.position.copy(desired)
    camera.lookAt(look)
    return
  }
  camera.position.lerp(desired, 1 - Math.exp(-4.5 * step))
  camera.lookAt(look)
}

function Road() {
  const glow = useMemo(() => tokenColor("--glow"), [])
  const path = useMemo(() => tokenColor("--cream").offsetHSL(0.01, 0.34, -0.4), [])
  const geometry = useMemo(() => roadGeometry(), [])
  const material = useMemo(() => roadMaterial(path, glow), [glow, path])

  return <mesh geometry={geometry} material={material} />
}

function PlaceMarker({ place }: { place: WorldPlace }) {
  const glow = useMemo(() => tokenColor("--glow"), [])
  const post = useMemo(() => tokenColor("--surface-300"), [])
  const lampX = -Math.cos(place.yaw) * LAMP_SIDE
  const lampZ = Math.sin(place.yaw) * LAMP_SIDE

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
      <mesh position={[lampX, 1.15, lampZ]}>
        <cylinderGeometry args={[0.05, 0.08, 2.3, 8]} />
        <meshStandardMaterial color={post} roughness={0.7} />
      </mesh>
      <mesh position={[lampX, 2.35, lampZ]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial color={glow} />
      </mesh>
      <pointLight position={[lampX, 2.35, lampZ]} color={glow} intensity={8} distance={9} />
    </group>
  )
}

function placesAlongRoad(): WorldPlace[] {
  const progresses = stopProgresses(CAREER_STOPS)
  return CAREER_STOPS.map((stop, index) => {
    const chapter = chapterForStop(stop)
    const progress = progresses[index] ?? 0
    const pose = poseOnRoad(progress, 0)
    return {
      id: stop.id,
      title: chapter.label,
      role: chapter.role,
      period: chapter.period,
      line: chapter.kind === "work" ? chapter.metric : chapter.summary,
      projects:
        chapter.kind === "work"
          ? chapter.projects.map((project) => ({ slug: project.slug, name: project.name }))
          : [],
      x: pose.x,
      z: pose.z,
      yaw: pose.yaw,
    }
  })
}

function roadGeometry(): BufferGeometry {
  const stops = stopProgresses()
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const span = 1 + ROAD_PAD * 2

  for (let index = 0; index < ROAD_SAMPLES; index += 1) {
    const along = index / (ROAD_SAMPLES - 1)
    const progress = -ROAD_PAD + along * span
    const point = pointAlongRoad(progress)
    const yaw = yawAlongRoad(progress)
    const half = pathHalfWidth(progress, stops)
    const lx = -Math.cos(yaw) * half
    const lz = Math.sin(yaw) * half
    positions.push(point.x + lx, 0.045, point.z + lz, point.x - lx, 0.045, point.z - lz)
    uvs.push(0, along, 1, along)
  }

  for (let index = 0; index < ROAD_SAMPLES - 1; index += 1) {
    const a = index * 2
    indices.push(a + 1, a, a + 2, a + 1, a + 2, a + 3)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function roadMaterial(color: Color, glow: Color): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color,
    emissive: glow,
    emissiveIntensity: 0.05,
    roughness: 0.9,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  material.defines = { USE_UV: "" }
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vRoadUv;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoadUv = uv;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vRoadUv;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float edge = smoothstep(0.0, 0.2, vRoadUv.x) * smoothstep(1.0, 0.8, vRoadUv.x);
        float cap = smoothstep(0.0, 0.05, vRoadUv.y) * smoothstep(1.0, 0.95, vRoadUv.y);
        diffuseColor.a *= edge * cap;`,
      )
  }
  return material
}

function FrameFalloff() {
  const ink = useMemo(() => tokenColor("--surface-950"), [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: { uInk: { value: ink } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform vec3 uInk;
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float falloff = smoothstep(0.42, 1.2, length(p * vec2(0.82, 1.0)));
            gl_FragColor = vec4(uInk, falloff * 0.72);
          }
        `,
      }),
    [ink],
  )

  return (
    <mesh frustumCulled={false} renderOrder={20} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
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
