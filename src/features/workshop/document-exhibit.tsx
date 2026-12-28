import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import {
  MathUtils,
  PlaneGeometry,
  type BufferGeometry,
  type CanvasTexture,
  type Mesh,
  type MeshStandardMaterial,
  type SpotLight,
} from "three"
import { aimLight } from "@/features/workshop/aim-light"
import { Console, type ConsoleButton } from "@/features/workshop/console"
import {
  accuracyPercent,
  FIELDS,
  readField,
  type Method,
  type Outcome,
} from "@/features/workshop/document-reading"
import type { ReadingRun } from "@/features/workshop/exhibits"
import { CONSOLE, INFRRD, rectCenter, SHEET_Z } from "@/features/workshop/plan"
import {
  ATLAS_COLUMNS,
  ATLAS_ROWS,
  atlasTexture,
  CELL_HEIGHT,
  CELL_WIDTH,
  CROP,
  cropTop,
  SHEET_HEIGHT,
  SHEET_WIDTH,
  sheetTexture,
  slotCenter,
} from "@/features/workshop/sheet"
import { Sign } from "@/features/workshop/sign"
import type { SignLine } from "@/features/workshop/textures"
import { tokenColor } from "@/features/workshop/token-color"
import { getProjectBySlug } from "@/shared/projects"

const SHEET_Y = 3.35
const SCAN_SECONDS = 2.4
const LIFT_SECONDS = 0.8
const VALIDATE_AT = SCAN_SECONDS + LIFT_SECONDS + 0.3
const VALIDATE_SECONDS = 1.1
const FINISH: Record<Method, number> = {
  whole: SCAN_SECONDS + LIFT_SECONDS,
  cropped: VALIDATE_AT + VALIDATE_SECONDS,
}
const CROP_LIFT = 0.7
const CROP_STAGGER = 0.22
const PAGE_DIM = 0.42

type DocumentExhibitProps = { run: ReadingRun; onDone: () => void }

export function DocumentExhibit({ run, onDone }: DocumentExhibitProps) {
  const texts = useMemo(() => exhibitTexts(), [])
  const portrait = useThree((state) => state.size.width < state.size.height)
  const north = INFRRD.rect.minZ + 0.02

  return (
    <group userData={{ station: "document" }}>
      <Sheet run={run} onDone={onDone} />
      <Console
        at={rectCenter(CONSOLE)}
        width={CONSOLE.maxX - CONSOLE.minX}
        depth={CONSOLE.maxZ - CONSOLE.minZ}
        buttons={BUTTONS}
        pressed={run.phase === "idle" ? null : run.method}
      />
      {portrait ? (
        <Sign
          position={[0, SHEET_Y + SHEET_HEIGHT / 2 + 0.36, SHEET_Z]}
          width={3.8}
          height={0.62}
          lines={texts.hanging}
          align="center"
        />
      ) : (
        <Sign position={[-5.1, 4.1, north]} width={3.3} height={3.2} lines={texts.project} />
      )}
      {run.phase === "done" && portrait ? (
        <Sign
          position={[1.75, SHEET_Y + SHEET_HEIGHT / 2 - 0.36, SHEET_Z + 0.03]}
          width={1.3}
          height={0.62}
          lines={PAGE_RESULTS[run.method]}
        />
      ) : null}
      {run.phase === "done" && !portrait ? (
        <Sign position={[4.9, 4.1, north]} width={3.5} height={3.2} lines={texts.results[run.method]} />
      ) : null}
    </group>
  )
}

const PAGE_RESULTS: Record<Method, readonly SignLine[]> = {
  whole: [{ text: `${accuracyPercent("whole")}%`, size: 0.58, face: "display", color: "stamp" }],
  cropped: [{ text: `${accuracyPercent("cropped")}%`, size: 0.58, face: "display", color: "stamp" }],
}

function exhibitTexts(): {
  project: readonly SignLine[]
  hanging: readonly SignLine[]
  results: Record<Method, readonly SignLine[]>
} {
  const project = getProjectBySlug("document-ai")
  if (!project) throw new Error("Missing Document AI content")
  const result = (method: Method): readonly SignLine[] => [
    { text: `${accuracyPercent(method)}%`, size: 1.5, face: "display", color: "paper" },
    { text: "field accuracy", size: 0.24, face: "body", color: "paper", gap: 0.1 },
  ]
  return {
    project: [
      { text: project.name, size: 0.72, face: "display", color: "paper" },
    ],
    hanging: [{ text: project.name, size: 0.56, face: "display", color: "ink" }],
    results: {
      whole: result("whole"),
      cropped: result("cropped"),
    },
  }
}

function tileGeometry(tile: number): BufferGeometry {
  const geometry = new PlaneGeometry(CELL_WIDTH, CELL_HEIGHT)
  const uv = geometry.getAttribute("uv")
  const column = tile % ATLAS_COLUMNS
  const row = Math.floor(tile / ATLAS_COLUMNS)
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, (column + uv.getX(i)) / ATLAS_COLUMNS, 1 - (row + 1 - uv.getY(i)) / ATLAS_ROWS)
  }
  return geometry
}

function cropGeometry(table: number): BufferGeometry {
  const geometry = new PlaneGeometry(CROP.width, CROP.height)
  const uv = geometry.getAttribute("uv")
  for (let i = 0; i < uv.count; i += 1) {
    const x = CROP.left + uv.getX(i) * CROP.width
    const y = cropTop(table) + (1 - uv.getY(i)) * CROP.height
    uv.setXY(i, x / SHEET_WIDTH, 1 - y / SHEET_HEIGHT)
  }
  return geometry
}

type SheetAssets = {
  paper: CanvasTexture
  atlas: CanvasTexture
  right: BufferGeometry[]
  wrong: BufferGeometry[]
  crops: BufferGeometry[]
}

function useSheetAssets(): SheetAssets {
  const assets = useMemo<SheetAssets>(
    () => ({
      paper: sheetTexture(),
      atlas: atlasTexture(),
      right: FIELDS.map((_, index) => tileGeometry(index * 2)),
      wrong: FIELDS.map((_, index) => tileGeometry(index * 2 + 1)),
      crops: [0, 1, 2].map(cropGeometry),
    }),
    [],
  )
  useEffect(
    () => () => {
      assets.paper.dispose()
      assets.atlas.dispose()
      for (const geometry of [...assets.right, ...assets.wrong, ...assets.crops]) geometry.dispose()
    },
    [assets],
  )
  return assets
}

function Sheet({ run, onDone }: DocumentExhibitProps) {
  const assets = useSheetAssets()
  const cells = useRef<(Mesh | null)[]>([])
  const crops = useRef<(Mesh | null)[]>([])
  const beams = useRef<(Mesh | null)[]>([])
  const light = useRef<SpotLight>(null)
  const page = useRef<MeshStandardMaterial>(null)
  const clock = useRef({ id: 0, seconds: 0, finished: true, stillFrames: 0 })
  const stamp = useMemo(() => tokenColor("stamp"), [])
  const steel = useMemo(() => tokenColor("steel"), [])
  const daylight = useMemo(() => tokenColor("daylight"), [])

  useLayoutEffect(() => {
    if (light.current) aimLight(light.current, 0, SHEET_Y - 0.5, SHEET_Z)
  }, [])

  useFrame((_, delta) => {
    const time = clock.current
    const shadow = light.current?.shadow
    if (shadow) {
      shadow.autoUpdate = false
      if (time.stillFrames < 3) {
        shadow.needsUpdate = true
        time.stillFrames += 1
      }
    }
    if (run.phase === "idle") return
    if (run.phase === "running" && run.id !== time.id) {
      time.id = run.id
      time.seconds = 0
      time.finished = false
    }
    if (time.finished) return

    time.seconds += Math.min(delta, 0.05)
    time.stillFrames = 0
    const { method } = run
    const seconds = time.seconds

    crops.current.forEach((crop, table) => {
      if (!crop) return
      const open = method === "cropped" ? ease(seconds / 0.7) : 0
      crop.visible = open > 0
      crop.position.set(
        cropShift(table) * open,
        sheetY(cropTop(table) + CROP.height / 2),
        0.02 + open * CROP_LIFT,
      )
    })
    page.current?.color.setScalar(method === "cropped" ? 1 - ease(seconds / 0.7) * PAGE_DIM : 1)

    beams.current.forEach((beam, index) => {
      if (beam) placeBeam(beam, index, method, seconds)
    })

    FIELDS.forEach((field, index) => {
      const cell = cells.current[index]
      if (!cell) return
      const home = slotCenter(field.slot)
      const depth = method === "whole" ? (field.slot.table * 5 + field.slot.row) / 15 : field.slot.row / 4
      const progress = (seconds - 0.2 - depth * (SCAN_SECONDS - 0.4)) / LIFT_SECONDS
      cell.visible = progress > 0
      if (progress <= 0) return

      const reading = readField(method, field.slot)
      const validated = method === "cropped" && seconds > VALIDATE_AT + (field.slot.row / 4) * VALIDATE_SECONDS
      const outcome = validated ? reading.settled : reading.landed
      const target = outcome.kind === "moved" ? slotCenter(outcome.slot) : home
      const slide = ease((progress - 0.35) / 0.65)
      const lift = ease(progress)
      const base = method === "cropped" ? CROP_LIFT : 0
      const shift = method === "cropped" ? cropShift(field.slot.table) : 0
      cell.position.set(
        MathUtils.lerp(home.x, target.x, slide) + shift,
        MathUtils.lerp(home.y, target.y, slide),
        0.03 + base + lift * (outcome.kind === "right" ? 0.08 : 0.24),
      )
      cell.rotation.z = method === "whole" ? slide * skew(index) : 0
      cell.geometry = cellGeometry(assets, index, outcome, progress)
    })

    if (seconds < FINISH[method]) return
    time.finished = true
    onDone()
  })

  return (
    <group position={[0, SHEET_Y, SHEET_Z]}>
      <spotLight
        ref={light}
        position={[-3.4, 3.3, 5.6]}
        angle={0.78}
        penumbra={0.55}
        intensity={190}
        decay={2}
        color={daylight}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-near={1}
        shadow-camera-far={16}
      />
      <mesh castShadow receiveShadow>
        <boxGeometry args={[SHEET_WIDTH, SHEET_HEIGHT, 0.02]} />
        <meshStandardMaterial color={daylight} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.012]} receiveShadow>
        <planeGeometry args={[SHEET_WIDTH, SHEET_HEIGHT]} />
        <meshStandardMaterial ref={page} map={assets.paper} roughness={0.9} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 2.1, (INFRRD.height - SHEET_Y + SHEET_HEIGHT / 2) / 2, 0]}>
          <cylinderGeometry args={[0.012, 0.012, INFRRD.height - SHEET_Y - SHEET_HEIGHT / 2, 6]} />
          <meshStandardMaterial color={steel} />
        </mesh>
      ))}
      {assets.crops.map((geometry, table) => (
        <mesh
          key={table}
          ref={(mesh) => {
            crops.current[table] = mesh
          }}
          geometry={geometry}
          visible={false}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial map={assets.paper} roughness={0.9} />
        </mesh>
      ))}
      {FIELDS.map((field, index) => (
        <mesh
          key={`${field.slot.table}-${field.slot.row}-${field.slot.col}`}
          ref={(mesh) => {
            cells.current[index] = mesh
          }}
          geometry={assets.right[index]}
          visible={false}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial map={assets.atlas} roughness={0.85} />
        </mesh>
      ))}
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            beams.current[index] = mesh
          }}
          visible={false}
        >
          <boxGeometry args={[1, 0.035, 0.035]} />
          <meshBasicMaterial color={stamp} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function placeBeam(beam: Mesh, index: number, method: Method, seconds: number): void {
  if (method === "whole") {
    beam.visible = index === 0 && seconds < SCAN_SECONDS
    beam.scale.x = SHEET_WIDTH + 0.3
    beam.position.set(0, sheetY(0.9 + (seconds / SCAN_SECONDS) * (SHEET_HEIGHT - 1)), 0.4)
    return
  }
  const scanning = seconds < SCAN_SECONDS
  const validating = seconds >= VALIDATE_AT && seconds < VALIDATE_AT + VALIDATE_SECONDS
  beam.visible = scanning || validating
  const progress = scanning
    ? seconds / SCAN_SECONDS
    : (seconds - VALIDATE_AT) / VALIDATE_SECONDS
  beam.scale.x = CROP.width + 0.1
  beam.position.set(cropShift(index), sheetY(cropTop(index) + progress * CROP.height), CROP_LIFT + 0.4)
}

function cellGeometry(
  assets: SheetAssets,
  index: number,
  outcome: Outcome,
  progress: number,
): BufferGeometry {
  return outcome.kind !== "right" && progress > 0.6 ? assets.wrong[index] : assets.right[index]
}

function cropShift(table: number): number {
  return (table - 1) * CROP_STAGGER
}

function sheetY(fromTop: number): number {
  return SHEET_HEIGHT / 2 - fromTop
}

function skew(index: number): number {
  return Math.sin(index * 12.9) * 0.035
}

function ease(value: number): number {
  return MathUtils.smootherstep(value, 0, 1)
}

const BUTTONS: readonly ConsoleButton[] = [
  {
    action: "whole",
    x: -0.38,
    label: [{ text: "Whole page", size: 0.092, face: "body", color: "paper" }],
  },
  {
    action: "cropped",
    x: 0.38,
    label: [{ text: "Crop each table", size: 0.092, face: "body", color: "paper" }],
  },
]
