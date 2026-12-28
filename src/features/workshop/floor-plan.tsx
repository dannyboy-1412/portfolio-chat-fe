import { useEffect, useRef, type RefObject } from "react"
import { Link } from "react-router-dom"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { NEW_TAB } from "@/lib/newTab"
import { publicUrl } from "@/lib/publicUrl"
import { DOORWAY, ROOMS, type OpenRoom, type Pose, type RoomId } from "@/features/workshop/plan"
import { PLAIN_VERSION, plainSection } from "@/features/workshop/workshop-links"
import { PROFILE } from "@/shared/profile"

const PLAIN_SECTION: Record<RoomId, string> = {
  lobby: PROFILE.education[0].institution,
  infrrd: "infrrd",
  mesha: "mesha",
  propellyr: "propellyr",
  early: "wipro",
  courtyard: "personal",
}

type FloorPlanProps = {
  poseRef: RefObject<Pose>
  onGo: (room: OpenRoom) => void
  onClose: () => void
}

export function FloorPlan({ poseRef, onGo, onClose }: FloorPlanProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const here = poseRef.current

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label="Floor plan"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-surface-950 text-surface-100"
    >
      <div className="mx-auto grid min-h-full max-w-6xl content-center gap-x-16 gap-y-8 px-4 py-16 sm:px-6 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 inline-flex h-11 items-center gap-2 px-3 text-sm text-surface-200 hover:text-glow"
        >
          Close
          <X className="h-4 w-4" aria-hidden />
        </button>
        <svg viewBox="-8 -21 29 36" className="max-h-[42dvh] w-full md:max-h-[76dvh]" aria-hidden>
          {ROOMS.map((room) => {
            const { minX, maxX, minZ, maxZ } = room.rect
            const open = room.status === "open"
            return (
              <g key={room.id}>
                <rect
                  x={minX}
                  y={minZ}
                  width={maxX - minX}
                  height={maxZ - minZ}
                  strokeWidth={0.12}
                  strokeDasharray={open ? undefined : "0.5 0.4"}
                  className={open ? "fill-surface-700 stroke-surface-200" : "fill-none stroke-surface-600"}
                />
                <text
                  x={(minX + maxX) / 2}
                  y={(minZ + maxZ) / 2 + 0.4}
                  textAnchor="middle"
                  fontSize={1.5}
                  className={cn("font-display", open ? "fill-surface-50" : "fill-surface-400")}
                >
                  {room.name}
                </text>
              </g>
            )
          })}
          <rect
            x={DOORWAY.minX}
            y={DOORWAY.minZ - 0.1}
            width={DOORWAY.maxX - DOORWAY.minX}
            height={DOORWAY.maxZ - DOORWAY.minZ + 0.2}
            className="fill-surface-700"
          />
          <g transform={`translate(${here.x} ${here.z}) rotate(${(-here.yaw * 180) / Math.PI})`}>
            <path d="M0 -1.05 L0.62 0.6 L0 0.25 L-0.62 0.6 Z" className="fill-glow" />
          </g>
        </svg>

        <div>
          <h2 className="font-display text-4xl text-surface-50">Floor plan</h2>
          <ul className="mt-5 border-t border-surface-700">
            {ROOMS.map((room) => (
              <li key={room.id} className="border-b border-surface-700">
                {room.status === "open" ? (
                  <button
                    type="button"
                    onClick={() => onGo(room)}
                    className="flex min-h-12 w-full items-center justify-between gap-4 text-left text-surface-50 hover:text-glow"
                  >
                    <span className="font-display text-2xl">{room.name}</span>
                    <span className="text-sm">Go here</span>
                  </button>
                ) : (
                  <Link {...NEW_TAB}
                    to={plainSection(PLAIN_SECTION[room.id])}
                    className="flex min-h-12 items-center justify-between gap-4 text-surface-300 hover:text-glow"
                  >
                    <span className="font-display text-2xl">{room.name}</span>
                    <span className="text-right text-sm">Opens later, read it for now</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-x-6 text-sm text-surface-200">
            <Link {...NEW_TAB} className="inline-flex h-11 items-center hover:text-glow" to={PLAIN_VERSION}>
              Plain version
            </Link>
            <a
              className="inline-flex h-11 items-center hover:text-glow"
              href={publicUrl(PROFILE.socials.resume)}
              download={PROFILE.socials.resumeDownloadName}
            >
              Résumé
            </a>
            <a {...NEW_TAB} className="inline-flex h-11 items-center hover:text-glow" href={`mailto:${PROFILE.socials.email}`}>
              Email
            </a>
            <a {...NEW_TAB} className="inline-flex h-11 items-center hover:text-glow" href={PROFILE.socials.linkedin}>
              LinkedIn
            </a>
            <a {...NEW_TAB} className="inline-flex h-11 items-center hover:text-glow" href={PROFILE.socials.github}>
              GitHub
            </a>
          </div>
        </div>
      </div>
    </dialog>
  )
}
