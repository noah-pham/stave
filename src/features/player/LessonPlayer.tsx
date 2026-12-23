import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ArrowRightIcon, PianoKeysIcon } from "@/components/icons"
import { CheckMark } from "@/components/piano/CheckMark"
import { PianoKeys } from "@/components/piano/PianoKeys"
import type { StagePlayback } from "@/components/piano/stage/Piano3D"
import { canUse3D } from "@/components/piano/stage/support"
import { ListeningBar, ListeningIcon, ListeningStatus, type Feedback } from "@/features/listen/ListeningBar"
import { PianoSetup } from "@/features/listen/PianoSetup"
import { useListening } from "@/features/listen/useListening"
import { useMediaQuery } from "@/hooks/use-media-query"
import { SettingsDialog } from "@/features/settings/SettingsDialog"
import { useWakeLock } from "@/hooks/use-wake-lock"
import type { Lesson, Step } from "@/lessons/types"
import { storage } from "@/lib/storage"
import { smartQuotes } from "@/lib/typography"
import { cn } from "@/lib/utils"
import { expectedFor } from "@/listen/expected"
import type { Heard } from "@/listen/judge"
import { playChord, playMidi, preloadMidis, VELOCITY } from "@/music/audio"
import { midiName, prettyName, toMidi } from "@/music/notes"
import { setSetting, useSettings } from "@/settings/settings"
import { keepAudioAwake, setSoundOn as setAudioOn, wakeAudio } from "@/music/session"
import { ChoiceCards } from "./ChoiceCards"
import {
  flatten,
  isChord,
  lessonWhiteKeys,
  marksFor,
  midisOf,
  momentNotes,
  momentsOf,
  rangeFor,
  stageTimeline,
  windowFor,
  withUpcoming,
} from "./engine"
import { LessonHeader } from "./LessonHeader"
import { NoteStrip } from "./NoteStrip"
import { phraseAt, phrasesOf } from "./phrases"
import { PlaybackControls } from "./PlaybackControls"
import { RichText } from "./RichText"
import { SoundNotice } from "./SoundNotice"
import { StepDrawer, StepSidebar } from "./StepMenu"
import { TipBanners } from "./TipBanners"
import { TurnSideways } from "./TurnSideways"
import { useProgress } from "./useProgress"
import { useReach } from "./useReach"

type Props = { lesson: Lesson; onExit: () => void }

const LOW_LANDSCAPE_QUERY = "(orientation: landscape) and (max-height: 479px)"
const STEPS_KEY = "learn-piano:steps-sidebar"
const MOVE_ON_DELAY = 1400
const SLOW_SPEED = 0.55
const SIDEBAR_QUERY = "(min-width: 1280px) and (min-height: 680px)"

export function LessonPlayer({ lesson, onExit }: Props) {
  const steps = useMemo(() => flatten(lesson), [lesson])
  const { progress, firstVisit, goTo } = useProgress(lesson.id)
  useReach(lesson.id, steps.length, progress.done, firstVisit)
  const stepIndex = Math.max(0, Math.min(progress.step, steps.length - 1))
  const { step, chapterIndex } = steps[stepIndex]
  const chapter = lesson.chapters[chapterIndex]
  const sequence = useMemo(() => step.sequence ?? [], [step])

  const [openedAt] = useState(stepIndex)
  const [momentState, setMomentState] = useState({ step: stepIndex, i: 0 })
  const moment = momentState.step === stepIndex ? momentState.i : 0
  const setMoment = useCallback(
    (v: number | ((current: number) => number)) =>
      setMomentState((prev) => {
        const current = prev.step === stepIndex ? prev.i : 0
        return { step: stepIndex, i: typeof v === "function" ? v(current) : v }
      }),
    [stepIndex],
  )
  useEffect(() => {
    const rh = steps.flatMap(({ step }) => [
      ...(step.focus?.rh ?? []),
      ...(step.sequence ?? []).flatMap((m) => m.rh ?? []),
    ])
    const lh = steps.flatMap(({ step }) => [
      ...(step.focus?.lh ?? []),
      ...(step.sequence ?? []).flatMap((m) => m.lh ?? []),
    ])
    void preloadMidis(rh.map(toMidi), [VELOCITY.note]).then(() => preloadMidis(lh.map(toMidi), [VELOCITY.chord]))
  }, [steps])

  const [playing, setPlaying] = useState(false)
  const hasSidebar = useMediaQuery(SIDEBAR_QUERY)
  const lowLandscape = useMediaQuery(LOW_LANDSCAPE_QUERY)
  const [sidebarOpen, setSidebarOpen] = useState(() => storage.get(STEPS_KEY) !== "closed")
  const [drawerOpen, setDrawerOpen] = useState(false)
  const stepsButton = useRef<HTMLButtonElement>(null)
  const toggleSidebar = useCallback((open: boolean) => {
    setSidebarOpen(open)
    storage.set(STEPS_KEY, open ? "open" : "closed")
  }, [])
  const settings = useSettings()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const slow = settings.speed === "slow"
  const soundOn = settings.sound === "on"
  const movesOnByItself = settings.advance === "on"
  const showUpcoming = settings.upcoming === "on"
  const timers = useRef<number[]>([])
  const [stageFailed, setStageFailed] = useState(false)
  const failStage = useCallback(() => setStageFailed(true), [])
  const show3D = settings.keys === "3d" && !stageFailed && canUse3D()
  const [stagePlayback, setStagePlayback] = useState<StagePlayback | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [stepPlayed, setStepPlayed] = useState(false)
  const feedbackTimer = useRef(0)

  const stopPlayback = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
    setPlaying(false)
    setStagePlayback(null)
  }, [])

  useEffect(() => {
    setStepPlayed(false)
    setFeedback(null)
    return stopPlayback
  }, [stepIndex, stopPlayback])

  const stepRef = useRef(stepIndex)
  useEffect(() => {
    stepRef.current = stepIndex
  }, [stepIndex])
  const expectedSeq = useMemo(
    () => (sequence.length ? sequence.map((_, i) => expectedFor(step, i)) : [expectedFor(step, 0)]),
    [sequence, step],
  )
  const followIndex = stepPlayed ? expectedSeq.length : sequence.length ? moment : 0
  const misses = useRef({ at: -1, n: 0 })

  const spellKey = useCallback(
    (midi: number) => {
      const written = [
        ...(step.focus?.rh ?? []),
        ...(step.focus?.lh ?? []),
        ...sequence.flatMap((m) => [...(m.rh ?? []), ...(m.lh ?? [])]),
      ].find((n) => toMidi(n) % 12 === midi % 12)
      return written ? prettyName(written) : midiName(midi)
    },
    [sequence, step],
  )

  const showFeedback = useCallback((text: string, tone: "ok" | "warn", ms = 2600) => {
    window.clearTimeout(feedbackTimer.current)
    setFeedback({ text, tone })
    feedbackTimer.current = window.setTimeout(() => setFeedback(null), ms)
  }, [])
  useEffect(() => () => window.clearTimeout(feedbackTimer.current), [])

  const goToStep = useCallback(
    (to: number) => {
      const clamped = Math.max(0, Math.min(steps.length - 1, to))
      goTo(clamped, to > stepIndex ? stepIndex : undefined)
    },
    [goTo, stepIndex, steps.length],
  )

  const onAdvance = useCallback(
    (to: number) => {
      if (to < expectedSeq.length) {
        setFeedback(null)
        const at = stepIndex
        window.setTimeout(() => {
          if (stepRef.current === at) setMoment(Math.min(to, sequence.length - 1))
        }, 120)
        return
      }
      if (sequence.length) setMoment(sequence.length - 1)
      setStepPlayed(true)
      const isLast = stepIndex === steps.length - 1
      if (isLast) goTo(stepIndex, stepIndex)
      const movesOn = !isLast && movesOnByItself
      if (movesOn) timers.current.push(window.setTimeout(() => goToStep(stepIndex + 1), MOVE_ON_DELAY))
      if (sequence.length) {
        showFeedback(
          isLast
            ? "Beautiful. That’s the whole piece!"
            : movesOn
              ? "Lovely, that’s the whole run."
              : "Lovely, that’s the whole run. Tap Next.",
          "ok",
          5000,
        )
      } else {
        showFeedback((expectedSeq[0]?.notes.length ?? 0) > 1 ? "Yes, that’s the chord!" : "Yes, that’s the one!", "ok")
      }
    },
    [expectedSeq, goTo, goToStep, movesOnByItself, showFeedback, sequence.length, setMoment, stepIndex, steps.length],
  )

  const onFeedback = useCallback(
    (h: Heard) => {
      const key = stepIndex * 1000 + followIndex
      if (misses.current.at !== key) misses.current = { at: key, n: 0 }
      misses.current.n++
      if (misses.current.n < 2) return
      if (h.kind === "wrong")
        showFeedback(`That sounded like ${midiName(h.heard)}. Try ${spellKey(h.expected)}.`, "warn")
      else if (h.kind === "missing")
        showFeedback(`Almost. I didn’t hear ${h.notes.map(spellKey).join(" and ")}.`, "warn")
    },
    [followIndex, showFeedback, spellKey, stepIndex],
  )

  const onKeyboardPress = useCallback(() => {
    if (playing) stopPlayback()
  }, [playing, stopPlayback])

  const listen = useListening({ seq: expectedSeq, index: followIndex, onAdvance, onFeedback, onKeyboardPress })
  const listeningPaused = !!stagePlayback && listen.source !== "midi"
  useEffect(() => {
    if (listen.engineNote) showFeedback(listen.engineNote, "warn", 4500)
  }, [listen.engineNote, showFeedback])

  useEffect(() => setAudioOn(soundOn), [soundOn])
  useEffect(keepAudioAwake, [])
  useWakeLock()
  useEffect(() => {
    const onHide = () => document.hidden && stopPlayback()
    document.addEventListener("visibilitychange", onHide)
    return () => document.removeEventListener("visibilitychange", onHide)
  }, [stopPlayback])
  const secondsPerBeat = 60 / ((step.tempo ?? lesson.tempo) * (slow ? SLOW_SPEED : 1))
  const timeline = useMemo(
    () => stageTimeline(step, secondsPerBeat, lesson.handPosition),
    [lesson, secondsPerBeat, step],
  )

  const atLastMoment = sequence.length === 0 || moment >= sequence.length - 1
  const phrases = useMemo(() => phrasesOf(sequence), [sequence])
  const phraseIndex = phraseAt(phrases, moment)
  const phrase = phrases[phraseIndex]
  const nextMoment = showUpcoming ? (phrases[phraseIndex + 1]?.start ?? sequence.length) : moment + 1
  const stepFinished = nextMoment >= sequence.length
  const isLastStep = stepIndex === steps.length - 1

  const { pauseFor } = listen
  const playMoment = useCallback(
    (target: Step, i: number) => {
      const { rh, lh } = momentNotes(target, i)
      if (!rh.length && !lh.length) return
      const when = pauseFor(1.2)
      rh.forEach((n) => playMidi(n, when, 0.7))
      if (lh.length) playChord(lh, when, 1.4)
    },
    [pauseFor],
  )

  const turnSoundOn = useCallback(() => {
    setAudioOn(true)
    setSetting("sound", "on")
    wakeAudio()
  }, [])

  const toggleSound = useCallback(() => {
    if (soundOn) {
      stopPlayback()
      setSetting("sound", "off")
      return
    }
    turnSoundOn()
    playMoment(step, moment)
  }, [moment, playMoment, soundOn, step, stopPlayback, turnSoundOn])

  const playNote = useCallback(() => {
    stopPlayback()
    turnSoundOn()
    playMoment(step, moment)
  }, [moment, playMoment, step, stopPlayback, turnSoundOn])

  const touched = useRef({ step: -1, at: -1, keys: new Set<number>() })
  useEffect(() => {
    const touch = touched.current
    if (touch.step === stepIndex && touch.at === followIndex) return
    touched.current = { step: stepIndex, at: followIndex, keys: new Set() }
  }, [followIndex, stepIndex])

  const { flash } = listen
  const pressKey = useCallback(
    (midi: number) => {
      if (playing) stopPlayback()
      if (soundOn) playMidi(midi, pauseFor(1.2), 0.9)
      const touch = touched.current
      const expected = touch.step === stepIndex ? expectedSeq[touch.at] : null
      if (!expected || step.choices) return
      const ok = expected.notes.includes(midi)
      if (!ok && expected.allowed?.includes(midi)) return
      flash([{ midi, ok }])
      if (!ok) return
      touch.keys.add(midi)
      if (!expected.notes.every((n) => touch.keys.has(n))) return
      const to = touch.at + 1
      touched.current = { step: stepIndex, at: to, keys: new Set() }
      onAdvance(to)
    },
    [expectedSeq, flash, onAdvance, pauseFor, playing, soundOn, step, stepIndex, stopPlayback],
  )

  const next = useCallback(() => {
    stopPlayback()
    if (!stepFinished) {
      setMoment(nextMoment)
      if (soundOn) playMoment(step, nextMoment)
      return
    }
    if (isLastStep) {
      goTo(stepIndex, stepIndex)
      onExit()
      return
    }
    goToStep(stepIndex + 1)
    if (soundOn) playMoment(steps[stepIndex + 1].step, 0)
  }, [
    stepFinished,
    goToStep,
    goTo,
    isLastStep,
    nextMoment,
    onExit,
    setMoment,
    playMoment,
    soundOn,
    step,
    stepIndex,
    steps,
    stopPlayback,
  ])

  const back = useCallback(() => {
    stopPlayback()
    setStepPlayed(false)
    if (sequence.length && moment > 0) {
      const to = showUpcoming ? (moment > phrase.start ? phrase : phrases[phraseIndex - 1]).start : moment - 1
      setMoment(to)
      if (soundOn) playMoment(step, to)
      return
    }
    if (stepIndex === 0) return
    goToStep(stepIndex - 1)
    if (soundOn) playMoment(steps[stepIndex - 1].step, 0)
  }, [
    goToStep,
    moment,
    phrase,
    phraseIndex,
    phrases,
    playMoment,
    sequence.length,
    setMoment,
    showUpcoming,
    soundOn,
    step,
    stepIndex,
    steps,
    stopPlayback,
  ])

  const restart = useCallback(() => {
    stopPlayback()
    setMoment(0)
    setStepPlayed(false)
    if (soundOn) playMoment(step, 0)
  }, [setMoment, playMoment, soundOn, step, stopPlayback])

  const playStep = useCallback(() => {
    const wasPlaying = playing
    stopPlayback()
    if (wasPlaying) {
      pauseFor(0.4)
      return
    }
    turnSoundOn()
    if (!sequence.length) {
      const lh = (step.focus?.lh ?? []).map(toMidi)
      const rh = (step.focus?.rh ?? []).map(toMidi)
      const seconds = lh.length ? 1.8 : rh.length * 0.45 + 1
      const when = pauseFor(seconds + 0.8)
      if (lh.length) playChord(lh, when, 1.8)
      rh.forEach((n, i) => playMidi(n, when + (lh.length ? 0 : i * 0.45), 1))
      setStagePlayback({
        startedAt: performance.now(),
        from: timeline.start,
        until: timeline.at[timeline.at.length - 1],
      })
      timers.current.push(window.setTimeout(() => setStagePlayback(null), seconds * 1000))
      return
    }
    const starts: number[] = []
    let t = 0
    for (const m of sequence) {
      starts.push(t)
      t += (m.beats ?? 0.5) * secondsPerBeat
    }
    const chordEnd = (i: number) => {
      const j = sequence.findIndex((m, k) => k > i && m.lh)
      return j === -1 ? t : starts[j]
    }
    const when = pauseFor(t + 1.2)
    setPlaying(true)
    setStagePlayback({ startedAt: performance.now(), from: timeline.start, until: timeline.at[timeline.at.length - 1] })
    sequence.forEach((m, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setMoment(i)
          const { rh, lh } = midisOf(m)
          const dur = Math.max(0.25, (m.rhBeats ?? m.beats ?? 0.5) * secondsPerBeat)
          rh.forEach((n) => playMidi(n, when, dur))
          if (lh.length) playChord(lh, when, Math.max(0.4, chordEnd(i) - starts[i]))
        }, starts[i] * 1000),
      )
    })
    timers.current.push(
      window.setTimeout(
        () => {
          setPlaying(false)
          setStagePlayback(null)
        },
        (t + 0.4) * 1000,
      ),
    )
  }, [pauseFor, playing, secondsPerBeat, sequence, setMoment, step, stopPlayback, timeline, turnSoundOn])

  const menuOpen = (drawerOpen && !hasSidebar) || settingsOpen
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (menuOpen || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      const onControl = !!t?.closest("button, a, input, textarea, select, [role=button], [contenteditable=true]")
      if ((e.key === " " || e.key === "Enter") && onControl) return
      if (e.key === " " || e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault()
        next()
      } else if (e.key === "ArrowLeft") {
        e.preventDefault()
        back()
      } else if (e.key.toLowerCase() === "h") playStep()
      else if (e.key.toLowerCase() === "r") restart()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [back, playStep, next, restart, menuOpen])

  const marks = useMemo(() => {
    const now = marksFor(step, moment)
    return showUpcoming && phrase ? withUpcoming(now, sequence, moment, phrase) : now
  }, [step, moment, showUpcoming, phrase, sequence])
  const { flashes } = listen
  const heard = useMemo(() => {
    if (!stepPlayed || playing || !atLastMoment) return flashes
    const finished = new Map(flashes)
    expectedSeq.at(-1)?.notes.forEach((midi) => finished.set(midi, "ok"))
    return finished
  }, [atLastMoment, expectedSeq, flashes, playing, stepPlayed])
  const cursor = timeline.at[Math.min(moment, timeline.at.length - 1)] ?? 0
  const whiteKeys = useMemo(() => lessonWhiteKeys(steps), [steps])
  const [lowestKey, highestKey] = useMemo(() => windowFor(rangeFor(step), whiteKeys), [step, whiteKeys])
  const moments = useMemo(() => momentsOf(step), [step])
  const progressPercent =
    ((stepIndex + (atLastMoment ? 1 : moment / Math.max(1, sequence.length))) / steps.length) * 100

  const upcoming = sequence[moment + 1]
  const nextLabel = !stepFinished
    ? showUpcoming
      ? "Next phrase"
      : upcoming?.rh || upcoming?.lh?.length === 1
        ? "Next note"
        : "Next chord"
    : isLastStep
      ? "Finish"
      : step.kind === "choose"
        ? "Continue"
        : "Next"
  const canHear = sequence.length > 0 || !!step.focus

  const listensInHeader = lowLandscape && listen.state !== "off" && !listen.error

  const menuProps = { lesson, steps, current: stepIndex, done: progress.done, onJump: (i: number) => goTo(i) }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)]">
      <div
        className={cn(
          "relative mr-[env(safe-area-inset-right)] ml-[env(safe-area-inset-left)] flex min-h-0 flex-1 flex-col [--steps-width:272px]",
          "transition-[padding] ease-(--ease-drawer) motion-reduce:transition-none",
          hasSidebar && sidebarOpen ? "pl-[calc(var(--steps-width)+12px)] duration-300" : "duration-200",
        )}
      >
        {hasSidebar && (
          <StepSidebar
            open={sidebarOpen}
            onOpenChange={(open, byKeyboard) => {
              toggleSidebar(open)
              if (!open && byKeyboard) stepsButton.current?.focus({ preventScroll: true })
            }}
            {...menuProps}
          />
        )}
        <LessonHeader
          chapterTitle={chapter.title}
          stepNumber={stepIndex + 1}
          stepCount={steps.length}
          progressPercent={progressPercent}
          stepsButtonRef={stepsButton}
          stepsOpen={hasSidebar ? sidebarOpen : drawerOpen}
          hasSidebar={hasSidebar}
          onToggleSteps={(byPointer) => {
            if (!hasSidebar) return setDrawerOpen(true)
            if (byPointer) stepsButton.current?.blur()
            toggleSidebar(!sidebarOpen)
          }}
          listenState={listen.state}
          listenIcon={
            listensInHeader ? (
              <ListeningIcon listen={listen} feedback={feedback} className="size-[18px]" />
            ) : (
              listen.source === "midi" && <PianoKeysIcon className="size-[18px]" />
            )
          }
          listenStatus={
            listensInHeader && (
              <ListeningStatus
                {...{ listen, feedback, paused: listeningPaused }}
                className="ml-1.5 shrink-0 max-w-[45%] text-[13px] whitespace-nowrap"
              />
            )
          }
          onToggleListening={() => void listen.toggle()}
          invitesPiano={!listen.known}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onOpenSettings={() => setSettingsOpen(true)}
          onExit={onExit}
        />

        <main className="flex min-h-0 flex-1 flex-col px-(--gutter) pt-1 pb-3 short:pb-2 squat:pt-0 squat:pb-1.5 roomy:py-6">
          <div className="mx-auto flex min-h-0 w-full max-w-(--stage-max) flex-1 flex-col gap-3 landscape:flex-row landscape:gap-5 roomy:my-auto roomy:flex-none roomy:gap-10">
            <section key={step.id} className="flex min-h-0 min-w-0 flex-1 flex-col">
              <h1 className="appear text-[clamp(1.5rem,3.2vw,2.5rem)] leading-[1.1] short:text-[1.375rem] squat:text-[clamp(1.125rem,7dvh,1.5rem)] upright:text-[1.75rem] font-semibold tracking-[-0.025em] text-balance">
                {smartQuotes(step.title)}
              </h1>
              <p className="appear mt-1 max-w-[44ch] [animation-delay:30ms] text-[clamp(0.9375rem,1.7vw,1.125rem)] leading-[1.5] text-ink-muted text-pretty short:mt-0.5 short:leading-[1.35] squat:mt-0 squat:max-w-none squat:text-sm squat:leading-[1.3] portrait:mt-2 roomy:mt-3">
                <RichText text={step.body} />
              </p>

              {step.tips && step.tips.length > 0 && (
                <div
                  className={cn(
                    "appear mt-2 min-h-0 [animation-delay:60ms] short:mt-1 short:flex short:flex-col upright:mt-2.5 upright:flex upright:flex-col roomy:mt-6",
                    step.choices && "short:hidden",
                    (step.choices?.length ?? 0) > 3 && "low:hidden",
                  )}
                >
                  <TipBanners tips={step.tips} />
                </div>
              )}

              {sequence.length > 0 && (
                <div className="appear mt-auto min-w-0 shrink-0 pt-1.5 [animation-delay:60ms] short:pt-0 upright:my-auto roomy:mt-10 roomy:pt-3">
                  <NoteStrip
                    sequence={sequence}
                    current={moment}
                    phraseEnd={showUpcoming && phrase ? phrase.end : sequence.length}
                    onPick={(i) => {
                      stopPlayback()
                      setStepPlayed(false)
                      setMoment(i)
                      if (soundOn) playMoment(step, i)
                    }}
                  />
                </div>
              )}

              {step.choices && (
                <div className="appear mt-auto shrink-0 pt-3 [animation-delay:60ms] squat:pt-1 roomy:mt-8 roomy:pt-0">
                  <ChoiceCards
                    choices={step.choices}
                    onPick={(c) => {
                      const target = steps.findIndex((s) => s.step.id === c.goTo)
                      if (target >= 0) goTo(target, stepIndex)
                    }}
                  />
                </div>
              )}
            </section>

            <aside className="flex shrink-0 flex-col gap-2.5 squat:gap-1.5 landscape:w-[clamp(216px,31vw,330px)] roomy:w-[300px] roomy:mt-1.5 roomy:self-start">
              <PlaybackControls
                playing={playing}
                slow={slow}
                canHear={canHear}
                hasNotes={sequence.length > 0}
                onBack={back}
                onPlay={playStep}
                onPlayNote={playNote}
                noteLabel={isChord(step, moment) ? "Chord" : "Note"}
                onRestart={restart}
                onSlowChange={(on) => setSetting("speed", on ? "slow" : "normal")}
              />
              {!step.choices && (
                <button
                  type="button"
                  onClick={next}
                  className={cn(
                    "group relative mt-auto flex h-14 w-full items-center justify-between overflow-hidden rounded-2xl bg-primary pr-2.5 pl-5 text-left text-primary-foreground",
                    "shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(30,26,22,0.2),0_8px_20px_-10px_rgba(30,26,22,0.55)]",
                    "transition-[transform,box-shadow,background-color] duration-150 ease-(--ease-out) hover:bg-primary/92 active:scale-[0.98]",
                    "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    "landscape:h-[clamp(48px,14dvh,104px)] roomy:mt-1 roomy:h-20",
                    stepPlayed && "ring-4 ring-olive/40",
                  )}
                >
                  <span className="flex flex-col">
                    <span className="text-[17px] leading-tight font-semibold tracking-tight">{nextLabel}</span>
                    <span className="hidden text-xs leading-tight text-primary-foreground/55 roomy:block">Space</span>
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary-foreground/10 transition-transform duration-150 ease-(--ease-out) group-hover:translate-x-0.5">
                    {stepPlayed ? (
                      <CheckMark className="appear size-5 [--appear-rise:0px]" />
                    ) : (
                      <ArrowRightIcon className="size-5" />
                    )}
                  </span>
                </button>
              )}
            </aside>
          </div>
        </main>
      </div>

      <div className="relative flex h-[clamp(100px,40dvh,300px)] short:landscape:h-[max(92px,38dvh,min(44dvh,100dvh-178px))] shrink-0 flex-col bg-(--key-panel) portrait:h-[calc(clamp(224px,39dvh,340px)+env(safe-area-inset-bottom))]">
        {soundOn && <SoundNotice onRestart={() => playMoment(step, moment)} />}
        {!listensInHeader && <ListeningBar listen={listen} feedback={feedback} paused={listeningPaused} />}
        <div className="min-h-0 flex-1">
          <PianoKeys
            from={lowestKey}
            to={highestKey}
            marks={marks}
            heard={heard}
            show3D={show3D}
            lessonWhites={whiteKeys}
            moments={moments}
            current={moment}
            showHand={settings.hands === "on"}
            notes={timeline.notes}
            cursor={cursor}
            playback={stagePlayback}
            onPress={pressKey}
            onFail={failStage}
          />
        </div>
        <TurnSideways moved={stepIndex !== openedAt || moment > 0} />
      </div>

      {listen.setup && (
        <PianoSetup
          start={listen.setup}
          onClose={listen.closeSetup}
          onDone={(r) => {
            listen.closeSetup()
            setSettingsOpen(false)
            void listen.begin(r.source, r.source === "mic" ? r.profile : null)
          }}
        />
      )}

      <SettingsDialog
        open={settingsOpen && !listen.setup}
        onOpenChange={setSettingsOpen}
        listenState={listen.state}
        onToggleSound={toggleSound}
        onToggleListening={() => void listen.toggle()}
        onOpenSetup={listen.openSetup}
      />

      {!hasSidebar && <StepDrawer open={drawerOpen} onOpenChange={setDrawerOpen} {...menuProps} />}
    </div>
  )
}
