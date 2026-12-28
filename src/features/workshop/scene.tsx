import type { RefObject } from "react"
import { Canvas } from "@react-three/fiber"
import { PCFShadowMap } from "three"
import { Building } from "@/features/workshop/building"
import type { Exhibits } from "@/features/workshop/exhibits"
import { InfrrdRoom } from "@/features/workshop/infrrd-room"
import { Lobby } from "@/features/workshop/lobby"
import { EYE_HEIGHT, LOBBY, type Pose } from "@/features/workshop/plan"
import { Player, type MouseLook, type Whereabouts } from "@/features/workshop/player"

type WorkshopSceneProps = {
  poseRef: RefObject<Pose>
  active: boolean
  exhibits: Exhibits
  onWhereabouts: (whereabouts: Whereabouts) => void
  onMouseLook: (state: MouseLook) => void
  onWalked: () => void
}

export function WorkshopScene({
  poseRef,
  active,
  exhibits,
  onWhereabouts,
  onMouseLook,
  onWalked,
}: WorkshopSceneProps) {
  return (
    <Canvas
      className="touch-none"
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ position: [LOBBY.view.x, EYE_HEIGHT, LOBBY.view.z], near: 0.05, far: 90, fov: 58 }}
    >
      <Building />
      <Lobby />
      <InfrrdRoom exhibits={exhibits} />
      <Player
        poseRef={poseRef}
        active={active}
        onWhereabouts={onWhereabouts}
        onAction={exhibits.act}
        onMouseLook={onMouseLook}
        onWalked={onWalked}
      />
    </Canvas>
  )
}
