import { useMemo } from "react"
import { BENCH, DOORWAY, LOBBY, ROOMS } from "@/features/workshop/plan"
import { Sign } from "@/features/workshop/sign"
import type { SignLine } from "@/features/workshop/textures"
import { tokenColor } from "@/features/workshop/token-color"
import { PROFILE } from "@/shared/profile"

const NORTH = LOBBY.rect.minZ + 0.02

const NAME: readonly SignLine[] = [
  { text: PROFILE.name, size: 0.92, face: "display", color: "ink" },
]

const WHAT: readonly SignLine[] = [
  { text: PROFILE.headline, size: 0.44, face: "display", color: "ink" },
  { text: PROFILE.yearsExperience, size: 0.15, face: "body", color: "ink-soft", gap: 0.16 },
]

const NOW: readonly SignLine[] = [
  { text: PROFILE.education[0].degree, size: 0.44, face: "display", color: "ink" },
  {
    text: `${PROFILE.education[0].institution}, ${PROFILE.education[0].period}`,
    size: 0.15,
    face: "body",
    color: "ink-soft",
    gap: 0.16,
  },
]

const DIRECTORY: readonly SignLine[] = ROOMS.flatMap((room, index) => [
  {
    text: room.name,
    size: 0.4,
    face: "display",
    color: room.status === "open" ? "ink" : "ink-soft",
    gap: index === 0 ? 0 : 0.1,
  } satisfies SignLine,
  {
    text: room.period,
    size: 0.13,
    face: "body",
    color: "ink-soft",
  } satisfies SignLine,
])

const CONTACT: readonly SignLine[] = [
  { text: "Looking for backend and AI roles", size: 0.24, face: "display", color: "ink" },
  { text: PROFILE.socials.email, size: 0.13, face: "body", color: "ink-soft", gap: 0.1 },
]

export function Lobby() {
  const oak = useMemo(() => tokenColor("oak"), [])
  const steel = useMemo(() => tokenColor("steel"), [])
  const benchX = (BENCH.minX + BENCH.maxX) / 2
  const benchZ = (BENCH.minZ + BENCH.maxZ) / 2
  const benchLength = BENCH.maxZ - BENCH.minZ
  const beams = [-3.8, -1.9, 0, 1.9, 3.8]

  return (
    <group>
      <Sign position={[0, 3.85, NORTH]} width={8} height={1.1} lines={NAME} align="center" />
      <Sign position={[-3.7, 1.75, NORTH]} width={3.6} height={1.6} lines={WHAT} />
      <Sign position={[3.75, 1.75, NORTH]} width={3.4} height={1.6} lines={NOW} />
      <Sign
        position={[LOBBY.rect.maxX - 0.02, 2.3, 0]}
        rotationY={-Math.PI / 2}
        width={3.8}
        height={4.1}
        lines={DIRECTORY}
      />
      <Sign
        position={[0, 1.7, LOBBY.rect.maxZ - 0.02]}
        rotationY={Math.PI}
        width={4.4}
        height={0.8}
        lines={CONTACT}
        align="center"
      />

      <mesh position={[benchX, 0.44, benchZ]} castShadow receiveShadow>
        <boxGeometry args={[BENCH.maxX - BENCH.minX, 0.08, benchLength]} />
        <meshStandardMaterial color={oak} roughness={0.6} />
      </mesh>
      {[-1, 1].map((end) => (
        <mesh key={end} position={[benchX, 0.2, benchZ + end * (benchLength / 2 - 0.4)]} castShadow>
          <boxGeometry args={[0.56, 0.4, 0.07]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      {beams.map((z) => (
        <mesh key={z} position={[0, LOBBY.height - 0.16, z]}>
          <boxGeometry args={[LOBBY.rect.maxX - LOBBY.rect.minX, 0.32, 0.14]} />
          <meshStandardMaterial color={oak} roughness={0.7} />
        </mesh>
      ))}
      <DoorFrame />
    </group>
  )
}

function DoorFrame() {
  const steel = useMemo(() => tokenColor("steel"), [])
  const z = DOORWAY.maxZ + 0.02
  return (
    <group>
      {[DOORWAY.minX, DOORWAY.maxX].map((x) => (
        <mesh key={x} position={[x, DOORWAY.height / 2, z]} castShadow>
          <boxGeometry args={[0.06, DOORWAY.height, 0.08]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, DOORWAY.height, z]} castShadow>
        <boxGeometry args={[DOORWAY.maxX - DOORWAY.minX + 0.06, 0.06, 0.08]} />
        <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
      </mesh>
    </group>
  )
}
