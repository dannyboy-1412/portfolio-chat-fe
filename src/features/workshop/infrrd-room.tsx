import { useMemo } from "react"
import { DociqLine } from "@/features/workshop/dociq-line"
import { DocumentExhibit } from "@/features/workshop/document-exhibit"
import type { Exhibits } from "@/features/workshop/exhibits"
import { INFRRD } from "@/features/workshop/plan"
import { Sign } from "@/features/workshop/sign"
import type { SignLine } from "@/features/workshop/textures"
import { tokenColor } from "@/features/workshop/token-color"
import { getExperienceById } from "@/shared/profile"

const SHUTTER_Z = -14.2
const SHUTTER_WIDTH = 3.4
const SHUTTER_HEIGHT = 3
const RIB = 0.15

export function InfrrdRoom({ exhibits }: { exhibits: Exhibits }) {
  const role = useMemo<readonly SignLine[]>(() => {
    const experience = getExperienceById("infrrd")
    if (!experience) throw new Error("Missing INFRRD content")
    return [
      { text: experience.company, size: 1.15, face: "display", color: "ink" },
      { text: experience.role, size: 0.2, face: "body", color: "ink-soft", gap: 0.1 },
      { text: experience.period, size: 0.2, face: "body", color: "ink-soft" },
    ]
  }, [])

  return (
    <group>
      <Skylight />
      <DocumentExhibit run={exhibits.reading} onDone={exhibits.finishReading} />
      <DociqLine run={exhibits.tests} onDone={exhibits.finishTests} />
      <Sign
        position={[INFRRD.rect.maxX - 0.02, 2.2, -9]}
        rotationY={-Math.PI / 2}
        width={4}
        height={2}
        lines={role}
      />
      <Shutter />
    </group>
  )
}

function Skylight() {
  const daylight = useMemo(() => tokenColor("daylight"), [])
  const steel = useMemo(() => tokenColor("steel"), [])
  return (
    <group position={[0, INFRRD.height - 0.02, -14.6]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 2.4]} />
        <meshBasicMaterial color={daylight} toneMapped={false} />
      </mesh>
      {[-3.5, -1.75, 0, 1.75, 3.5].map((x) => (
        <mesh key={x} position={[x, -0.05, 0]}>
          <boxGeometry args={[0.05, 0.12, 2.45]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      {[-1.2, 1.2].map((z) => (
        <mesh key={z} position={[0, -0.05, z]}>
          <boxGeometry args={[7.05, 0.12, 0.05]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

const SHUTTER_NAME: readonly SignLine[] = [
  { text: "Mesha", size: 0.62, face: "display", color: "ink" },
]

function Shutter() {
  const steel = useMemo(() => tokenColor("steel"), [])
  const shutter = useMemo(() => tokenColor("shutter"), [])
  const ribs = Array.from({ length: Math.floor(SHUTTER_HEIGHT / RIB) }, (_, index) => index)
  return (
    <group position={[INFRRD.rect.maxX, 0, SHUTTER_Z]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, SHUTTER_HEIGHT / 2, 0.02]} receiveShadow>
        <boxGeometry args={[SHUTTER_WIDTH, SHUTTER_HEIGHT, 0.04]} />
        <meshStandardMaterial color={steel} roughness={0.6} metalness={0.3} />
      </mesh>
      {ribs.map((index) => (
        <mesh
          key={index}
          position={[0, (index + 0.5) * RIB, 0.03]}
          rotation={[0, 0, Math.PI / 2]}
          scale={[1, 1, 0.6]}
          receiveShadow
        >
          <cylinderGeometry args={[RIB / 2, RIB / 2, SHUTTER_WIDTH, 14, 1]} />
          <meshStandardMaterial color={shutter} roughness={0.5} metalness={0.2} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (SHUTTER_WIDTH / 2 + 0.05), SHUTTER_HEIGHT / 2, 0.06]} castShadow>
          <boxGeometry args={[0.1, SHUTTER_HEIGHT, 0.14]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, SHUTTER_HEIGHT + 0.14, 0.12]} castShadow>
        <boxGeometry args={[SHUTTER_WIDTH + 0.2, 0.3, 0.26]} />
        <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
      </mesh>
      <Sign position={[0, SHUTTER_HEIGHT + 0.72, 0.02]} width={SHUTTER_WIDTH} height={0.7} lines={SHUTTER_NAME} />
    </group>
  )
}
