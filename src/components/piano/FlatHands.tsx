import { Fragment, useEffect, useMemo, useRef, type CSSProperties } from "react"
import { cn } from "@/lib/utils"
import { handModel } from "./hand/model"
import { blendShapes, KEY_PITCH, shapeHand, skeletonOf, type HandShape } from "./hand/poses"
import type { Hand } from "./Keyboard"
import { keyCentre } from "./layout"
import { MoveTrail } from "./MoveTrail"
import { handMoves, MOVE_MS, movesAt, type FingeredNote, type HandMove } from "./moves"
import { planHands, withFingers, type StageNote } from "./stage/plan"

type Props = {
  notes: StageNote[]
  cursor: number
  hands: Hand[]
  drawn: boolean
  keyWidth: number
  keyHeight: number
  room: number
}

const FINGER_MS = 280
const KEYS_ACROSS = 13
const NEARBY_NOTES = 6
const SAME_MOMENT = 0.01
const COLOUR: Record<Hand, string> = { rh: "--ochre", lh: "--olive" }

const TRAIL: Record<Hand, string> = { rh: "text-ochre", lh: "text-olive" }

export default function FlatHands({ notes, hands, drawn, ...rest }: Props) {
  const planned = useMemo(() => withFingers(notes, planHands(notes)), [notes])
  const allMoves = useMemo(() => handMoves(planned), [planned])
  const moves = useMemo(() => movesAt(allMoves, rest.cursor), [allMoves, rest.cursor])
  return hands.map((hand) => {
    const move = moves.find((m) => m.hand === hand)
    return (
      <Fragment key={hand}>
        {drawn && <FlatHand hand={hand} notes={planned} moving={!!move} {...rest} />}
        {move && <FlatTrail key={move.time} move={move} keyWidth={rest.keyWidth} />}
      </Fragment>
    )
  })
}

function FlatTrail({ move, keyWidth }: { move: HandMove; keyWidth: number }) {
  const [start, end] = [move.from, move.to].map((midi) => keyCentre(midi) * keyWidth)
  return (
    <MoveTrail
      move={move}
      className={cn("move-trail-flat z-5", TRAIL[move.hand])}
      style={{ left: Math.min(start, end), width: Math.abs(end - start), "--key": `${keyWidth}px` } as CSSProperties}
    />
  )
}

function played(notes: FingeredNote[], hand: Hand, cursor: number) {
  const own = notes.filter((n) => n.hand === hand)
  const active = own.filter((n) => n.time <= cursor && n.time + n.duration >= cursor)
  const last = own.filter((n) => n.time <= cursor).at(-1) ?? own[0]
  const keys = active.length ? active : own.filter((n) => Math.abs(n.time - last.time) < SAME_MOMENT)
  const centre = own.indexOf(keys[0])
  const nearby = own
    .slice(Math.max(0, centre - NEARBY_NOTES), centre + NEARBY_NOTES + 1)
    .sort((a, b) => Math.abs(own.indexOf(a) - centre) - Math.abs(own.indexOf(b) - centre))
  return { keys, nearby, lit: active.length > 0 }
}

type HandProps = Omit<Props, "hands" | "notes" | "drawn"> & { hand: Hand; notes: FingeredNote[]; moving: boolean }

function FlatHand({ hand, notes, cursor, moving, keyWidth, keyHeight, room }: HandProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const shown = useRef<HandShape | null>(null)

  useEffect(() => {
    const { keys, nearby, lit } = played(notes, hand, cursor)
    if (!keys.length) return
    const side = hand === "rh" ? 1 : -1
    const target = shapeHand(keys, nearby, side, lit, keyHeight / keyWidth)
    const from = shown.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const width = KEYS_ACROSS * keyWidth
    const scale = keyWidth / KEY_PITCH
    let raf = 0
    let stopped = false

    handModel()
      .then((draw) => {
        const started = performance.now()
        const tick = (now: number) => {
          const context = canvas.current?.getContext("2d")
          if (stopped || !context) return
          const k = still || !from ? 1 : Math.min(1, Math.max(0, (now - started) / (moving ? MOVE_MS : FINGER_MS)))
          const shape = from ? blendShapes(from, target, 1 - (1 - k) ** 3) : target
          shown.current = shape
          const left = Math.round(shape.x * side * scale - width / 2)
          const colour = getComputedStyle(context.canvas).getPropertyValue(COLOUR[hand]).trim()
          draw(context, skeletonOf(shape).bones, side, shape.glow, colour, {
            x: left / scale,
            z: 0,
            width,
            height: room,
            scale,
          })
          context.canvas.style.transform = `translateX(${left}px)`
          if (k < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      })
      .catch(() => {})
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
    }
  }, [notes, hand, cursor, moving, keyWidth, keyHeight, room])

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-10"
      style={{ width: KEYS_ACROSS * keyWidth, height: room }}
    />
  )
}
