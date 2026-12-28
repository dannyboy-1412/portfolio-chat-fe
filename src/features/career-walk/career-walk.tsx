import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { chapterForStop } from "@/features/career-walk/chapter"
import { progressForStopId } from "@/features/career-walk/path"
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
  const [params] = useSearchParams()
  const resume = progressForStopId(params.get("at"))
  const [started, setStarted] = useState(resume !== null)
  const [place, setPlace] = useState<WorldPlace | null>(null)
  const originProgress = resume ?? 0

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
        <CareerScene started={started} originProgress={originProgress} onArrive={setPlace} />
      </Suspense>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-4 sm:px-6">
        <p className="flex h-11 min-w-0 items-center truncate font-mono text-[11px] uppercase tracking-[0.14em] text-surface-100 sm:tracking-[0.2em]">
          {PROFILE.name}
        </p>
        <div className="pointer-events-auto flex shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-surface-100 sm:tracking-[0.16em]">
          <SoundToggle />
          <a className="inline-flex h-11 items-center px-2 hover:text-glow" href={PROFILE.socials.github}>
            GitHub
          </a>
          <a className="inline-flex h-11 items-center px-2 hover:text-glow" href={PROFILE.socials.linkedin}>
            LinkedIn
          </a>
          <a className="inline-flex h-11 items-center px-2 hover:text-glow" href={`mailto:${PROFILE.socials.email}`}>
            Email
          </a>
        </div>
      </div>
      {started ? (
        <p className="pointer-events-none absolute bottom-6 left-1/2 z-30 -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.16em] text-surface-100">
          W S to walk. A D to shift.
        </p>
      ) : (
        <button
          type="button"
          className="absolute inset-0 z-10 cursor-pointer"
          onClick={() => setStarted(true)}
        >
          <span
            className="absolute left-1/2 top-[14%] -translate-x-1/2 font-display text-5xl text-surface-50 sm:text-6xl"
            style={{ textShadow: "0 1px 16px hsl(var(--surface-950))" }}
          >
            Click to start
          </span>
        </button>
      )}
      {started && place ? <StopReadout place={place} /> : null}
    </section>
  )
}

function SoundToggle() {
  const [playing, setPlaying] = useState(false)
  useAmbient(playing)

  return (
    <button
      type="button"
      aria-pressed={playing}
      className="inline-flex h-11 items-center px-2 hover:text-glow"
      onClick={() => setPlaying((value) => !value)}
    >
      {playing ? "Mute" : "Sound"}
    </button>
  )
}

function useAmbient(playing: boolean) {
  const bed = useRef<AmbientBed | null>(null)

  useEffect(() => {
    if (!playing) {
      bed.current?.quiet()
      return
    }
    const current = bed.current ?? createAmbientBed()
    bed.current = current
    current.play()
  }, [playing])

  useEffect(() => {
    return () => bed.current?.close()
  }, [])
}

type AmbientBed = {
  play: () => void
  quiet: () => void
  close: () => void
}

function createAmbientBed(): AmbientBed {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)

  const low = context.createOscillator()
  low.type = "sine"
  low.frequency.value = 98
  const mid = context.createOscillator()
  mid.type = "triangle"
  mid.frequency.value = 146.8
  const midGain = context.createGain()
  midGain.gain.value = 0.28
  low.connect(master)
  mid.connect(midGain)
  midGain.connect(master)
  low.start()
  mid.start()

  const setGain = (value: number) => {
    const now = context.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.linearRampToValueAtTime(value, now + 0.35)
  }

  return {
    play() {
      void context.resume()
      setGain(0.04)
    },
    quiet() {
      setGain(0)
    },
    close() {
      setGain(0)
      window.setTimeout(() => void context.close(), 400)
    },
  }
}

function StopReadout({ place }: { place: WorldPlace }) {
  return (
    <div
      className="pointer-events-none absolute left-4 top-[22%] z-20 max-w-md sm:left-6"
      style={{ textShadow: "0 1px 16px hsl(var(--surface-950))" }}
    >
      <p className="font-display text-4xl text-surface-50 sm:text-5xl">{place.title}</p>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-glow">{place.role}</p>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-surface-300">{place.period}</p>
      {place.line ? <p className="mt-3 max-w-sm text-sm leading-relaxed text-surface-100">{place.line}</p> : null}
      {place.projects.length > 0 ? (
        <div className="mt-3 flex gap-x-4 overflow-x-auto">
          {place.projects.map((project) => (
            <Link
              key={project.slug}
              to={`/projects/${project.slug}`}
              className="pointer-events-auto inline-flex h-11 items-center gap-1.5 font-mono text-xs uppercase tracking-[0.15em] text-surface-100 transition-colors hover:text-glow"
            >
              {project.name}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          ))}
        </div>
      ) : null}
    </div>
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
