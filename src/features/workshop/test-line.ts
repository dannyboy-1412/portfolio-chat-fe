export const STEPS = ["Select files", "Upload", "Process", "Compare", "Report"] as const
export const DOCUMENT_COUNT = 6
export const COMPARE_STEP = 3
export const REPORT_STEP = 4
export const FAILING_DOCUMENT = 3

const RAIL_SECONDS = [0.9, 0.9, 1.5, 1.1, 0.9] as const
const DROP_SECONDS = 0.28
const STAGGER_SECONDS = 0.46
const QUEUE_GAP = 0.05
const REPORT_GAP = 0.155

export type Mark = "none" | "right" | "wrong"
export type DocumentState = { step: number; along: number; drop: number; mark: Mark }

export const LINE_SECONDS =
  STAGGER_SECONDS * (DOCUMENT_COUNT - 1) +
  RAIL_SECONDS.reduce((total, seconds) => total + seconds, 0) +
  DROP_SECONDS * (STEPS.length - 1)

export function documentAt(index: number, seconds: number): DocumentState {
  let left = seconds - index * STAGGER_SECONDS
  if (left <= 0) return { step: 0, along: queueSpot(index), drop: 0, mark: "none" }

  for (let step = 0; step < STEPS.length; step += 1) {
    const railSeconds = RAIL_SECONDS[step]
    const from = step === 0 ? queueSpot(index) : 0
    const to = step === REPORT_STEP ? reportSpot(index) : 1
    if (left <= railSeconds || step === REPORT_STEP) {
      const share = Math.min(left / railSeconds, 1)
      const along = from + (to - from) * (step === REPORT_STEP ? easeOut(share) : share)
      return { step, along, drop: 0, mark: markAt(index, step, along) }
    }
    left -= railSeconds
    if (left <= DROP_SECONDS) {
      return { step, along: 1, drop: (left / DROP_SECONDS) ** 2, mark: markAt(index, step, 1) }
    }
    left -= DROP_SECONDS
  }
  throw new Error("A document left the line")
}

function markAt(index: number, step: number, along: number): Mark {
  if (step < COMPARE_STEP || (step === COMPARE_STEP && along < 0.5)) return "none"
  return index === FAILING_DOCUMENT ? "wrong" : "right"
}

function queueSpot(index: number): number {
  return 0.04 + (DOCUMENT_COUNT - 1 - index) * QUEUE_GAP
}

function reportSpot(index: number): number {
  return 0.5 + ((DOCUMENT_COUNT - 1) / 2 - index) * REPORT_GAP
}

function easeOut(share: number): number {
  return 1 - (1 - share) ** 2
}
