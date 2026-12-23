import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { CheckIcon, MicrophoneIcon, PianoKeysIcon, ShieldCheckIcon, XCircleIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Keyboard, type KeyMark } from "@/components/piano/Keyboard"
import { cn } from "@/lib/utils"
import { Detector } from "@/listen/detector"
import { measureCents } from "@/listen/dsp"
import { MicFailure, MicInput, micErrorText } from "@/listen/mic"
import { findMidiKeyboards, midiSupported } from "@/listen/midi"
import { describeTuning, NoiseMeter, saveProfile, type PianoProfile } from "@/listen/profile"
import { midiName } from "@/music/notes"
import { LevelMeter } from "./LevelMeter"
import { checkVerdict, SetupCheck, type CheckResult } from "./SetupCheck"
import { RecordClip } from "./RecordClip"

type Phase = "intro" | "quiet" | "c" | "a" | "check" | "done" | "error"

type Props = {
  onClose: () => void
  onDone: (result: { source: "mic"; profile: PianoProfile } | { source: "midi" }) => void
}

const QUIET_SECONDS = 3
const TARGETS = { c: 60, a: 69 } as const

export function PianoSetup({ onClose, onDone }: Props) {
  const [phase, setPhase] = useState<Phase>("intro")
  const [error, setError] = useState("")
  const [level, setLevel] = useState(0)
  const [quietLeft, setQuietLeft] = useState(QUIET_SECONDS)
  const [hint, setHint] = useState("")
  const [heardOk, setHeardOk] = useState(false)
  const [midiNames, setMidiNames] = useState<string[]>([])
  const [midiLooked, setMidiLooked] = useState(false)
  const [result, setResult] = useState<PianoProfile | null>(null)
  const [check, setCheck] = useState<CheckResult | null>(null)
  const [checkRun, setCheckRun] = useState(0)

  const mic = useRef<MicInput | null>(null)
  const meter = useRef<NoiseMeter | null>(null)
  const detector = useRef<Detector | null>(null)
  const sampleRate = useRef(48000)
  const tape = useRef<{ data: Float32Array; written: number }>({ data: new Float32Array(1 << 17), written: 0 })
  const phaseRef = useRef<Phase>("intro")
  const centsFound = useRef<number[]>([])
  const noiseRms = useRef(0.002)
  const levelSum = useRef({ sum: 0, n: 0 })
  const ringingNote = useRef<{ start: number; midi: number } | null>(null)
  const detectorOrigin = useRef(0)

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    void findMidiKeyboards().then(setMidiNames)
  }, [])

  useEffect(() => () => mic.current?.stop(), [])

  useEffect(() => {
    if (phase === "intro" || phase === "done" || phase === "error") return
    const t = window.setInterval(() => {
      const { sum, n } = levelSum.current
      levelSum.current = { sum: 0, n: 0 }
      setLevel(n ? Math.min(1, Math.sqrt(Math.sqrt(sum / n)) * 2.2) : 0)
    }, 80)
    return () => window.clearInterval(t)
  }, [phase])

  const onChunk = useCallback((chunk: Float32Array) => {
    const t = tape.current
    for (let i = 0; i < chunk.length; i++) t.data[(t.written + i) & (t.data.length - 1)] = chunk[i]
    t.written += chunk.length
    let s = 0
    for (let i = 0; i < chunk.length; i++) s += chunk[i] * chunk[i]
    levelSum.current.sum += s / chunk.length
    levelSum.current.n++

    const ph = phaseRef.current
    if (ph === "quiet") meter.current?.push(chunk)
    if ((ph === "c" || ph === "a") && detector.current) {
      const target = TARGETS[ph]
      const results = detector.current.push(chunk)
      for (const r of results) {
        if (r.stage !== "early" || ringingNote.current) continue
        if (!r.notes.length) continue
        const top = r.notes[0].midi
        if (top % 12 === target % 12 && Math.abs(top - target) <= 12) {
          ringingNote.current = {
            start: detectorOrigin.current + Math.round(r.time * sampleRate.current),
            midi: target,
          }
          setHint("")
          setHeardOk(true)
        } else {
          setHint(`That sounded like ${midiName(top)}. Look for the key marked on screen.`)
        }
      }
      const w = ringingNote.current
      const len = 16384
      const from = w ? w.start + Math.round(0.12 * sampleRate.current) : 0
      if (w && t.written >= from + len) {
        const frame = new Float32Array(len)
        for (let i = 0; i < len; i++) frame[i] = t.data[(from + i) & (t.data.length - 1)]
        const c = measureCents(frame, sampleRate.current, w.midi)
        ringingNote.current = null
        if (c !== null && Math.abs(c) < 80) centsFound.current.push(c)
        window.setTimeout(() => {
          setHeardOk(false)
          setPhase(ph === "c" ? "a" : "check")
        }, 650)
      }
    }
  }, [])

  const start = async () => {
    setError("")
    try {
      const m =
        mic.current ??
        new MicInput(onChunk, () => {
          setError(micErrorText("lost"))
          setPhase("error")
        })
      mic.current = m
      sampleRate.current = await m.start()
      meter.current = new NoiseMeter(sampleRate.current)
      setQuietLeft(QUIET_SECONDS)
      setPhase("quiet")
    } catch (e) {
      setError(micErrorText(e instanceof MicFailure ? e.reason : "failed"))
      setPhase("error")
    }
  }

  useEffect(() => {
    if (phase !== "quiet") return
    if (quietLeft <= 0) {
      noiseRms.current = meter.current?.result() ?? 0.002
      detector.current = new Detector({ sampleRate: sampleRate.current, noiseRms: noiseRms.current })
      detectorOrigin.current = tape.current.written
      detector.current.range = [40, 84]
      detector.current.expected = [TARGETS.c]
      setPhase("c")
      return
    }
    const t = window.setTimeout(() => setQuietLeft((q) => q - 1), 1000)
    return () => window.clearTimeout(t)
  }, [phase, quietLeft])

  useEffect(() => {
    if (phase !== "c" && phase !== "a") return
    if (detector.current) detector.current.expected = [TARGETS[phase]]
    setHint("")
    const t = window.setTimeout(
      () => setHint("I can’t hear it yet. Play a little louder, or move the phone closer to the strings."),
      9000,
    )
    return () => window.clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== "check" || result) return
    mic.current?.stop()
    const found = centsFound.current
    const cents = found.length ? found.reduce((a, b) => a + b, 0) / found.length : 0
    const p = saveProfile({
      noiseRms: noiseRms.current,
      cents: Math.max(-60, Math.min(60, cents)),
      sampleRate: sampleRate.current,
    })
    setResult(p)
  }, [phase, result])

  const target = phase === "a" ? TARGETS.a : TARGETS.c
  const marks = new Map<number, KeyMark>([[target, { hand: "rh", state: "now", label: phase === "a" ? "A" : "C" }]])
  const stepNumber = { intro: 0, error: 0, quiet: 1, c: 2, a: 3, check: 4, done: 5 }[phase]
  const verdict = check ? checkVerdict(check) : null

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] animate-in fade-in-0 duration-200">
      <header className="flex h-12 shrink-0 items-center gap-2 pr-(--gutter) pl-(--bar-lead)">
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close piano setup">
          <XCircleIcon className="size-[18px]" />
        </Button>
        <span className="text-sm font-medium">Piano setup</span>
        <div className="ml-auto flex gap-1.5 pr-2" aria-label={`Step ${Math.min(stepNumber, 4)} of 4`}>
          {[1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={cn("h-1.5 w-6 rounded-full bg-muted transition-colors", i <= stepNumber && "bg-ink")}
            />
          ))}
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-(--gutter) pb-4 landscape:flex-row landscape:items-center-safe landscape:gap-8 roomy:mx-auto roomy:w-full roomy:max-w-[1024px]">
        <section className="flex min-w-0 flex-1 flex-col gap-2">
          {phase === "intro" && (
            <>
              <SetupTitle>Let me hear your piano</SetupTitle>
              <p className="max-w-[56ch] text-ink-muted text-pretty">
                Put your phone on the music stand, like when you practise. This takes about 30 seconds and you only do
                it once per piano.
              </p>
              <ul className="mt-1 space-y-1.5 text-sm text-ink-muted">
                <li>1. Stay quiet for 3 seconds, so I learn the room.</li>
                <li>2. Play middle C, then the A above it, so I learn your piano’s tuning.</li>
              </ul>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                <ShieldCheckIcon className="size-3.5 text-olive" /> Sound stays on this phone. Nothing is recorded or
                sent.
              </p>
            </>
          )}
          {phase === "error" && (
            <>
              <SetupTitle>I can’t hear yet</SetupTitle>
              <p className="max-w-[56ch] text-ink-muted">{error}</p>
            </>
          )}
          {phase === "quiet" && (
            <>
              <SetupTitle>Stay quiet for a moment</SetupTitle>
              <p className="text-ink-muted">Listening to the room… {Math.max(0, quietLeft)}</p>
            </>
          )}
          {(phase === "c" || phase === "a") && (
            <>
              <SetupTitle>{phase === "c" ? "Play middle C" : "Now play the A above it"}</SetupTitle>
              <p className="max-w-[56ch] text-ink-muted text-pretty">
                {phase === "c"
                  ? "Press it firmly and let it ring. It’s the white key just left of the two black keys nearest the middle."
                  : "Five white keys up from middle C. Press it and let it ring."}
              </p>
              <p className={cn("min-h-5 text-sm", heardOk ? "text-olive-text" : "text-ink-muted")}>
                {heardOk ? (
                  <span className="inline-flex items-center gap-1">
                    <CheckIcon className="size-4" /> Got it, listening to it ring…
                  </span>
                ) : (
                  hint
                )}
              </p>
            </>
          )}
          {phase === "check" && (
            <>
              <SetupTitle>Quick check</SetupTitle>
              <p className="max-w-[56ch] text-ink-muted text-pretty">
                {result ? describeTuning(result.cents) : ""} Now play the keys as they light up, one at a time, then all
                three together.
              </p>
            </>
          )}
          {phase === "done" && verdict && (
            <>
              <SetupTitle>{verdict.title}</SetupTitle>
              <p className="max-w-[56ch] text-ink-muted text-pretty">{verdict.body}</p>
              <RecordClip />
            </>
          )}

          {midiSupported && midiNames.length === 0 && (phase === "intro" || phase === "error") && (
            <button
              type="button"
              className="mt-2 self-start text-sm text-cobalt underline-offset-4 hover:underline"
              onClick={async () => {
                setMidiNames(await findMidiKeyboards(true))
                setMidiLooked(true)
              }}
            >
              {midiLooked
                ? "No digital piano found. Check the cable, then tap to look again."
                : "Digital piano with a cable? Use that instead"}
            </button>
          )}
          {midiNames.length > 0 && (phase === "intro" || phase === "error") && (
            <div className="mt-3 flex max-w-md items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
              <PianoKeysIcon className="size-5 shrink-0 text-ink-muted" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{midiNames[0]} is connected</div>
                <div className="text-xs text-ink-muted">A digital piano needs no setup and is always exact.</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => onDone({ source: "midi" })}>
                Use it
              </Button>
            </div>
          )}
        </section>

        <aside className="flex shrink-0 flex-col items-stretch gap-3 landscape:w-[clamp(220px,34vw,360px)]">
          {(phase === "c" || phase === "a") && (
            <div className="h-[clamp(90px,26dvh,150px)] rounded-xl border border-line bg-[color-mix(in_oklab,var(--paper)_70%,var(--line))] px-1">
              <Keyboard from={phase === "a" ? 57 : 53} to={phase === "a" ? 74 : 67} marks={marks} />
            </div>
          )}
          {phase !== "intro" && phase !== "done" && phase !== "error" && phase !== "check" && (
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <MicrophoneIcon className="size-3.5" />
              <LevelMeter level={level} className="flex-1" />
            </div>
          )}
          {phase === "intro" && (
            <Button onClick={start} className="h-14 rounded-2xl text-base font-semibold">
              <MicrophoneIcon className="size-5" /> Allow microphone
            </Button>
          )}
          {phase === "error" && (
            <Button onClick={start} className="h-14 rounded-2xl text-base font-semibold">
              Try again
            </Button>
          )}
          {phase === "check" && result && (
            <SetupCheck
              key={checkRun}
              profile={result}
              onFinish={(r) => {
                setCheck(r)
                setPhase("done")
              }}
            />
          )}
          {phase === "done" && verdict && !verdict.good && (
            <Button
              variant="outline"
              onClick={() => {
                setCheckRun((n) => n + 1)
                setPhase("check")
              }}
              className="h-12 rounded-2xl"
            >
              Try the check again
            </Button>
          )}
          {phase === "done" && (
            <Button
              onClick={() => result && onDone({ source: "mic", profile: result })}
              className="h-14 rounded-2xl text-base font-semibold"
            >
              Start listening
            </Button>
          )}
          {(phase === "c" || phase === "a") && (
            <Button
              variant="ghost"
              size="sm"
              className="text-ink-muted"
              onClick={() => setPhase(phase === "c" ? "a" : "check")}
            >
              Skip this note
            </Button>
          )}
        </aside>
      </main>
    </div>
  )
}

function SetupTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-[clamp(1.3rem,3vw,2rem)] leading-[1.15] font-semibold tracking-[-0.02em]">{children}</h1>
}
