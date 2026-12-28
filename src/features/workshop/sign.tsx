import { useEffect, useMemo } from "react"
import { signTexture, type SignLine } from "@/features/workshop/textures"

type SignProps = {
  position: [number, number, number]
  rotationY?: number
  width: number
  height: number
  lines: readonly SignLine[]
  align?: "left" | "center"
}

export function Sign({ position, rotationY = 0, width, height, lines, align = "left" }: SignProps) {
  const texture = useMemo(
    () => signTexture(width, height, lines, align),
    [width, height, lines, align],
  )
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <mesh position={position} rotation={[0, rotationY, 0]}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial map={texture} transparent roughness={0.9} depthWrite={false} />
    </mesh>
  )
}
