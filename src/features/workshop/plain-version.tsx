import { useEffect, type ReactNode } from "react"
import { Link, useLocation } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { NEW_TAB } from "@/lib/newTab"
import { publicUrl } from "@/lib/publicUrl"
import { EXPERIENCES, PROFILE } from "@/shared/profile"
import { getProjectsByExperienceId, PERSONAL_PROJECTS, type Project } from "@/shared/projects"

const LINK =
  "inline-flex h-11 items-center gap-1.5 text-sm text-surface-200 underline decoration-surface-600 underline-offset-8 transition-colors hover:text-glow hover:decoration-glow"

export function PlainVersion({ canWalk }: { canWalk: boolean }) {
  const { hash } = useLocation()

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <div data-workshop-plain="" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-5xl leading-[1.05] tracking-tight text-surface-50 sm:text-6xl">
        {PROFILE.name}
      </h1>
      <p className="mt-5 max-w-2xl leading-relaxed text-surface-300">{PROFILE.about}</p>
      <div className="mt-6 flex flex-wrap gap-x-6">
        {canWalk ? (
          <Link {...NEW_TAB} className={LINK} to={{ pathname: "/", search: "?view=building" }}>
            Walk through the workshop
          </Link>
        ) : null}
        <a className={LINK} href={publicUrl(PROFILE.socials.resume)} download={PROFILE.socials.resumeDownloadName}>
          Résumé
        </a>
        <a {...NEW_TAB} className={LINK} href={`mailto:${PROFILE.socials.email}`}>
          Email
        </a>
        <a {...NEW_TAB} className={LINK} href={PROFILE.socials.linkedin}>
          LinkedIn
        </a>
        <a {...NEW_TAB} className={LINK} href={PROFILE.socials.github}>
          GitHub
        </a>
      </div>

      <div className="mt-14 border-t border-surface-800/70">
        {EXPERIENCES.map((experience) => (
          <Entry
            key={experience.id}
            id={experience.id}
            title={experience.company}
            detail={`${experience.role}, ${experience.period}`}
          >
            <p className="mt-4 max-w-2xl leading-relaxed text-surface-300">{experience.summary}</p>
            <p className="mt-3 text-sm text-glow">{experience.keyMetric}</p>
            <ProjectLinks projects={getProjectsByExperienceId(experience.id)} />
          </Entry>
        ))}
        <Entry id="personal" title="Personal work" detail="">
          <ProjectLinks projects={PERSONAL_PROJECTS} />
        </Entry>
        {PROFILE.education.map((education) => (
          <Entry
            key={education.institution}
            id={education.institution}
            title={education.institution}
            detail={`${education.degree}, ${education.period}`}
          >
            {"focus" in education ? (
              <p className="mt-4 max-w-2xl leading-relaxed text-surface-300">{education.focus}</p>
            ) : null}
          </Entry>
        ))}
      </div>
    </div>
  )
}

function Entry({
  id,
  title,
  detail,
  children,
}: {
  id: string
  title: string
  detail: string
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-6 border-b border-surface-800/70 py-10">
      <h2 className="font-display text-4xl tracking-tight text-surface-50">{title}</h2>
      {detail ? <p className="mt-1 text-sm text-surface-400">{detail}</p> : null}
      {children}
    </section>
  )
}

function ProjectLinks({ projects }: { projects: readonly Project[] }) {
  if (projects.length === 0) return null
  return (
    <ul className="mt-5">
      {projects.map((project) => (
        <li key={project.slug}>
          <Link {...NEW_TAB}
            to={`/projects/${project.slug}`}
            className="group flex min-h-11 flex-wrap items-baseline gap-x-3 py-2 text-surface-100 hover:text-glow"
          >
            <span className="font-display text-2xl">{project.name}</span>
            <span className="text-sm text-surface-400">{project.tagline}</span>
            <ArrowUpRight className="h-4 w-4 self-center text-surface-500" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}
