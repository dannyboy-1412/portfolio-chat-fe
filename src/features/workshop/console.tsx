import { useMemo } from "react"
import type { ExhibitAction } from "@/features/workshop/exhibits"
import type { Point } from "@/features/workshop/plan"
import { Sign } from "@/features/workshop/sign"
import type { SignLine } from "@/features/workshop/textures"
import { tokenColor } from "@/features/workshop/token-color"

export type ConsoleButton = { action: ExhibitAction; x: number; label: readonly SignLine[] }

type ConsoleProps = {
  at: Point
  rotationY?: number
  width: number
  depth: number
  buttons: readonly ConsoleButton[]
  pressed: ExhibitAction | null
}

const BUTTON_WIDTH = 0.72

export function Console({ at, rotationY = 0, width, depth, buttons, pressed }: ConsoleProps) {
  const steel = useMemo(() => tokenColor("steel"), [])
  const stamp = useMemo(() => tokenColor("stamp"), [])
  const paper = useMemo(() => tokenColor("paper"), [])

  return (
    <group position={[at.x, 0, at.z]} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[width - 0.3, 0.92, depth - 0.3]} />
        <meshStandardMaterial color={steel} roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[width - 0.12, 0.04, depth - 0.12]} />
        <meshStandardMaterial color={steel} roughness={0.6} metalness={0.3} />
      </mesh>
      <group position={[0, 0.98, 0]} rotation={[0.38, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width, 0.07, depth]} />
          <meshStandardMaterial color={steel} roughness={0.45} metalness={0.4} />
        </mesh>
        {buttons.map((button) => {
          const down = pressed === button.action
          return (
            <group key={button.action} position={[button.x, 0.035, 0]}>
              <mesh position={[0, 0.008, -0.08]}>
                <cylinderGeometry args={[0.158, 0.158, 0.016, 48]} />
                <meshStandardMaterial color={paper} roughness={0.35} metalness={0.5} />
              </mesh>
              <mesh position={[0, down ? 0.022 : 0.05, -0.08]} castShadow>
                <cylinderGeometry args={[0.125, 0.13, 0.08, 48]} />
                <meshStandardMaterial color={down ? stamp : paper} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.05, 0.02]} userData={{ action: button.action }}>
                <boxGeometry args={[BUTTON_WIDTH, 0.12, 0.56]} />
                <meshBasicMaterial colorWrite={false} depthWrite={false} />
              </mesh>
              <group position={[0, 0.006, 0.18]} rotation={[-Math.PI / 2, 0, 0]}>
                <Sign position={[0, 0, 0]} width={0.74} height={0.13} lines={button.label} align="center" />
              </group>
            </group>
          )
        })}
      </group>
    </group>
  )
}
