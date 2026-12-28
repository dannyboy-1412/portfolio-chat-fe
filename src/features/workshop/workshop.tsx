import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useExhibits } from "@/features/workshop/exhibits"
import { FloorPlan } from "@/features/workshop/floor-plan"
import { LOBBY, openRoomById, type OpenRoom, type Pose } from "@/features/workshop/plan"
import { PlainVersion } from "@/features/workshop/plain-version"
import type { MouseLook, Whereabouts } from "@/features/workshop/player"
import { StationLinks } from "@/features/workshop/station-links"
import { PLAIN_VERSION } from "@/features/workshop/workshop-links"
import { NEW_TAB } from "@/lib/newTab"
import { cn } from "@/lib/utils"
import { PROFILE } from "@/shared/profile"

const WorkshopScene = lazy(async () => {
  const [scene, textures] = await Promise.all([
    import("@/features/workshop/scene"),
    import("@/features/workshop/textures"),
  ])
  await textures.loadCanvasFonts()
  return { default: scene.WorkshopScene }
})

const FADE_MS = 240

export function Workshop() {
  const [params] = useSearchParams()
  const [webgl] = useState(hasWebgl)
  const [reducedMotion] = useState(prefersReducedMotion)
  const view = params.get("view")

  if (!webgl) return <PlainVersion canWalk={false} />
  if (view === "plain" || (reducedMotion && view !== "building")) return <PlainVersion canWalk />
  return (
    <SceneBoundary fallback={<PlainVersion canWalk={false} />}>
      <WalkableWorkshop startRoom={openRoomById(params.get("at"))} />
    </SceneBoundary>
  )
}

function WalkableWorkshop({ startRoom }: { startRoom: OpenRoom | null }) {
  const poseRef = useRef<Pose>({ ...(startRoom ?? LOBBY).view })
  const [entered, setEntered] = useState(startRoom !== null)
  const [planOpen, setPlanOpen] = useState(false)
  const [walked, setWalked] = useState(false)
  const [fading, setFading] = useState(false)
  const [mouseLook, setMouseLook] = useState<MouseLook>("free")
  const [whereabouts, setWhereabouts] = useState<Whereabouts>({ room: "lobby", station: null })
  const exhibits = useExhibits()
  const fadeTimer = useRef(0)
  const active = entered && !planOpen

  const openPlan = useCallback(() => setPlanOpen(true), [])
  const markWalked = useCallback(() => setWalked(true), [])
  const closePlan = useCallback(() => setPlanOpen(false), [])
  const go = useCallback((room: OpenRoom) => {
    setPlanOpen(false)
    setEntered(true)
    setFading(true)
    window.clearTimeout(fadeTimer.current)
    fadeTimer.current = window.setTimeout(() => {
      Object.assign(poseRef.current, room.view)
      setFading(false)
    }, FADE_MS)
  }, [])

  useEffect(() => () => window.clearTimeout(fadeTimer.current), [])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  useEffect(() => {
    if (!active) return
    const press = (event: KeyboardEvent) => {
      if (event.code === "KeyM" && !event.ctrlKey && !event.metaKey) setPlanOpen(true)
    }
    window.addEventListener("keydown", press)
    return () => window.removeEventListener("keydown", press)
  }, [active])

  return (
    <div data-workshop="" data-room={whereabouts.room} className="fixed inset-0 z-20 bg-surface-950">
      <h1 className="sr-only">{PROFILE.name}, software engineer. A walkable workshop.</h1>
      <Suspense
        fallback={
          <p className="absolute inset-0 grid place-items-center font-display text-3xl text-surface-100">
            Opening the workshop
          </p>
        }
      >
        <WorkshopScene
          poseRef={poseRef}
          active={active}
          exhibits={exhibits}
          onWhereabouts={setWhereabouts}
          onMouseLook={setMouseLook}
          onWalked={markWalked}
        />
        {entered ? null : <Entrance onEnter={() => setEntered(true)} />}
      </Suspense>

      <div
        className={cn(
          "pointer-events-none absolute inset-0 z-10 bg-surface-950 transition-opacity duration-200",
          fading ? "opacity-100" : "opacity-0",
        )}
      />

      <nav
        aria-label="Workshop"
        className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 bg-surface-950 px-4 text-sm text-surface-100 sm:px-6"
      >
        <p className="truncate">{PROFILE.name}</p>
        <div className="flex shrink-0 gap-x-5">
          <button type="button" className="h-11 hover:text-glow" onClick={openPlan}>
            Floor plan
          </button>
          <Link {...NEW_TAB} className="hidden h-11 items-center hover:text-glow sm:inline-flex" to={PLAIN_VERSION}>
            Plain version
          </Link>
          <a {...NEW_TAB} className="inline-flex h-11 items-center hover:text-glow" href={`mailto:${PROFILE.socials.email}`}>
            Email
          </a>
        </div>
      </nav>

      {active && mouseLook === "locked" ? (
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface-50 outline outline-1 outline-surface-950"
          aria-hidden
        />
      ) : null}
      {active && whereabouts.station ? (
        <StationLinks station={whereabouts.station} exhibits={exhibits} />
      ) : null}
      {active && !walked && !whereabouts.station ? <ControlsHint mouseLook={mouseLook} /> : null}
      {planOpen ? <FloorPlan poseRef={poseRef} onGo={go} onClose={closePlan} /> : null}
    </div>
  )
}

function Entrance({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 bg-surface-950 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 sm:flex-row sm:justify-center sm:gap-8">
      <button
        type="button"
        onClick={onEnter}
        className="min-h-12 w-full max-w-sm bg-surface-50 px-8 font-display text-2xl text-surface-950 transition-colors hover:bg-glow sm:w-auto"
      >
        Walk in
      </button>
      <Link {...NEW_TAB}
        to={PLAIN_VERSION}
        className="inline-flex min-h-11 items-center text-sm text-surface-100 underline decoration-surface-500 underline-offset-8 hover:text-glow"
      >
        Read the plain version instead
      </Link>
    </div>
  )
}

const MOUSE_HINTS: Record<MouseLook, string> = {
  free: "Click the room to look around. WASD or arrow keys to walk.",
  locked: "WASD to walk, mouse to look, M for the floor plan, Esc to free the cursor.",
  refused: "Drag to look. WASD, arrow keys or a click on the floor to walk.",
}

function ControlsHint({ mouseLook }: { mouseLook: MouseLook }) {
  return (
    <p className="pointer-events-none absolute bottom-0 left-0 z-10 bg-surface-950 px-4 py-3 text-sm text-surface-100 sm:bottom-6 sm:left-6">
      <span className="[@media(hover:hover)]:hidden">Drag to look. Tap the floor to walk.</span>
      <span className="hidden [@media(hover:hover)]:inline">{MOUSE_HINTS[mouseLook]}</span>
    </p>
  )
}

function hasWebgl(): boolean {
  try {
    return document.createElement("canvas").getContext("webgl2") !== null
  } catch {
    return false
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
