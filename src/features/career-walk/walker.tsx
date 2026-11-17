import { Suspense, useEffect, useMemo, useRef } from "react"
import { useAnimations, useGLTF } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import type { Group } from "three"
import { Box3, LatheGeometry, MathUtils, Matrix4, Object3D, Vector2, Vector3 } from "three"
import { GLOBE_RADIUS } from "@/features/career-walk/globe"
import { pointOnPath, tangentOnPath } from "@/features/career-walk/path"
import { CAREER_STOPS } from "@/features/career-walk/stops"
import type { WalkPhase } from "@/features/career-walk/walk-state"
import { tokenColor } from "@/features/career-walk/token-color"

type WalkerProps = {
  progress: number
  phase: WalkPhase
  walkerUrl?: string
}

const normal = new Vector3()
const forward = new Vector3()
const right = new Vector3()
const back = new Vector3()
const basis = new Matrix4()

function plantWalker(root: Object3D, progress: number) {
  const point = pointOnPath(CAREER_STOPS, progress)
  const tangent = tangentOnPath(CAREER_STOPS, progress)
  normal.set(point[0], point[1], point[2]).normalize()
  forward.set(tangent[0], tangent[1], tangent[2])
  forward.addScaledVector(normal, -forward.dot(normal))
  if (forward.lengthSq() < 1e-8) forward.set(0, 0, 1)
  forward.normalize()
  back.copy(forward).negate()
  right.crossVectors(normal, back).normalize()
  basis.makeBasis(right, normal, back)
  root.position.copy(normal).multiplyScalar(GLOBE_RADIUS)
  root.quaternion.setFromRotationMatrix(basis)
}

export function Walker({ progress, phase, walkerUrl }: WalkerProps) {
  if (!walkerUrl) {
    return <CodeWalker progress={progress} phase={phase} />
  }
  return (
    <Suspense fallback={<CodeWalker progress={progress} phase={phase} />}>
      <RiggedWalker progress={progress} phase={phase} url={walkerUrl} />
    </Suspense>
  )
}

function CodeWalker({ progress, phase }: { progress: number; phase: WalkPhase }) {
  const root = useRef<Group>(null)
  const moving = useRef(false)
  const progressRef = useRef(progress)
  const phaseRef = useRef(phase)
  progressRef.current = progress
  phaseRef.current = phase

  useFrame(() => {
    const group = root.current
    if (!group) return
    moving.current = phaseRef.current === "walking"
    plantWalker(group, progressRef.current)
  })

  return (
    <group ref={root}>
      <HumanFigure moving={moving} cycle={progressRef} />
    </group>
  )
}

function RiggedWalker({
  progress,
  phase,
  url,
}: {
  progress: number
  phase: WalkPhase
  url: string
}) {
  const root = useRef<Group>(null)
  const model = useRef<Group>(null)
  const gltf = useGLTF(url)
  const { actions } = useAnimations(gltf.animations, model)
  const progressRef = useRef(progress)
  progressRef.current = progress

  useEffect(() => {
    const firstKey = Object.keys(actions)[0]
    const clip = actions.Walk ?? actions.Walking ?? (firstKey ? actions[firstKey] : null)
    if (!clip) return
    if (phase === "walking") {
      clip.reset().fadeIn(0.15).play()
      return
    }
    clip.fadeOut(0.15)
  }, [actions, phase])

  useEffect(() => {
    const group = model.current
    if (!group) return
    const fitted = fitToHeight(gltf.scene, 0.95)
    group.scale.setScalar(fitted.scale)
    group.position.y = fitted.footOffset
  }, [gltf.scene])

  useFrame(() => {
    const group = root.current
    if (!group) return
    plantWalker(group, progressRef.current)
  })

  return (
    <group ref={root} scale={0.62}>
      <group ref={model}>
        <primitive object={gltf.scene} />
      </group>
    </group>
  )
}

const SHIRT_PROFILE = [
  [0.098, 0.76],
  [0.09, 0.84],
  [0.098, 0.92],
  [0.112, 1.0],
  [0.132, 1.06],
  [0.145, 1.1],
  [0.118, 1.15],
  [0.07, 1.2],
  [0.044, 1.25],
  [0.04, 1.3],
] as const

const HIP_PROFILE = [
  [0.07, 0.56],
  [0.125, 0.66],
  [0.13, 0.74],
  [0.095, 0.84],
] as const

const HEAD_PROFILE = [
  [0.036, -0.13],
  [0.05, -0.09],
  [0.072, -0.055],
  [0.086, -0.02],
  [0.09, 0.02],
  [0.084, 0.05],
  [0.062, 0.085],
  [0.028, 0.11],
] as const

function profileGeometry(points: readonly (readonly [number, number])[], segments: number) {
  return new LatheGeometry(
    points.map(([radius, y]) => new Vector2(radius, y)),
    segments,
  )
}

type MovingRef = { current: boolean }

export function WalkerBody({ moving }: { moving: MovingRef }) {
  return <HumanFigure moving={moving} />
}

function HumanFigure({ moving, cycle }: { moving: MovingRef; cycle?: { current: number } }) {
  const bob = useRef<Group>(null)
  const chest = useRef<Group>(null)
  const head = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const leftElbow = useRef<Group>(null)
  const rightElbow = useRef<Group>(null)
  const leftThigh = useRef<Group>(null)
  const rightThigh = useRef<Group>(null)
  const leftKnee = useRef<Group>(null)
  const rightKnee = useRef<Group>(null)
  const leftFoot = useRef<Group>(null)
  const rightFoot = useRef<Group>(null)
  const stride = useRef(0)
  const skin = useMemo(() => tokenColor("--skin"), [])
  const hair = useMemo(() => tokenColor("--hair"), [])
  const shirt = useMemo(() => tokenColor("--surface-100"), [])
  const trousers = useMemo(() => tokenColor("--surface-700"), [])
  const shoes = useMemo(() => tokenColor("--surface-950"), [])
  const sclera = useMemo(() => tokenColor("--cream"), [])
  const shirtGeo = useMemo(() => profileGeometry(SHIRT_PROFILE, 28), [])
  const hipGeo = useMemo(() => profileGeometry(HIP_PROFILE, 18), [])

  useFrame((_, delta) => {
    const walking = moving.current ? 1 : 0
    stride.current = MathUtils.damp(stride.current, walking, 8, delta)
    const pace = stride.current
    const cycleAngle = cycle ? cycle.current * 170 : performance.now() / 150
    const swing = Math.sin(cycleAngle) * 0.7 * pace
    const plant = 0.04 * (1 - pace)

    bend(leftThigh.current, -plant - swing)
    bend(rightThigh.current, -plant + swing)
    bend(leftKnee.current, plant * 2 + Math.max(0, swing) * 1.35)
    bend(rightKnee.current, plant * 2 + Math.max(0, -swing) * 1.35)
    levelFoot(leftFoot.current, leftThigh.current, leftKnee.current)
    levelFoot(rightFoot.current, rightThigh.current, rightKnee.current)

    bend(leftArm.current, swing * 0.8)
    bend(rightArm.current, -swing * 0.8)
    bend(leftElbow.current, 0.28 + Math.max(0, swing) * 0.45)
    bend(rightElbow.current, 0.28 + Math.max(0, -swing) * 0.45)

    const body = bob.current
    if (body) body.position.y = Math.abs(Math.sin(cycleAngle * 2)) * 0.018 * pace
    const ribs = chest.current
    if (ribs) ribs.rotation.y = Math.sin(cycleAngle) * 0.1 * pace
    const skull = head.current
    if (skull) {
      skull.rotation.y = -Math.sin(cycleAngle) * 0.06 * pace
      skull.rotation.z = Math.sin(performance.now() / 900) * 0.02 * (1 - pace)
    }
  })

  return (
    <group ref={bob}>
      <mesh geometry={hipGeo} scale={[1, 1, 0.72]}>
        <meshStandardMaterial color={trousers} roughness={0.86} />
      </mesh>
      <group ref={chest}>
        <mesh geometry={shirtGeo} scale={[1, 1, 0.58]}>
          <meshStandardMaterial color={shirt} roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.08, 0.055]} scale={[0.55, 0.7, 0.35]}>
          <sphereGeometry args={[0.06, 12, 8]} />
          <meshStandardMaterial color={skin} roughness={0.58} />
        </mesh>
        <group ref={head} position={[0, 1.3, 0]}>
          <Head skin={skin} hair={hair} sclera={sclera} />
        </group>
        <Arm
          side={-1}
          shoulder={leftArm}
          elbow={leftElbow}
          shirt={shirt}
          skin={skin}
        />
        <Arm
          side={1}
          shoulder={rightArm}
          elbow={rightElbow}
          shirt={shirt}
          skin={skin}
        />
      </group>
      <Leg
        side={-1}
        thigh={leftThigh}
        knee={leftKnee}
        foot={leftFoot}
        trousers={trousers}
        shoes={shoes}
      />
      <Leg
        side={1}
        thigh={rightThigh}
        knee={rightKnee}
        foot={rightFoot}
        trousers={trousers}
        shoes={shoes}
      />
    </group>
  )
}

function Head({
  skin,
  hair,
  sclera,
}: {
  skin: ReturnType<typeof tokenColor>
  hair: ReturnType<typeof tokenColor>
  sclera: ReturnType<typeof tokenColor>
}) {
  const skull = useMemo(() => profileGeometry(HEAD_PROFILE, 22), [])

  return (
    <group>
      <mesh geometry={skull} scale={[0.96, 1, 1.05]}>
        <meshStandardMaterial color={skin} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.062, -0.012]} scale={[1.08, 0.62, 1.16]}>
        <sphereGeometry args={[0.098, 24, 16]} />
        <meshStandardMaterial color={hair} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.1, 0.02]}>
        <sphereGeometry args={[0.032, 10, 8]} />
        <meshStandardMaterial color={hair} roughness={0.92} />
      </mesh>
      <mesh position={[-0.04, 0.088, 0.012]}>
        <sphereGeometry args={[0.028, 10, 8]} />
        <meshStandardMaterial color={hair} roughness={0.92} />
      </mesh>
      <mesh position={[0.04, 0.088, 0.012]}>
        <sphereGeometry args={[0.028, 10, 8]} />
        <meshStandardMaterial color={hair} roughness={0.92} />
      </mesh>
      <mesh position={[-0.055, 0.01, -0.02]}>
        <sphereGeometry args={[0.028, 10, 8]} />
        <meshStandardMaterial color={hair} roughness={0.92} />
      </mesh>
      <mesh position={[0.055, 0.01, -0.02]}>
        <sphereGeometry args={[0.028, 10, 8]} />
        <meshStandardMaterial color={hair} roughness={0.92} />
      </mesh>
      <mesh position={[-0.084, 0.0, 0]} rotation={[0, 0, 0.15]} scale={[0.32, 0.7, 0.48]}>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshStandardMaterial color={skin} roughness={0.6} />
      </mesh>
      <mesh position={[0.084, 0.0, 0]} rotation={[0, 0, -0.15]} scale={[0.32, 0.7, 0.48]}>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshStandardMaterial color={skin} roughness={0.6} />
      </mesh>
      <mesh position={[-0.026, 0.006, 0.078]} scale={[1, 0.72, 0.48]}>
        <sphereGeometry args={[0.017, 14, 10]} />
        <meshStandardMaterial color={sclera} roughness={0.3} />
      </mesh>
      <mesh position={[0.026, 0.006, 0.078]} scale={[1, 0.72, 0.48]}>
        <sphereGeometry args={[0.017, 14, 10]} />
        <meshStandardMaterial color={sclera} roughness={0.3} />
      </mesh>
      <mesh position={[-0.026, 0.005, 0.086]}>
        <sphereGeometry args={[0.008, 10, 8]} />
        <meshStandardMaterial color={hair} roughness={0.35} />
      </mesh>
      <mesh position={[0.026, 0.005, 0.086]}>
        <sphereGeometry args={[0.008, 10, 8]} />
        <meshStandardMaterial color={hair} roughness={0.35} />
      </mesh>
      <mesh position={[-0.028, 0.024, 0.082]} scale={[1.1, 0.32, 0.35]}>
        <sphereGeometry args={[0.014, 10, 8]} />
        <meshStandardMaterial color={skin} roughness={0.55} />
      </mesh>
      <mesh position={[0.028, 0.024, 0.082]} scale={[1.1, 0.32, 0.35]}>
        <sphereGeometry args={[0.014, 10, 8]} />
        <meshStandardMaterial color={skin} roughness={0.55} />
      </mesh>
      <mesh position={[-0.03, 0.038, 0.076]}>
        <boxGeometry args={[0.03, 0.006, 0.008]} />
        <meshStandardMaterial color={hair} roughness={0.9} />
      </mesh>
      <mesh position={[0.03, 0.038, 0.076]}>
        <boxGeometry args={[0.03, 0.006, 0.008]} />
        <meshStandardMaterial color={hair} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.002, 0.088]} rotation={[0.15, 0, 0]} scale={[0.55, 1.05, 1.15]}>
        <sphereGeometry args={[0.016, 10, 8]} />
        <meshStandardMaterial color={skin} roughness={0.48} />
      </mesh>
      <mesh position={[0, -0.02, 0.098]} scale={[1.1, 0.55, 0.7]}>
        <sphereGeometry args={[0.012, 8, 6]} />
        <meshStandardMaterial color={skin} roughness={0.48} />
      </mesh>
      <mesh position={[-0.011, -0.048, 0.08]} rotation={[0, 0, -0.7]}>
        <boxGeometry args={[0.02, 0.005, 0.006]} />
        <meshStandardMaterial color={hair} roughness={0.7} />
      </mesh>
      <mesh position={[0.011, -0.048, 0.08]} rotation={[0, 0, 0.7]}>
        <boxGeometry args={[0.02, 0.005, 0.006]} />
        <meshStandardMaterial color={hair} roughness={0.7} />
      </mesh>
    </group>
  )
}

function Arm({
  side,
  shoulder,
  elbow,
  shirt,
  skin,
}: {
  side: -1 | 1
  shoulder: { current: Group | null }
  elbow: { current: Group | null }
  shirt: ReturnType<typeof tokenColor>
  skin: ReturnType<typeof tokenColor>
}) {
  return (
    <group ref={shoulder} position={[side * 0.1, 1.08, 0]} rotation={[0, 0, side * 0.06]}>
      <mesh position={[0, -0.11, 0]}>
        <cylinderGeometry args={[0.05, 0.032, 0.22, 12]} />
        <meshStandardMaterial color={shirt} roughness={0.8} />
      </mesh>
      <group ref={elbow} position={[0, -0.21, 0]}>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.03, 0.02, 0.2, 10]} />
          <meshStandardMaterial color={skin} roughness={0.58} />
        </mesh>
        <mesh position={[0, -0.21, 0.008]} scale={[1.2, 0.85, 0.45]}>
          <sphereGeometry args={[0.026, 10, 8]} />
          <meshStandardMaterial color={skin} roughness={0.58} />
        </mesh>
        <mesh position={[side * 0.018, -0.19, 0.012]} scale={[0.7, 1.1, 0.6]}>
          <sphereGeometry args={[0.012, 8, 6]} />
          <meshStandardMaterial color={skin} roughness={0.58} />
        </mesh>
      </group>
    </group>
  )
}

function Leg({
  side,
  thigh,
  knee,
  foot,
  trousers,
  shoes,
}: {
  side: -1 | 1
  thigh: { current: Group | null }
  knee: { current: Group | null }
  foot: { current: Group | null }
  trousers: ReturnType<typeof tokenColor>
  shoes: ReturnType<typeof tokenColor>
}) {
  return (
    <group ref={thigh} position={[side * 0.078, 0.68, 0]}>
      <mesh position={[0, -0.15, 0]}>
        <cylinderGeometry args={[0.062, 0.046, 0.3, 10]} />
        <meshStandardMaterial color={trousers} roughness={0.86} />
      </mesh>
      <group ref={knee} position={[0, -0.3, 0]}>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.044, 0.026, 0.28, 10]} />
          <meshStandardMaterial color={trousers} roughness={0.86} />
        </mesh>
        <group ref={foot} position={[0, -0.28, 0.02]}>
          <mesh position={[0, -0.015, 0.02]}>
            <boxGeometry args={[0.06, 0.038, 0.12]} />
            <meshStandardMaterial color={shoes} roughness={0.62} />
          </mesh>
          <mesh position={[0, -0.012, 0.07]} scale={[0.85, 0.55, 0.7]}>
            <sphereGeometry args={[0.032, 10, 8]} />
            <meshStandardMaterial color={shoes} roughness={0.62} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

function bend(group: Group | null, angle: number) {
  if (!group) return
  group.rotation.x = angle
}

function levelFoot(foot: Group | null, thigh: Group | null, knee: Group | null) {
  if (!foot || !thigh || !knee) return
  foot.rotation.x = -(thigh.rotation.x + knee.rotation.x)
}

function fitToHeight(object: Object3D, height: number): { scale: number; footOffset: number } {
  const box = new Box3().setFromObject(object)
  const size = new Vector3()
  box.getSize(size)
  const scale = height / (size.y || 1)
  return { scale, footOffset: -box.min.y * scale }
}
