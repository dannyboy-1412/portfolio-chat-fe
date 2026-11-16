export type Vec3 = readonly [number, number, number]

type CareerStopBase = {
  id: string
  place: string
  yearStart: number
  anchor: Vec3
}

export type EducationStop = CareerStopBase & {
  kind: "education"
  educationIndex: number
}

export type WorkStop = CareerStopBase & {
  kind: "work"
  experienceId: string
}

export type CareerStop = EducationStop | WorkStop

export const PATH_YEAR_START = 2017
export const PATH_YEAR_END = 2028
export const MIN_STOP_GAP = 0.08
export const NOW_STOP_ID = "deakin"

export const CAREER_STOPS = [
  {
    id: "vit",
    kind: "education",
    educationIndex: 1,
    place: "Vellore",
    yearStart: 2017,
    anchor: [-0.82, -0.22, 0.53],
  },
  {
    id: "wipro",
    kind: "work",
    experienceId: "wipro",
    place: "",
    yearStart: 2021,
    anchor: [-0.48, 0.02, 0.88],
  },
  {
    id: "propellyr",
    kind: "work",
    experienceId: "propellyr",
    place: "",
    yearStart: 2022,
    anchor: [-0.12, 0.28, 0.95],
  },
  {
    id: "mesha",
    kind: "work",
    experienceId: "mesha",
    place: "",
    yearStart: 2024,
    anchor: [0.22, 0.26, 0.94],
  },
  {
    id: "infrrd",
    kind: "work",
    experienceId: "infrrd",
    place: "",
    yearStart: 2025,
    anchor: [0.55, 0.05, 0.83],
  },
  {
    id: "deakin",
    kind: "education",
    educationIndex: 0,
    place: "Victoria",
    yearStart: 2026,
    anchor: [0.84, -0.18, 0.51],
  },
] as const satisfies readonly CareerStop[]
