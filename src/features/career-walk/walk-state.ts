import { nearestStopIndex } from "@/features/career-walk/path"

export const FULL_PATH_MS = 12_000
export const SNAP_EPSILON = 0.03

export type WalkPhase = "idle" | "walking"

export type WalkState = {
  progress: number
  phase: WalkPhase
  target: number | null
}

export type WalkDirection = -1 | 1

export type WalkAction =
  | { type: "hold"; direction: WalkDirection; dtMs: number }
  | { type: "release"; stopProgresses: readonly number[] }
  | { type: "drag"; deltaProgress: number }
  | { type: "seek"; progress: number }
  | { type: "tick"; dtMs: number }

export const initialWalkState: WalkState = {
  progress: 0,
  phase: "idle",
  target: null,
}

export function walkReducer(state: WalkState, action: WalkAction): WalkState {
  switch (action.type) {
    case "hold":
      return {
        progress: clamp01(state.progress + action.direction * (action.dtMs / FULL_PATH_MS)),
        phase: "walking",
        target: null,
      }
    case "drag":
      return {
        progress: clamp01(state.progress + action.deltaProgress),
        phase: "walking",
        target: null,
      }
    case "seek": {
      const progress = clamp01(action.progress)
      if (progress === state.progress) {
        return { progress, phase: "idle", target: null }
      }
      return { ...state, phase: "walking", target: progress }
    }
    case "tick": {
      if (state.target === null) return state
      const step = action.dtMs / FULL_PATH_MS
      const delta = state.target - state.progress
      if (Math.abs(delta) <= step) {
        return { progress: state.target, phase: "idle", target: null }
      }
      return {
        progress: state.progress + Math.sign(delta) * step,
        phase: "walking",
        target: state.target,
      }
    }
    case "release": {
      const snapped = snappedProgress(action.stopProgresses, state.progress)
      return {
        progress: snapped ?? state.progress,
        phase: "idle",
        target: null,
      }
    }
    default: {
      const unreachable: never = action
      return unreachable
    }
  }
}

function snappedProgress(
  progresses: readonly number[],
  progress: number,
): number | null {
  if (progresses.length === 0) return null
  const index = nearestStopIndex(progresses, progress)
  const stopProgress = progresses[index]
  if (stopProgress === undefined) return null
  if (Math.abs(stopProgress - progress) > SNAP_EPSILON) return null
  return stopProgress
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}
