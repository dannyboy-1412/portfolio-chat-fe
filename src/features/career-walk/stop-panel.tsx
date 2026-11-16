import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import type { Chapter } from "@/features/career-walk/chapter"
import { cn } from "@/lib/utils"

export function ChapterBody({ chapter }: { chapter: Chapter }) {
  return (
    <div data-career-stop={chapter.id}>
      <time className="font-mono text-xs uppercase tracking-[0.15em] text-surface-500">
        {chapter.period}
      </time>
      <h2 className="mt-3 font-display text-3xl tracking-tight text-surface-50 sm:text-4xl">
        {chapter.title}
      </h2>
      <p className="mt-1 text-sm font-medium text-surface-200">{chapter.role}</p>
      {chapter.place ? (
        <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-surface-500">
          {chapter.place}
        </p>
      ) : null}
      {chapter.kind === "work" ? (
        <WorkBody chapter={chapter} />
      ) : (
        <EducationBody chapter={chapter} />
      )}
    </div>
  )
}

export function ChapterList({ chapters }: { chapters: readonly Chapter[] }) {
  return (
    <ol className="mt-14 border-t border-surface-800/70">
      {chapters.map((chapter) => (
        <li key={chapter.id} className="border-b border-surface-800/70 py-10 sm:py-12">
          <ChapterBody chapter={chapter} />
        </li>
      ))}
    </ol>
  )
}

export function StopRail({
  stops,
  activeId,
  onSeek,
  onNow,
}: {
  stops: readonly { id: string; label: string; progress: number }[]
  activeId: string
  onSeek: (progress: number) => void
  onNow: () => void
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
      {stops.map((stop) => {
        const active = stop.id === activeId
        return (
          <button
            key={stop.id}
            type="button"
            aria-current={active ? "true" : undefined}
            onClick={() => onSeek(stop.progress)}
            className={cn(
              "inline-flex h-11 items-center font-mono text-xs uppercase tracking-[0.14em] transition-colors",
              active ? "text-glow" : "text-surface-500 hover:text-surface-100",
            )}
          >
            {stop.label}
          </button>
        )
      })}
      <button
        type="button"
        onClick={onNow}
        className="inline-flex h-11 items-center font-mono text-xs uppercase tracking-[0.14em] text-surface-200 transition-colors hover:text-glow"
      >
        Now
      </button>
    </div>
  )
}

function WorkBody({ chapter }: { chapter: Extract<Chapter, { kind: "work" }> }) {
  return (
    <>
      <p className="mt-3 font-mono text-xs text-glow">{chapter.metric}</p>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-surface-400">{chapter.summary}</p>
      <p className="mt-4 font-mono text-xs tracking-wide text-surface-500">
        {chapter.tech.join(" · ")}
      </p>
      {chapter.projects.length > 0 ? (
        <div className="mt-6 border-t border-surface-800/60">
          {chapter.projects.map((project) => (
            <article key={project.slug} className="border-b border-surface-800/60 py-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="font-display text-xl tracking-tight text-surface-50 sm:text-2xl">
                  {project.name}
                </h3>
                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-surface-500">
                  {project.tagline}
                </p>
              </div>
              <Link
                to={`/projects/${project.slug}`}
                className="mt-3 inline-flex h-11 items-center gap-1.5 font-mono text-xs uppercase tracking-[0.15em] text-surface-400 transition-colors hover:text-surface-100"
              >
                Details
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      ) : null}
    </>
  )
}

function EducationBody({ chapter }: { chapter: Extract<Chapter, { kind: "education" }> }) {
  return (
    <>
      {chapter.summary ? (
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-surface-400">{chapter.summary}</p>
      ) : null}
      {chapter.activities ? (
        <p className="mt-4 font-mono text-xs tracking-wide text-surface-500">{chapter.activities}</p>
      ) : null}
      {chapter.highlights.length > 0 ? (
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-surface-400">
          {chapter.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
      ) : null}
    </>
  )
}
