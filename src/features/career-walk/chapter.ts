import { getExperienceById, PROFILE } from "@/shared/profile"
import { getProjectsByExperienceId } from "@/shared/projects"
import type { CareerStop } from "@/features/career-walk/stops"

export type WorkChapter = {
  kind: "work"
  id: string
  label: string
  title: string
  role: string
  place: string
  period: string
  metric: string
  summary: string
  tech: readonly string[]
  projects: readonly { slug: string; name: string; tagline: string }[]
}

export type EducationChapter = {
  kind: "education"
  id: string
  label: string
  title: string
  role: string
  place: string
  period: string
  summary: string
  activities: string
  highlights: readonly string[]
}

export type Chapter = WorkChapter | EducationChapter

export function chapterForStop(stop: CareerStop): Chapter {
  if (stop.kind === "education") {
    const education = PROFILE.education[stop.educationIndex]
    if (!education) {
      throw new Error(`Missing education at index ${stop.educationIndex}`)
    }
    return {
      kind: "education",
      id: stop.id,
      label: education.institution,
      title: education.institution,
      role: education.degree,
      place: stop.place,
      period: education.period,
      summary: education.focus ?? "",
      activities: education.activities ?? "",
      highlights: education.highlights ?? [],
    }
  }

  const experience = getExperienceById(stop.experienceId)
  if (!experience) {
    throw new Error(`Missing experience ${stop.experienceId}`)
  }
  return {
    kind: "work",
    id: stop.id,
    label: experience.company,
    title: experience.company,
    role: experience.role,
    place: stop.place,
    period: experience.period,
    metric: experience.keyMetric,
    summary: experience.summary,
    tech: experience.tech,
    projects: getProjectsByExperienceId(stop.experienceId).map((project) => ({
      slug: project.slug,
      name: project.name,
      tagline: project.tagline,
    })),
  }
}
