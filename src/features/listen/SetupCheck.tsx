import { useEffect, useRef, useState } from "react"
import { CheckIcon, XIcon } from "@/components/icons"
import { Keyboard, type KeyMark } from "@/components/piano/Keyboard"
import { cn } from "@/lib/utils"
import type { Expected } from "@/listen/judge"
import { Listener, type Engine } from "@/listen/listener"
import type { PianoProfile } from "@/listen/profile"

const CHECK: { label: string; notes: number[] }[] = [
  { label: "C", notes: [60] },
  { label: "E♭", notes: [63] },
  { label: "G", notes: [67] },
  { label: "C E♭ G together", notes: [60, 63, 67] },
]

export type CheckResult = { heard: number; total: number; engine: Engine | null }

type Props = {
  profile: PianoProfile
  onFinish: (r: CheckResult) => void
}

export function SetupCheck({ profile, onFinish }: Props) {
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<("ok" | "miss" | null)[]>(CHECK.map(() => null))
  const [flashes, setFlashes] = useState<Map<number, "ok" | "wrong">>(new Map())
  const [starting, setStarting] = useState(true)
  const listener = useRef<Listener | null>(null)
  const engine = useRef<Engine | null>(null)
  const done = useRef(false)

  useEffect(() => {
    const seq: Expected[] = CHECK.map((c) => ({ notes: c.notes }))
    const l = new Listener("mic", {
      onAdvance: (to, skipped) => {
        setResults((r) => {
          const next = [...r]
          for (let i = to - 1 - skipped; i < to - 1; i++) if (i >= 0) next[i] = "miss"
          next[to - 1] = "ok"
          return next
        })
        setIndex(to)
      },
      onFeedback: () => {},
      onKeys: (keys) => {
        setFlashes(new Map(keys.map((k) => [k.midi, k.ok ? "ok" : "wrong"])))
        window.setTimeout(() => setFlashes(new Map()), 600)
      },
      onEngine: (e) => (engine.current = e),
    })
    listener.current = l
    l.follow(seq, 0)
    void l.start(profile).then(() => setStarting(false))
    return () => l.stop()
  }, [profile])

  const finish = (r: ("ok" | "miss" | null)[]) => {
    if (done.current) return
    done.current = true
    listener.current?.stop()
    onFinish({ heard: r.filter((x) => x === "ok").length, total: CHECK.length, engine: engine.current })
  }

  useEffect(() => {
    if (index >= CHECK.length) {
      const t = window.setTimeout(() => finish(results), 700)
      return () => window.clearTimeout(t)
    }
  })

  const current = CHECK[Math.min(index, CHECK.length - 1)]
  const marks = new Map<number, KeyMark>(
    current.notes.map((m) => [m, { hand: "rh", state: "now", label: m === 60 ? "C" : m === 63 ? "E♭" : "G" }]),
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {CHECK.map((c, i) => (
          <span
            key={c.label}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
              i === index && "border-ink font-semibold",
              results[i] === "ok" && "border-transparent bg-olive text-[var(--on-hand,white)]",
              results[i] === "miss" && "border-transparent bg-muted text-ink-muted",
              results[i] === null && i !== index && "border-line text-ink-muted",
            )}
          >
            {results[i] === "ok" && <CheckIcon className="size-3.5" />}
            {results[i] === "miss" && <XIcon className="size-3.5" />}
            {c.label}
          </span>
        ))}
      </div>
      <div className="h-[clamp(90px,26dvh,150px)] rounded-xl border border-line bg-[color-mix(in_oklab,var(--paper)_70%,var(--line))] px-1">
        <Keyboard from={57} to={72} marks={index < CHECK.length ? marks : new Map()} heard={flashes} />
      </div>
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span>{starting ? "Getting ready…" : index < CHECK.length ? "Listening…" : "Done"}</span>
        <button type="button" className="underline-offset-4 hover:underline" onClick={() => finish(results)}>
          Finish
        </button>
      </div>
    </div>
  )
}

export function checkVerdict(r: CheckResult): { title: string; body: string; good: boolean } {
  if (r.heard >= 3)
    return {
      title: "All set",
      body: `I heard ${r.heard} of ${r.total}. Now play along: I’ll light up the keys I hear and move on when you get it right.`,
      good: true,
    }
  return {
    title: `I heard ${r.heard} of ${r.total}`,
    body: "Try the phone a bit closer to the strings (on the music stand, screen facing you), open the lid if you can, and play a little firmer. Then try the check again.",
    good: false,
  }
}
