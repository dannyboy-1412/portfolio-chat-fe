import { useLayoutEffect, useMemo, useRef } from "react"
import {
  ConeGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from "three"
import { hintPoses } from "@/features/career-walk/hints"
import { stopProgresses } from "@/features/career-walk/path"
import { CAREER_STOPS } from "@/features/career-walk/stops"
import { tokenColor } from "@/features/career-walk/token-color"
import { pointOnRoad, ROAD_LENGTH } from "@/features/career-walk/world"

const TUFT_COUNT = 900
const FLOWER_COUNT = 70

type Plant =
  | { kind: "pine"; x: number; z: number; scale: number; yaw: number }
  | { kind: "broad"; x: number; z: number; scale: number; yaw: number }
  | { kind: "bush"; x: number; z: number; scale: number; yaw: number }
  | { kind: "stone"; x: number; z: number; scale: number; yaw: number }

type Tuft = {
  x: number
  z: number
  yaw: number
  width: number
  height: number
  bright: boolean
}

export function Meadow() {
  const plants = useMemo(() => scatterPlants(), [])
  const tufts = useMemo(() => scatterTufts(), [])
  const flowers = useMemo(() => scatterFlowers(), [])

  return (
    <>
      <GrassGround />
      <GrassTufts tufts={tufts} />
      <Flowers spots={flowers} />
      {plants.map((plant) => (
        <group key={`${plant.kind}-${plant.x.toFixed(2)}-${plant.z.toFixed(2)}`} position={[plant.x, 0, plant.z]} rotation={[0, plant.yaw, 0]}>
          <PlantMesh plant={plant} />
        </group>
      ))}
    </>
  )
}

function GrassGround() {
  const deep = useMemo(() => tokenColor("--grass-deep"), [])
  const mid = useMemo(() => tokenColor("--grass"), [])
  const material = useMemo(() => grassMaterial(deep, mid), [deep, mid])

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, ROAD_LENGTH / 2]} material={material}>
      <planeGeometry args={[220, 180]} />
    </mesh>
  )
}

function GrassTufts({ tufts }: { tufts: readonly Tuft[] }) {
  const mesh = useRef<InstancedMesh>(null)
  const base = useMemo(() => tokenColor("--grass"), [])
  const bright = useMemo(() => tokenColor("--leaf-light"), [])
  const geometry = useMemo(() => {
    const cone = new ConeGeometry(0.07, 0.62, 4)
    cone.translate(0, 0.31, 0)
    return cone
  }, [])

  useLayoutEffect(() => {
    const tuftMesh = mesh.current
    if (!tuftMesh) return
    const dummy = new Object3D()
    tufts.forEach((tuft, index) => {
      dummy.position.set(tuft.x, 0, tuft.z)
      dummy.rotation.set(0, tuft.yaw, 0)
      dummy.scale.set(tuft.width, tuft.height, tuft.width)
      dummy.updateMatrix()
      tuftMesh.setMatrixAt(index, dummy.matrix)
      tuftMesh.setColorAt(index, tuft.bright ? bright : base)
    })
    tuftMesh.instanceMatrix.needsUpdate = true
    if (tuftMesh.instanceColor) tuftMesh.instanceColor.needsUpdate = true
  }, [base, bright, tufts])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, tufts.length]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.9} />
    </instancedMesh>
  )
}

function Flowers({ spots }: { spots: readonly Tuft[] }) {
  const cream = useMemo(() => tokenColor("--cream"), [])
  const glow = useMemo(() => tokenColor("--glow"), [])

  return (
    <>
      <FlowerPlanes spots={spots} turn={0} cream={cream} glow={glow} />
      <FlowerPlanes spots={spots} turn={Math.PI / 2} cream={cream} glow={glow} />
    </>
  )
}

function FlowerPlanes({
  spots,
  turn,
  cream,
  glow,
}: {
  spots: readonly Tuft[]
  turn: number
  cream: Color
  glow: Color
}) {
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(0.1, 0.16)
    plane.translate(0, 0.08, 0)
    return plane
  }, [])

  useLayoutEffect(() => {
    const flowerMesh = mesh.current
    if (!flowerMesh) return
    const dummy = new Object3D()
    spots.forEach((spot, index) => {
      dummy.position.set(spot.x, 0, spot.z)
      dummy.rotation.set(0, spot.yaw + turn, 0)
      dummy.scale.set(spot.width, spot.width, spot.width)
      dummy.updateMatrix()
      flowerMesh.setMatrixAt(index, dummy.matrix)
      flowerMesh.setColorAt(index, spot.bright ? cream : glow)
    })
    flowerMesh.instanceMatrix.needsUpdate = true
    if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true
  }, [cream, glow, spots, turn])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, spots.length]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.7} side={DoubleSide} />
    </instancedMesh>
  )
}

function PlantMesh({ plant }: { plant: Plant }) {
  switch (plant.kind) {
    case "pine":
      return <Pine scale={plant.scale} />
    case "broad":
      return <Broadleaf scale={plant.scale} />
    case "bush":
      return <Bush scale={plant.scale} />
    case "stone":
      return <Stone scale={plant.scale} />
    default: {
      const exhaustive: never = plant
      return exhaustive
    }
  }
}

function Pine({ scale }: { scale: number }) {
  const trunk = useMemo(() => tokenColor("--trunk"), [])
  const leaf = useMemo(() => tokenColor("--leaf"), [])
  const light = useMemo(() => tokenColor("--leaf-light"), [])

  return (
    <group scale={scale}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.07, 0.12, 1.1, 5]} />
        <meshStandardMaterial color={trunk} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <coneGeometry args={[0.78, 1.15, 7]} />
        <meshStandardMaterial color={leaf} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <coneGeometry args={[0.55, 0.95, 7]} />
        <meshStandardMaterial color={light} roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <coneGeometry args={[0.3, 0.7, 6]} />
        <meshStandardMaterial color={leaf} roughness={0.85} />
      </mesh>
    </group>
  )
}

function Broadleaf({ scale }: { scale: number }) {
  const trunk = useMemo(() => tokenColor("--trunk"), [])
  const leaf = useMemo(() => tokenColor("--leaf"), [])
  const light = useMemo(() => tokenColor("--leaf-light"), [])

  return (
    <group scale={scale}>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.1, 0.16, 1.4, 6]} />
        <meshStandardMaterial color={trunk} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <icosahedronGeometry args={[0.82, 1]} />
        <meshStandardMaterial color={leaf} roughness={0.82} />
      </mesh>
      <mesh position={[0.4, 1.5, 0.15]} scale={[0.75, 0.6, 0.75]}>
        <icosahedronGeometry args={[0.62, 0]} />
        <meshStandardMaterial color={light} roughness={0.82} />
      </mesh>
      <mesh position={[-0.32, 1.42, -0.1]} scale={[0.65, 0.5, 0.65]}>
        <icosahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color={leaf} roughness={0.82} />
      </mesh>
    </group>
  )
}

function Bush({ scale }: { scale: number }) {
  const leaf = useMemo(() => tokenColor("--leaf"), [])
  const light = useMemo(() => tokenColor("--leaf-light"), [])

  return (
    <group scale={scale}>
      <mesh position={[0, 0.28, 0]} scale={[1, 0.62, 1]}>
        <icosahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color={leaf} roughness={0.88} />
      </mesh>
      <mesh position={[0.22, 0.24, 0.08]} scale={[0.7, 0.5, 0.7]}>
        <icosahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color={light} roughness={0.88} />
      </mesh>
    </group>
  )
}

function Stone({ scale }: { scale: number }) {
  const stone = useMemo(() => tokenColor("--stone"), [])

  return (
    <mesh position={[0, 0.1, 0]} scale={[scale, scale * 0.45, scale * 0.8]}>
      <dodecahedronGeometry args={[0.32, 0]} />
      <meshStandardMaterial color={stone} roughness={0.95} />
    </mesh>
  )
}

function grassMaterial(deep: Color, mid: Color): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: deep, roughness: 1 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uMid = { value: mid }
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorld;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      )
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorld;\nuniform vec3 uMid;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float fine = sin(vWorld.x * 1.7 + vWorld.z * 1.3);
        float mixAmt = clamp(0.48 + fine * 0.06, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uMid, mixAmt);`,
      )
  }
  return material
}

function scatterPlants(): Plant[] {
  const random = mulberry32(19)
  const plants: Plant[] = []
  pushKind(plants, random, "pine", 28, 5.2, 18)
  pushKind(plants, random, "broad", 16, 6.4, 16)
  pushKind(plants, random, "bush", 36, 3.4, 12)
  pushKind(plants, random, "stone", 18, 3.2, 14)
  return plants
}

function pushKind(
  plants: Plant[],
  random: () => number,
  kind: Plant["kind"],
  count: number,
  minGap: number,
  maxReach: number,
) {
  let placed = 0
  let tries = 0
  while (placed < count && tries < count * 12) {
    tries += 1
    const spot = besideRoad(random, minGap, maxReach)
    if (!spot) continue
    if (crowded(spot.x, spot.z, kind === "stone" || kind === "bush" ? 1.6 : 3.2, plants)) continue
    plants.push({
      kind,
      x: spot.x,
      z: spot.z,
      scale: kind === "bush" ? 0.8 + random() * 0.9 : 0.75 + random() * 1.15,
      yaw: random() * Math.PI * 2,
    })
    placed += 1
  }
}

function scatterTufts(): Tuft[] {
  const random = mulberry32(7)
  const tufts: Tuft[] = []
  let tries = 0
  while (tufts.length < TUFT_COUNT && tries < TUFT_COUNT * 6) {
    tries += 1
    const spot = besideRoad(random, 1.7, 15)
    if (!spot) continue
    if (nearStop(spot.x, spot.z, 2.3) || nearHint(spot.x, spot.z, 1.8)) continue
    tufts.push({
      x: spot.x,
      z: spot.z,
      yaw: random() * Math.PI,
      width: 0.7 + random() * 1.1,
      height: 0.45 + random() * 0.9,
      bright: random() > 0.62,
    })
  }
  return tufts
}

function scatterFlowers(): Tuft[] {
  const random = mulberry32(3)
  const flowers: Tuft[] = []
  let tries = 0
  while (flowers.length < FLOWER_COUNT && tries < FLOWER_COUNT * 8) {
    tries += 1
    const spot = besideRoad(random, 2.2, 7)
    if (!spot) continue
    if (nearStop(spot.x, spot.z, 2.6) || nearHint(spot.x, spot.z, 2)) continue
    flowers.push({
      x: spot.x,
      z: spot.z,
      yaw: random() * Math.PI,
      width: 0.6 + random() * 0.8,
      height: 1,
      bright: random() > 0.5,
    })
  }
  return flowers
}

function besideRoad(random: () => number, minGap: number, maxReach: number): { x: number; z: number } | null {
  const progress = random()
  const road = pointOnRoad(progress)
  const ahead = pointOnRoad(Math.min(1, progress + 0.012))
  const dx = ahead.x - road.x
  const dz = ahead.z - road.z
  const length = Math.hypot(dx, dz) || 1
  const side = random() > 0.5 ? 1 : -1
  const reach = minGap + random() * (maxReach - minGap)
  const x = road.x + (-dz / length) * side * reach
  const z = road.z + (dx / length) * side * reach
  if (Math.abs(x) > 30) return null
  if (nearStop(x, z, minGap > 3 ? 4.4 : 0)) return null
  if (minGap > 3 && nearHint(x, z, 2.6)) return null
  return { x, z }
}

function crowded(x: number, z: number, gap: number, plants: readonly Plant[]): boolean {
  return plants.some((plant) => Math.hypot(plant.x - x, plant.z - z) < gap)
}

function nearStop(x: number, z: number, gap: number): boolean {
  if (gap <= 0) return false
  const progresses = stopProgresses(CAREER_STOPS)
  return progresses.some((progress) => {
    const stop = pointOnRoad(progress)
    return Math.hypot(stop.x - x, stop.z - z) < gap
  })
}

function nearHint(x: number, z: number, gap: number): boolean {
  return hintPoses().some((hint) => Math.hypot(hint.x - x, hint.z - z) < gap)
}

function mulberry32(seed: number): () => number {
  let state = seed
  return () => {
    state += 0x6d2b79f5
    let mixed = state
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
