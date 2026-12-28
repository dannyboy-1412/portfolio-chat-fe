import { useCallback, useMemo, useState } from "react"
import type { Method } from "@/features/workshop/document-reading"

export type ReadingRun =
  | { phase: "idle" }
  | { phase: "running"; method: Method; id: number }
  | { phase: "done"; method: Method; id: number }

export type TestRun =
  | { phase: "idle" }
  | { phase: "running"; id: number }
  | { phase: "done"; id: number }

export type ExhibitAction = Method | "run-tests"

export type Exhibits = {
  reading: ReadingRun
  tests: TestRun
  act: (action: ExhibitAction) => void
  finishReading: () => void
  finishTests: () => void
}

export function useExhibits(): Exhibits {
  const [reading, setReading] = useState<ReadingRun>({ phase: "idle" })
  const [tests, setTests] = useState<TestRun>({ phase: "idle" })

  const act = useCallback((action: ExhibitAction) => {
    if (action === "run-tests") {
      setTests((previous) =>
        previous.phase === "running" ? previous : { phase: "running", id: nextId(previous) },
      )
      return
    }
    setReading((previous) => ({ phase: "running", method: action, id: nextId(previous) }))
  }, [])
  const finishReading = useCallback(() => {
    setReading((previous) => (previous.phase === "running" ? { ...previous, phase: "done" } : previous))
  }, [])
  const finishTests = useCallback(() => {
    setTests((previous) => (previous.phase === "running" ? { ...previous, phase: "done" } : previous))
  }, [])

  return useMemo(
    () => ({ reading, tests, act, finishReading, finishTests }),
    [reading, tests, act, finishReading, finishTests],
  )
}

export function isExhibitAction(value: unknown): value is ExhibitAction {
  return value === "whole" || value === "cropped" || value === "run-tests"
}

function nextId(run: ReadingRun | TestRun): number {
  return run.phase === "idle" ? 1 : run.id + 1
}
