import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import type { Crop, Stage } from "@openpiano/stage"
import { cn } from "@/lib/utils"
import type { Hand, KeyMark } from "../Keyboard"
import { cropFor, FRAME_ASPECT, keyAt, keyBackEdge, keyCentreAt, lerpCrop, VIEW, whiteKeyWidth } from "./geometry"
import { KeyLabels } from "./KeyLabels"
import { fadeMarks } from "./marks"
import { spreadLabels } from "./spread"
import type { StageNote } from "./plan"
import poster from "./poster.webp?inline"
import { loadEngine } from "./preload"
import { plateWidth } from "./support"

export type StagePlayback = { startedAt: number; from: number; until: number }

export type Piano3DProps = {
  from: number
  to: number
  marks?: Map<number, KeyMark>
  heard?: Map<number, "ok" | "wrong">
  notes: StageNote[]
  cursor: number
  playback: StagePlayback | null
  showHand?: boolean
  onPress: (midi: number) => void
  onFail?: (error: unknown) => void
}

const COLOUR: Record<Hand | "ok" | "wrong", [number, number, number]> = {
  rh: [0.96, 0.6, 0.28],
  lh: [0.6, 0.64, 0.32],
  ok: [0.44, 0.58, 1],
  wrong: [0.85, 0.3, 0.22],
}
const AMOUNT: Record<KeyMark["state"], number> = { now: 0.92, held: 0.5, next: 0.24, soon: 0.24, later: 0.13 }

const DPR_CAP = 2
const STRIKE = 0.16
const STEP_MOVE_MS = 420
const FRAME_MS = 1000 / 60
const LONGEST_FRAME_MS = 50
const RAIL = { phone: 26, laptop: 38 }
const viewOf = (scene: { width: number; height: number; railHeight: number }) => ({
  width: Math.max(1, scene.width),
  height: Math.max(1, scene.height),
  rail: scene.railHeight,
})
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

type Player = { stage: Stage; planHands: (typeof import("./plan"))["planHands"] }

export function Piano3D({
  from,
  to,
  marks,
  heard,
  notes,
  cursor,
  playback,
  showHand = true,
  onPress,
  onFail,
}: Piano3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const labelsRef = useRef<HTMLDivElement>(null)
  const posterRef = useRef<HTMLImageElement>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  const stage = player?.stage
  const [drawn, setDrawn] = useState(false)
  const [covered, setCovered] = useState(false)

  const sceneRef = useRef({
    t: 0,
    anim: null as null | { from: number; to: number; start: number; dur: number },
    playback: null as StagePlayback | null,
    crop: null as Crop | null,
    cropFrom: null as Crop | null,
    cropTo: null as Crop | null,
    cropStart: 0,
    lastFrame: 0,
    marks: new Float32Array(88 * 4),
    marksTarget: new Float32Array(88 * 4),
    width: 0,
    height: 1,
    keyWidth: 0,
    railHeight: RAIL.phone,
    travel: new Float32Array(88),
    travelTarget: new Float32Array(88),
    raf: 0,
    kick: () => {},
    place: () => {},
  })

  const callbacks = useRef({ onFail })
  useEffect(() => {
    callbacks.current = { onFail }
  })

  useEffect(() => {
    const canvas = canvasRef.current!
    const scene = sceneRef.current
    let disposed = false
    let made: Stage | null = null
    const lost = (e: Event) => {
      e.preventDefault()
      callbacks.current.onFail?.(new Error("WebGL context lost"))
    }
    canvas.addEventListener("webglcontextlost", lost)
    const start = async () => {
      const { createStage, planHands } = await loadEngine()
      if (disposed) return
      const stage = await createStage(canvas, {
        quality: "mobile",
        maxPlateWidth: plateWidth(),
        restScale: 1.5,
        firstAngle: VIEW,
        prefetch: [],
      })
      if (disposed) return stage.dispose()
      made = stage
      setPlayer({ stage, planHands })
    }
    start().catch((err) => !disposed && callbacks.current.onFail?.(err))
    return () => {
      disposed = true
      cancelAnimationFrame(scene.raf)
      canvas.removeEventListener("webglcontextlost", lost)
      made?.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => {
    const scene = sceneRef.current
    let first = true
    if (scene.crop) stage?.setCrop(scene.crop)
    const frame = (now: number) => {
      scene.raf = 0
      const elapsed = scene.lastFrame ? Math.min(LONGEST_FRAME_MS, now - scene.lastFrame) : FRAME_MS
      let busy = false
      if (scene.playback) {
        scene.t = Math.min(scene.playback.until, scene.playback.from + (now - scene.playback.startedAt) / 1000)
        busy = scene.t < scene.playback.until
      } else if (scene.anim) {
        const k = Math.min(1, (now - scene.anim.start) / (scene.anim.dur * 1000))
        scene.t = scene.anim.from + (scene.anim.to - scene.anim.from) * k
        if (k >= 1) scene.anim = null
        else busy = true
      }
      if (scene.cropTo) {
        const k = scene.cropFrom ? Math.min(1, (now - scene.cropStart) / STEP_MOVE_MS) : 1
        const e = 1 - (1 - k) ** 3
        scene.crop = scene.cropFrom ? lerpCrop(scene.cropFrom, scene.cropTo, e) : scene.cropTo
        stage?.setCrop(scene.crop)
        if (k >= 1) {
          scene.cropFrom = null
          scene.cropTo = null
        } else busy = true
      }
      if (stage) busy = drawStage(stage, elapsed) || busy
      placeKeys()
      scene.lastFrame = busy ? now : 0
      if (busy) scene.raf = requestAnimationFrame(frame)
    }
    const drawStage = (stage: Stage, elapsed: number) => {
      let busy = false
      let moving = false
      for (let i = 0; i < 88; i++) {
        const target = scene.travelTarget[i]
        const cur = scene.travel[i]
        if (cur === target) continue
        const step = ((target > cur ? 0.45 : 0.16) * elapsed) / FRAME_MS
        scene.travel[i] = target > cur ? Math.min(target, cur + step) : Math.max(target, cur - step)
        moving = true
      }
      if (moving) {
        stage.setLiveTravel(scene.travel)
        busy = true
      }
      if (fadeMarks(scene.marks, scene.marksTarget, elapsed)) {
        stage.setMarks(scene.marks)
        busy = true
      }
      if (stage.transitioning) busy = true
      stage.frame(scene.t, VIEW)
      if (first) {
        first = false
        setDrawn(true)
      }
      return busy
    }
    let widths = new WeakMap<HTMLElement, { look: string; width: number }>()
    const widthOf = (text: HTMLElement) => {
      const look = `${text.textContent} ${text.className}`
      const known = widths.get(text)
      if (known?.look === look) return known.width
      const width = text.offsetWidth
      widths.set(text, { look, width })
      return width
    }
    const placeKeys = () => {
      const box = labelsRef.current
      const { crop } = scene
      if (!box || !crop) return
      if (posterRef.current) {
        const x = (-crop.x / crop.w) * scene.width
        const y = (-crop.y / crop.h) * scene.height
        posterRef.current.style.transform = `translate(${x}px, ${y}px) scale(${1 / crop.w})`
      }
      const keyWidth = whiteKeyWidth(crop) * scene.width
      const top = Math.max(0, keyBackEdge(crop) * scene.height - scene.railHeight)
      if (Math.abs(keyWidth - scene.keyWidth) > 0.1) {
        scene.keyWidth = keyWidth
        box.style.setProperty("--key", `${keyWidth}px`)
        widths = new WeakMap()
      }
      box.style.transform = `translateY(${top}px)`
      const bottom = (top + scene.railHeight) / scene.height
      const placed = (Array.from(box.children) as HTMLElement[]).map((el) => {
        const x = keyCentreAt(crop, Number(el.dataset.midi), bottom) * scene.width
        el.style.transform = `translateX(${x}px)`
        return { el, x }
      })
      const staying = placed.filter(({ el }) => !el.dataset.leaving)
      const texts = staying.map(({ el }) => el.firstElementChild as HTMLElement)
      const nudges = spreadLabels(
        staying.map(({ el, x }, i) => ({ x, width: widthOf(texts[i]), firm: el.dataset.quiet === undefined })),
      )
      texts.forEach((text, i) => {
        text.style.transform = nudges[i] ? `translateX(${nudges[i]}px)` : ""
      })
    }
    scene.kick = () => {
      if (!scene.raf) scene.raf = requestAnimationFrame(frame)
    }
    scene.place = placeKeys
    scene.kick()
    return () => {
      cancelAnimationFrame(scene.raf)
      scene.raf = 0
      scene.kick = () => {}
    }
  }, [stage])

  useLayoutEffect(() => {
    if (!stage) return
    stage.showHands(showHand)
    sceneRef.current.kick()
  }, [stage, showHand])

  const range = useRef({ from, to })
  useLayoutEffect(() => {
    range.current = { from, to }
  })
  useLayoutEffect(() => {
    const canvas = canvasRef.current!
    const scene = sceneRef.current
    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP)
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
      stage?.size(w, h)
      scene.width = canvas.clientWidth
      scene.height = canvas.clientHeight
      scene.railHeight = scene.height < 200 ? RAIL.phone : RAIL.laptop
      labelsRef.current?.style.setProperty("height", `${scene.railHeight}px`)
      scene.cropFrom = null
      scene.cropTo = null
      scene.crop = cropFor(range.current.from, range.current.to, viewOf(scene))
      stage?.setCrop(scene.crop)
      scene.place()
      scene.kick()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [stage])

  const firstRange = useRef(true)
  useEffect(() => {
    const scene = sceneRef.current
    if (firstRange.current) {
      firstRange.current = false
      return
    }
    scene.cropFrom = reducedMotion() ? null : scene.crop
    scene.cropStart = performance.now()
    scene.cropTo = cropFor(from, to, viewOf(scene))
    scene.kick()
  }, [from, to])

  const planned = useMemo(() => player?.planHands(notes), [player, notes])
  const lastCursor = useRef(cursor)
  const firstNotes = useRef(true)
  useLayoutEffect(() => {
    if (!stage || !planned) return
    stage.setNotes(planned, firstNotes.current || reducedMotion() ? 0 : STEP_MOVE_MS)
    firstNotes.current = false
    lastCursor.current = cursor
    sceneRef.current.anim = null
    sceneRef.current.t = cursor
    sceneRef.current.kick()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, planned])

  useEffect(() => {
    if (!stage) return
    const scene = sceneRef.current
    const prev = lastCursor.current
    lastCursor.current = cursor
    if (scene.playback || prev === cursor) return
    if (reducedMotion()) {
      scene.t = cursor
    } else {
      stage.transition(220)
      scene.anim = { from: Math.max(0, cursor - STRIKE), to: cursor, start: performance.now(), dur: STRIKE }
    }
    scene.kick()
  }, [stage, cursor])

  useEffect(() => {
    if (!stage) return
    const scene = sceneRef.current
    if (playback) {
      scene.anim = null
      scene.playback = playback
    } else if (scene.playback) {
      scene.playback = null
      stage.transition(300)
      scene.t = lastCursor.current
    }
    scene.kick()
  }, [stage, playback])

  useEffect(() => {
    if (!stage) return
    const data = sceneRef.current.marksTarget.fill(0)
    marks?.forEach((m, midi) => {
      if (midi < 21 || midi > 108) return
      data.set([...COLOUR[m.hand], AMOUNT[m.state]], (midi - 21) * 4)
    })
    heard?.forEach((kind, midi) => {
      if (midi < 21 || midi > 108) return
      data.set([...COLOUR[kind], 0.85], (midi - 21) * 4)
    })
    sceneRef.current.kick()
  }, [stage, marks, heard])

  const down = useRef(new Map<number, number>())
  const press = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { crop } = sceneRef.current
    if (!crop) return
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    const midi = keyAt(crop, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
    if (midi == null) return
    down.current.set(e.pointerId, midi)
    onPress(midi)
    sceneRef.current.travelTarget[midi - 21] = 1
    sceneRef.current.kick()
  }
  const release = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const midi = down.current.get(e.pointerId)
    if (midi == null) return
    down.current.delete(e.pointerId)
    sceneRef.current.travelTarget[midi - 21] = 0
    sceneRef.current.kick()
  }

  const redraw = useCallback(() => sceneRef.current.kick(), [])

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040708] [container-type:size]">
      {!covered && (
        <img
          ref={posterRef}
          src={poster}
          alt=""
          draggable={false}
          decoding="sync"
          style={{ aspectRatio: FRAME_ASPECT }}
          className="absolute top-0 left-0 w-full max-w-none origin-top-left select-none"
        />
      )}
      <canvas
        ref={canvasRef}
        className={cn(
          "relative block h-full w-full touch-none transition-opacity duration-300 ease-(--ease-out) select-none",
          drawn ? "opacity-100" : "opacity-0",
        )}
        onTransitionEnd={() => setCovered(true)}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        role="group"
        aria-label="Piano keyboard"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[35%] bg-gradient-to-t from-[#040708] from-25% to-transparent upright:block" />
      <KeyLabels marks={marks} heard={heard} from={from} to={to} boxRef={labelsRef} onChange={redraw} />
    </div>
  )
}
