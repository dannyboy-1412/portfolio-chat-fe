import { useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import type { Exhibits } from "@/features/workshop/exhibits"
import { accuracyPercent } from "@/features/workshop/document-reading"
import type { StationId } from "@/features/workshop/plan"
import { NEW_TAB } from "@/lib/newTab"
import { publicUrl } from "@/lib/publicUrl"
import { PROFILE } from "@/shared/profile"

const CONTROL =
  "inline-flex min-h-11 items-center bg-surface-950 px-4 text-sm text-surface-50 transition-colors hover:text-glow"
const KEYBOARD_ONLY = `sr-only focus:not-sr-only focus:inline-flex focus:min-h-11 focus:items-center focus:bg-surface-950 focus:px-4 focus:text-sm focus:text-surface-50`

type StationLinksProps = {
  station: StationId
  exhibits: Exhibits
}

export function StationLinks({ station, exhibits }: StationLinksProps) {
  const controls = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const index = Number(event.key) - 1
      if (!Number.isInteger(index) || event.repeat) return
      const control = controls.current?.children.item(index)
      if (control instanceof HTMLElement) control.click()
    }
    window.addEventListener("keydown", press)
    return () => window.removeEventListener("keydown", press)
  }, [])

  return (
    <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-20 sm:bottom-6 sm:left-6">
      <div ref={controls} className="flex flex-wrap gap-1.5">
        {station === "document" ? (
          <>
            <button type="button" className={KEYBOARD_ONLY} onClick={() => exhibits.act("whole")}>
              Whole page
            </button>
            <button type="button" className={KEYBOARD_ONLY} onClick={() => exhibits.act("cropped")}>
              Crop each table
            </button>
            <Link {...NEW_TAB} className={CONTROL} to="/projects/document-ai">
              Case study
            </Link>
          </>
        ) : null}
        {station === "dociq" ? (
          <>
            <button type="button" className={KEYBOARD_ONLY} onClick={() => exhibits.act("run-tests")}>
              Run
            </button>
            <Link {...NEW_TAB} className={CONTROL} to="/projects/dociq">
              Case study
            </Link>
          </>
        ) : null}
        {station === "contact" ? (
          <>
            <a className={CONTROL} href={publicUrl(PROFILE.socials.resume)} download={PROFILE.socials.resumeDownloadName}>
              Résumé
            </a>
            <a {...NEW_TAB} className={CONTROL} href={`mailto:${PROFILE.socials.email}`}>
              Email
            </a>
            <a {...NEW_TAB} className={CONTROL} href={PROFILE.socials.linkedin}>
              LinkedIn
            </a>
          </>
        ) : null}
      </div>
      <p aria-live="polite" className="sr-only">
        {announcement(station, exhibits)}
      </p>
    </div>
  )
}

function announcement(station: StationId, { reading, tests }: Exhibits): string {
  if (station === "document" && reading.phase === "done") {
    return `${accuracyPercent(reading.method)}% field accuracy`
  }
  if (station === "dociq" && tests.phase === "done") return "Report ready"
  return ""
}
