import type { To } from "react-router-dom"
import { openRoomById } from "@/features/workshop/plan"
import type { Project } from "@/shared/projects"

export const PLAIN_VERSION: To = { pathname: "/", search: "?view=plain" }

export function plainSection(id: string): To {
  return { pathname: "/", search: "?view=plain", hash: `#${id}` }
}

export function projectReturn(project: Project): { to: To; label: string } {
  const room = openRoomById(project.relatedExperienceId)
  if (room) {
    return { to: { pathname: "/", search: `?at=${room.id}` }, label: "Back to the workshop" }
  }
  return {
    to: plainSection(project.relatedExperienceId ?? "personal"),
    label: "Back to all work",
  }
}
