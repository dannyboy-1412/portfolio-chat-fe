import { useMemo, useRef, type ComponentType } from "react"
import { useFrame } from "@react-three/fiber"
import type { Mesh } from "three"
import { hintPoses, type HobbyKind } from "@/features/career-walk/hints"
import { tokenColor } from "@/features/career-walk/token-color"

const GROUND = 0.02
const HINT_SCALE = 2.5

export function HobbyHints() {
  const poses = useMemo(() => hintPoses(), [])

  return (
    <>
      {poses.map((pose) => {
        const Hint = HINT_MESH[pose.kind]
        return (
          <group
            key={pose.id}
            position={[pose.x, 0, pose.z]}
            rotation={[0, pose.yaw, 0]}
            scale={HINT_SCALE}
          >
            <Hint />
          </group>
        )
      })}
    </>
  )
}

function FootballHint() {
  const post = useMemo(() => tokenColor("--surface-300"), [])
  const cream = useMemo(() => tokenColor("--cream"), [])
  const postHeight = 0.88

  return (
    <group>
      <mesh position={[-0.4, GROUND + postHeight / 2, 0]}>
        <cylinderGeometry args={[0.045, 0.045, postHeight, 6]} />
        <meshStandardMaterial color={post} />
      </mesh>
      <mesh position={[0.4, GROUND + postHeight / 2, 0]}>
        <cylinderGeometry args={[0.045, 0.045, postHeight, 6]} />
        <meshStandardMaterial color={post} />
      </mesh>
      <mesh position={[0, GROUND + postHeight, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.86, 6]} />
        <meshStandardMaterial color={post} />
      </mesh>
      <mesh position={[0, GROUND + 0.16, 0.36]}>
        <sphereGeometry args={[0.16, 10, 8]} />
        <meshStandardMaterial color={cream} />
      </mesh>
    </group>
  )
}

function FilmsHint() {
  const stand = useMemo(() => tokenColor("--surface-800"), [])
  const bezel = useMemo(() => tokenColor("--surface-300"), [])
  const glow = useMemo(() => tokenColor("--glow"), [])
  const cream = useMemo(() => tokenColor("--cream"), [])
  const reelColor = useMemo(() => tokenColor("--surface-400"), [])
  const reel = useRef<Mesh>(null)

  useFrame((_, delta) => {
    const mesh = reel.current
    if (!mesh) return
    mesh.rotation.z += 0.35 * delta
  })

  return (
    <group>
      <mesh position={[0, GROUND + 0.22, 0]}>
        <cylinderGeometry args={[0.02, 0.028, 0.44, 6]} />
        <meshStandardMaterial color={stand} />
      </mesh>
      <mesh position={[0, GROUND + 0.58, 0]}>
        <boxGeometry args={[0.58, 0.36, 0.05]} />
        <meshStandardMaterial color={bezel} />
      </mesh>
      <mesh position={[0, GROUND + 0.58, 0.032]}>
        <boxGeometry args={[0.46, 0.24, 0.012]} />
        <meshBasicMaterial color={glow} />
      </mesh>
      <mesh position={[0.56, GROUND + 0.015, 0.04]}>
        <cylinderGeometry args={[0.18, 0.18, 0.03, 12]} />
        <meshStandardMaterial color={cream} />
      </mesh>
      <mesh position={[0.56, GROUND + 0.11, 0.04]}>
        <cylinderGeometry args={[0.1, 0.11, 0.2, 10]} />
        <meshStandardMaterial color={cream} />
      </mesh>
      <mesh ref={reel} position={[-0.52, GROUND + 0.162, 0]}>
        <torusGeometry args={[0.13, 0.032, 6, 14]} />
        <meshStandardMaterial color={reelColor} />
      </mesh>
    </group>
  )
}

function GamingHint() {
  const desk = useMemo(() => tokenColor("--surface-800"), [])
  const leg = useMemo(() => tokenColor("--surface-900"), [])
  const neck = useMemo(() => tokenColor("--surface-300"), [])
  const keys = useMemo(() => tokenColor("--surface-100"), [])
  const glow = useMemo(() => tokenColor("--glow"), [])
  const top = GROUND + 0.26

  return (
    <group>
      <mesh position={[-0.34, GROUND + 0.13, 0]}>
        <boxGeometry args={[0.04, 0.26, 0.34]} />
        <meshStandardMaterial color={leg} />
      </mesh>
      <mesh position={[0.34, GROUND + 0.13, 0]}>
        <boxGeometry args={[0.04, 0.26, 0.34]} />
        <meshStandardMaterial color={leg} />
      </mesh>
      <mesh position={[0, top + 0.025, 0]}>
        <boxGeometry args={[0.82, 0.05, 0.42]} />
        <meshStandardMaterial color={desk} />
      </mesh>
      <mesh position={[0, top + 0.1, -0.06]}>
        <boxGeometry args={[0.08, 0.14, 0.05]} />
        <meshStandardMaterial color={neck} />
      </mesh>
      <mesh position={[0, top + 0.27, -0.05]}>
        <boxGeometry args={[0.42, 0.24, 0.04]} />
        <meshStandardMaterial color={neck} />
      </mesh>
      <mesh position={[0, top + 0.27, -0.022]}>
        <boxGeometry args={[0.32, 0.16, 0.012]} />
        <meshBasicMaterial color={glow} />
      </mesh>
      <mesh position={[0, top + 0.058, 0.12]}>
        <boxGeometry args={[0.32, 0.024, 0.12]} />
        <meshStandardMaterial color={keys} />
      </mesh>
    </group>
  )
}

const HINT_MESH = {
  football: FootballHint,
  films: FilmsHint,
  gaming: GamingHint,
} satisfies Record<HobbyKind, ComponentType>
