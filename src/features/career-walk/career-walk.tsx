import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from "react"
import { chapterForStop } from "@/features/career-walk/chapter"
import { CAREER_STOPS } from "@/features/career-walk/stops"
import { ChapterList } from "@/features/career-walk/stop-panel"
import type { WorldPlace } from "@/features/career-walk/scene"
import { PROFILE } from "@/shared/profile"

const CareerScene = lazy(() =>
  import("@/features/career-walk/scene").then((module) => ({
    default: module.CareerScene,
  })),
)

export function CareerWalk() {
  const reducedMotion = usePrefersReducedMotion()
  const webgl = useWebglAvailable()
  if (reducedMotion || !webgl) return <CareerWalkStatic />
  return (
    <WebglBoundary fallback={<CareerWalkStatic />}>
      <CareerWalkWorld />
    </WebglBoundary>
  )
}

function CareerWalkStatic() {
  const chapters = CAREER_STOPS.map((stop) => chapterForStop(stop))
  return (
    <section id="experience" data-career-fallback="" className="px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-glow">{PROFILE.name}</p>
        <ChapterList chapters={chapters} />
      </div>
    </section>
  )
}

function CareerWalkWorld() {
  const [started, setStarted] = useState(false)
  const [place, setPlace] = useState<WorldPlace | null>(null)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return (
    <section id="experience" data-career-world="" className="fixed inset-0 z-20 bg-surface-950">
      <Suspense fallback={null}>
        <CareerScene started={started} onArrive={setPlace} />
      </Suspense>
      <p className="pointer-events-none absolute left-6 top-6 font-mono text-[11px] uppercase tracking-[0.2em] text-surface-300">
        {PROFILE.name}
      </p>
      <p className="absolute right-6 top-6 flex gap-4 font-mono text-[11px] uppercase tracking-[0.16em] text-surface-300">
        <a className="hover:text-glow" href={PROFILE.socials.github}>
          GitHub
        </a>
        <a className="hover:text-glow" href={PROFILE.socials.linkedin}>
          LinkedIn
        </a>
        <a className="hover:text-glow" href={`mailto:${PROFILE.socials.email}`}>
          Email
        </a>
      </p>
      {started ? (
        <p className="pointer-events-none absolute bottom-6 left-6 font-mono text-[11px] uppercase tracking-[0.16em] text-surface-400">
          W A S D to walk
        </p>
      ) : (
        <button
          type="button"
          className="absolute inset-0 cursor-pointer"
          onClick={() => setStarted(true)}
        >
          <span className="absolute left-1/2 top-[42%] -translate-x-1/2 font-display text-5xl text-surface-50 sm:text-6xl">
            Click to start
          </span>
        </button>
      )}
      {started && place ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-16 px-6 text-center">
          <p className="font-display text-4xl text-surface-50 sm:text-5xl">{place.title}</p>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-glow">{place.role}</p>
          {place.line ? <p className="mx-auto mt-3 max-w-md text-sm text-surface-300">{place.line}</p> : null}
        </div>
      ) : null}
    </section>
  )
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => setReduced(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])
  return reduced
}

function useWebglAvailable(): boolean {
  const [available, setAvailable] = useState(true)
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas")
      const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl")
      setAvailable(Boolean(context))
    } catch {
      setAvailable(false)
    }
  }, [])
  return available
}

class WebglBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}
