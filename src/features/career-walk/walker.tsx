import { Suspense, useEffect, useMemo, useRef } from "react"
import { useAnimations, useGLTF } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import type { Group } from "three"
import { Box3, MathUtils, Matrix4, Object3D, Vector3 } from "three"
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
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const cloth = useMemo(() => tokenColor("--surface-100"), [])
  const legs = useMemo(() => tokenColor("--surface-300"), [])
  const skin = useMemo(() => tokenColor("--cream"), [])
  const glow = useMemo(() => tokenColor("--glow"), [])
  const progressRef = useRef(progress)
  const phaseRef = useRef(phase)
  const stride = useRef(0)
  progressRef.current = progress
  phaseRef.current = phase

  useFrame((_, delta) => {
    const group = root.current
    if (!group) return
    plantWalker(group, progressRef.current)
    const walking = phaseRef.current === "walking" ? 1 : 0
    stride.current = MathUtils.damp(stride.current, walking, 10, delta)
    const swing = Math.sin(progressRef.current * 170) * 0.7 * stride.current
    setSwing(leftLeg.current, swing)
    setSwing(rightLeg.current, -swing)
    setSwing(leftArm.current, -swing * 0.75)
    setSwing(rightArm.current, swing * 0.75)
  })

  return (
    <group ref={root} scale={1}>
      <mesh position={[0, 0.7, 0]}>
        <boxGeometry args={[0.34, 0.4, 0.18]} />
        <meshStandardMaterial color={cloth} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.08, 0]}>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.86, 0.1]}>
        <boxGeometry args={[0.36, 0.05, 0.03]} />
        <meshBasicMaterial color={glow} />
      </mesh>
      <group ref={leftArm} position={[-0.24, 0.84, 0]}>
        <mesh position={[0, -0.2, 0]}>
          <capsuleGeometry args={[0.05, 0.28, 4, 8]} />
          <meshStandardMaterial color={cloth} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.24, 0.84, 0]}>
        <mesh position={[0, -0.2, 0]}>
          <capsuleGeometry args={[0.05, 0.28, 4, 8]} />
          <meshStandardMaterial color={cloth} roughness={0.85} />
        </mesh>
      </group>
      <group ref={leftLeg} position={[-0.12, 0.48, 0]}>
        <mesh position={[0, -0.24, 0]}>
          <capsuleGeometry args={[0.06, 0.32, 4, 8]} />
          <meshStandardMaterial color={legs} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.12, 0.48, 0]}>
        <mesh position={[0, -0.24, 0]}>
          <capsuleGeometry args={[0.06, 0.32, 4, 8]} />
          <meshStandardMaterial color={legs} roughness={0.85} />
        </mesh>
      </group>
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

export function WalkerBody({ moving }: { moving: { current: boolean } }) {
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const cloth = useMemo(() => tokenColor("--surface-100"), [])
  const legs = useMemo(() => tokenColor("--surface-300"), [])
  const skin = useMemo(() => tokenColor("--cream"), [])
  const glow = useMemo(() => tokenColor("--glow"), [])
  const stride = useRef(0)

  useFrame((_, delta) => {
    stride.current = MathUtils.damp(stride.current, moving.current ? 1 : 0, 10, delta)
    const swing = Math.sin(performance.now() / 140) * 0.7 * stride.current
    setSwing(leftLeg.current, swing)
    setSwing(rightLeg.current, -swing)
    setSwing(leftArm.current, -swing * 0.75)
    setSwing(rightArm.current, swing * 0.75)
  })

  return (
    <group>
      <mesh position={[0, 0.7, 0]}>
        <boxGeometry args={[0.34, 0.4, 0.18]} />
        <meshStandardMaterial color={cloth} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.08, 0]}>
        <sphereGeometry args={[0.16, 20, 16]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.86, 0.1]}>
        <boxGeometry args={[0.36, 0.05, 0.03]} />
        <meshBasicMaterial color={glow} />
      </mesh>
      <group ref={leftArm} position={[-0.24, 0.84, 0]}>
        <mesh position={[0, -0.2, 0]}>
          <capsuleGeometry args={[0.05, 0.28, 4, 8]} />
          <meshStandardMaterial color={cloth} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.24, 0.84, 0]}>
        <mesh position={[0, -0.2, 0]}>
          <capsuleGeometry args={[0.05, 0.28, 4, 8]} />
          <meshStandardMaterial color={cloth} roughness={0.85} />
        </mesh>
      </group>
      <group ref={leftLeg} position={[-0.12, 0.48, 0]}>
        <mesh position={[0, -0.24, 0]}>
          <capsuleGeometry args={[0.06, 0.32, 4, 8]} />
          <meshStandardMaterial color={legs} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.12, 0.48, 0]}>
        <mesh position={[0, -0.24, 0]}>
          <capsuleGeometry args={[0.06, 0.32, 4, 8]} />
          <meshStandardMaterial color={legs} roughness={0.85} />
        </mesh>
      </group>
    </group>
  )
}

function setSwing(group: Group | null, angle: number) {
  if (!group) return
  group.rotation.x = angle
}

function fitToHeight(object: Object3D, height: number): { scale: number; footOffset: number } {
  const box = new Box3().setFromObject(object)
  const size = new Vector3()
  box.getSize(size)
  const scale = height / (size.y || 1)
  return { scale, footOffset: -box.min.y * scale }
}
