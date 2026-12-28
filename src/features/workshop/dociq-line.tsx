import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { MeshStandardMaterial, type Mesh, type SpotLight } from "three"
import { aimLight } from "@/features/workshop/aim-light"
import { Console, type ConsoleButton } from "@/features/workshop/console"
import type { TestRun } from "@/features/workshop/exhibits"
import { DOCIQ_CONSOLE, INFRRD, LINE_LENGTH, LINE_Z, rectCenter } from "@/features/workshop/plan"
import { Sign } from "@/features/workshop/sign"
import {
  COMPARE_STEP,
  DOCUMENT_COUNT,
  documentAt,
  LINE_SECONDS,
  STEPS,
  type DocumentState,
  type Mark,
} from "@/features/workshop/test-line"
import { testDocumentTexture, type SignLine } from "@/features/workshop/textures"
import { tokenColor } from "@/features/workshop/token-color"
import { getProjectBySlug } from "@/shared/projects"

const RAIL_DEPTH = 0.34
const TOP_RAIL = 4.14
const RAIL_PITCH = 0.71
const FASCIA_HEIGHT = 0.19
const STACK_DEPTH = 0.016
const PAGE_WIDTH = 0.38
const PAGE_HEIGHT = 0.5
const DOCUMENTS = Array.from({ length: DOCUMENT_COUNT }, (_, index) => index)
const MARKS: readonly Mark[] = ["none", "right", "wrong"]

const RUN_BUTTON: readonly ConsoleButton[] = [
  { action: "run-tests", x: 0, label: [{ text: "Run", size: 0.1, face: "body", color: "paper" }] },
]

const STEP_LABELS: readonly (readonly SignLine[])[] = STEPS.map((step) => [
  { text: step, size: 0.125, face: "body", color: "ink" },
])

type DociqLineProps = { run: TestRun; onDone: () => void }

export function DociqLine({ run, onDone }: DociqLineProps) {
  const title = useMemo<readonly SignLine[]>(() => {
    const project = getProjectBySlug("dociq")
    if (!project) throw new Error("Missing DocIQ content")
    return [{ text: project.name, size: 0.66, face: "display", color: "ink" }]
  }, [])
  const pages = usePageMaterials()
  const documents = useRef<(Mesh | null)[]>([])
  const lamps = useRef<(MeshStandardMaterial | null)[]>([])
  const light = useRef<SpotLight>(null)
  const clock = useRef({ id: 0, seconds: 0, moving: false, stillFrames: 0 })
  const oak = useMemo(() => tokenColor("oak"), [])
  const steel = useMemo(() => tokenColor("steel"), [])
  const stamp = useMemo(() => tokenColor("stamp"), [])
  const daylight = useMemo(() => tokenColor("daylight"), [])

  useLayoutEffect(() => {
    if (light.current) aimLight(light.current, INFRRD.rect.minX, 2.5, LINE_Z)
    documents.current.forEach((page, index) => {
      if (page) placePage(page, index, documentAt(index, 0), pages)
    })
  }, [pages])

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
    if (run.phase === "running" && run.id !== time.id) {
      time.id = run.id
      time.seconds = 0
      time.moving = true
    }
    if (!time.moving) return

    time.seconds += Math.min(delta, 0.05)
    time.stillFrames = 0
    const busy = new Set<number>()
    documents.current.forEach((page, index) => {
      if (!page) return
      const state = documentAt(index, time.seconds)
      busy.add(state.step)
      placePage(page, index, state, pages)
    })
    const finished = time.seconds >= LINE_SECONDS
    lamps.current.forEach((lamp, step) => {
      if (lamp) lamp.emissiveIntensity = !finished && busy.has(step) ? 1.6 : 0
    })
    if (!finished) return
    time.moving = false
    onDone()
  })

  return (
    <group userData={{ station: "dociq" }}>
      <spotLight
        ref={light}
        position={[-2.4, 6.6, LINE_Z + 2.8]}
        angle={0.62}
        penumbra={0.6}
        intensity={120}
        decay={2}
        color={daylight}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-near={1}
        shadow-camera-far={12}
      />
      <group position={[INFRRD.rect.minX, 0, LINE_Z]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 2.95, 0.01]}>
          <planeGeometry args={[LINE_LENGTH, 4.9]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
        <Sign position={[0, 5, 0.02]} width={LINE_LENGTH} height={0.76} lines={title} />
        {STEPS.map((step, index) => {
          const y = railHeight(index)
          return (
            <group key={step} position={[0, y, 0]}>
              <mesh position={[0, -0.025, RAIL_DEPTH / 2]} castShadow receiveShadow>
                <boxGeometry args={[LINE_LENGTH, 0.05, RAIL_DEPTH]} />
                <meshStandardMaterial color={oak} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.03 - FASCIA_HEIGHT / 2, RAIL_DEPTH + 0.012]} castShadow receiveShadow>
                <boxGeometry args={[LINE_LENGTH, FASCIA_HEIGHT, 0.024]} />
                <meshStandardMaterial color={oak} roughness={0.6} />
              </mesh>
              <Sign
                position={[-LINE_LENGTH / 2 + 0.86, 0.03 - FASCIA_HEIGHT / 2, RAIL_DEPTH + 0.03]}
                width={1.6}
                height={FASCIA_HEIGHT}
                lines={STEP_LABELS[index]}
              />
              <mesh position={[LINE_LENGTH / 2 - 0.13, 0.03 - FASCIA_HEIGHT / 2, RAIL_DEPTH + 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.04, 28]} />
                <meshStandardMaterial
                  ref={(material) => {
                    lamps.current[index] = material
                  }}
                  color={steel}
                  emissive={stamp}
                  emissiveIntensity={0}
                  roughness={0.35}
                />
              </mesh>
              {index > 0 && index <= COMPARE_STEP ? <Gate closed={index === 2} /> : null}
            </group>
          )
        })}
        {DOCUMENTS.map((index) => (
          <mesh
            key={index}
            ref={(mesh) => {
              documents.current[index] = mesh
            }}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[PAGE_WIDTH, PAGE_HEIGHT, 0.012]} />
          </mesh>
        ))}
      </group>
      <Console
        at={rectCenter(DOCIQ_CONSOLE)}
        rotationY={Math.PI / 2}
        width={DOCIQ_CONSOLE.maxZ - DOCIQ_CONSOLE.minZ}
        depth={DOCIQ_CONSOLE.maxX - DOCIQ_CONSOLE.minX}
        buttons={RUN_BUTTON}
        pressed={run.phase === "running" ? "run-tests" : null}
      />
    </group>
  )
}

function Gate({ closed }: { closed: boolean }) {
  const steel = useMemo(() => tokenColor("steel"), [])
  const height = PAGE_HEIGHT + 0.08
  if (closed) {
    return (
      <mesh position={[0, height / 2, RAIL_DEPTH / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.95, height, RAIL_DEPTH + 0.06]} />
        <meshStandardMaterial color={steel} roughness={0.5} metalness={0.35} />
      </mesh>
    )
  }
  return (
    <group>
      {[0.02, RAIL_DEPTH].map((z) => (
        <mesh key={z} position={[0, height / 2, z]} castShadow>
          <boxGeometry args={[0.05, height, 0.03]} />
          <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, height, RAIL_DEPTH / 2]} castShadow>
        <boxGeometry args={[0.05, 0.03, RAIL_DEPTH + 0.03]} />
        <meshStandardMaterial color={steel} roughness={0.5} metalness={0.4} />
      </mesh>
    </group>
  )
}

function usePageMaterials(): Record<Mark, MeshStandardMaterial> {
  const materials = useMemo(
    () => ({
      none: pageMaterial("none"),
      right: pageMaterial("right"),
      wrong: pageMaterial("wrong"),
    }),
    [],
  )
  useEffect(
    () => () => {
      for (const mark of MARKS) {
        materials[mark].map?.dispose()
        materials[mark].dispose()
      }
    },
    [materials],
  )
  return materials
}

function pageMaterial(mark: Mark): MeshStandardMaterial {
  return new MeshStandardMaterial({ map: testDocumentTexture(mark), roughness: 0.9 })
}

function placePage(
  page: Mesh,
  index: number,
  state: DocumentState,
  materials: Record<Mark, MeshStandardMaterial>,
): void {
  const direction = state.step % 2 === 0 ? 1 : -1
  const reach = (LINE_LENGTH - PAGE_WIDTH) / 2
  const y = railHeight(state.step) - state.drop * RAIL_PITCH
  page.position.set(
    direction * (state.along * 2 - 1) * reach,
    y + PAGE_HEIGHT / 2,
    RAIL_DEPTH / 2 + ((DOCUMENT_COUNT - 1) / 2 - index) * STACK_DEPTH,
  )
  page.rotation.set(-0.08, 0, -direction * Math.sin(state.drop * Math.PI) * 0.12)
  page.material = materials[state.mark]
}

function railHeight(step: number): number {
  return TOP_RAIL - step * RAIL_PITCH
}
