import { isBlack, toMidi } from "@/music/notes"
import { linesFor } from "./compile"
import { beatsText, checkBars, parseLine, strangers, type Hit } from "./notation"
import type { Draft, DraftStep, Level } from "./schema"

type Note = { where: string; message: string }
export type Review = { errors: Note[]; advice: Note[] }

type Limits = { firstTime: number; stretch: number }
const LIMITS: Record<Level, Limits> = {
  beginner: { firstTime: 8, stretch: 12 },
  early: { firstTime: 12, stretch: 12 },
  intermediate: { firstTime: 16, stretch: 14 },
  advanced: { firstTime: 24, stretch: 16 },
}
const TITLE_MAX = 28
const TEXT_MAX = 95
const TIP_MAX = 75
const WIDEST = 46
const LONGEST = 100_000

const JARGON =
  /\b(ochre|olive|legato|staccato|arpeggi\w*|inversions?|diatonic|cadence|tonic|dominant|syncopat\w*|ostinato|crescendo|diminuendo|anacrusis|enharmonic|triads?|semitones?|eighth[- ]notes?|sixteenth[- ]notes?|quavers?|crotchets?|motifs?|voicings?)\b/i
const FINGER = /\b(thumb|index|middle|ring|pinky|little finger|fingers?)\b/i
const NOTE_NAMES = /(^|[\s:])[A-G][♭♯#b]?([\s·,–-]+[A-G][♭♯#b]?)+(\s|$)/

const keysOf = (notes: string[]) =>
  notes
    .map(toMidi)
    .sort((a, b) => a - b)
    .join()
const sentences = (text: string) => text.split(/[.!?]+(?:\s|$)/).filter(Boolean).length

function musicToPlay(draft: Draft): number {
  const size = (p?: { rh?: string; lh?: string }) => (p?.rh?.length ?? 0) + (p?.lh?.length ?? 0)
  return draft.chapters
    .flatMap((c) => c.steps)
    .reduce((sum, s) => {
      if (s.type !== "play") return sum
      return sum + size(s.notes) + (s.phrases ?? []).reduce((n, id) => n + size(draft.phrases[id]), 0)
    }, 0)
}

export function reviewDraft(draft: Draft): Review {
  if (JSON.stringify(draft).length > LONGEST || musicToPlay(draft) > LONGEST)
    return {
      errors: [{ where: "lesson", message: "There is too much to play in one lesson. Split the piece into two." }],
      advice: [],
    }
  const errors: Note[] = []
  const advice: Note[] = []
  const limits = LIMITS[draft.level]
  const novice = draft.level === "beginner" || draft.level === "early"
  const steps = draft.chapters.flatMap((c) => c.steps)

  for (const [id, phrase] of Object.entries(draft.phrases)) checkMusic(`phrase "${id}"`, phrase)

  function checkMusic(where: string, music: { rh?: string; lh?: string }) {
    const bad: string[] = []
    const parsed = (["rh", "lh"] as const).flatMap((hand) => {
      const text = music[hand]
      if (!text) return []
      const problems: string[] = []
      const line = parseLine(text, problems)
      checkBars(line, draft.time, problems)
      if (!line.hits.length && !problems.length) problems.push("There are no notes in this line.")
      bad.push(...problems.map((p) => `${hand}: ${p}`))
      for (const hit of line.hits) {
        const at = `${hand}: ${hit.notes.join("+")} at beat ${beatsText(hit.at)}`
        const reach = Math.max(...hit.notes.map(toMidi)) - Math.min(...hit.notes.map(toMidi))
        if (hit.notes.length > 5) bad.push(`${at} needs more than five fingers.`)
        else if (reach > limits.stretch)
          advice.push({ where, message: `${at} is a wide stretch for this level. Move or drop a note.` })
        const odd = hit.chord ? strangers(hit.chord, hit.notes) : []
        if (odd.length)
          advice.push({
            where,
            message: `${at} is called ${hit.chord}, but ${odd.join(", ")} is not in that chord. Check the notes or the name.`,
          })
      }
      return [line]
    })
    if (!music.rh && !music.lh) bad.push("Write an rh line, an lh line, or both.")
    if (!bad.length && parsed.length === 2 && Math.abs(parsed[0].ticks - parsed[1].ticks) > 8)
      bad.push(
        `The right hand lasts ${beatsText(parsed[0].ticks)} beats and the left ${beatsText(parsed[1].ticks)}. Make them equal; use R for silence.`,
      )
    errors.push(...bad.map((message) => ({ where, message })))
  }

  const ids = new Map<string, number>()
  steps.forEach((s, i) => {
    if (ids.has(s.id))
      errors.push({ where: `step "${s.id}"`, message: "Two steps share this id. Every step id must be unique." })
    ids.set(s.id, i)
  })
  const chapterIds = draft.chapters.map((c) => c.id)
  chapterIds
    .filter((id, i) => chapterIds.indexOf(id) !== i)
    .forEach((id) => errors.push({ where: `chapter "${id}"`, message: "Two chapters share this id." }))

  const metRight = new Set<string>()
  const metLeft = new Set<string>()
  const used = new Set<string>()

  steps.forEach((step, i) => {
    const where = `step "${step.id}"`
    const fail = (message: string) => errors.push({ where, message })
    const advise = (message: string) => advice.push({ where, message })

    checkWords(step, advise)

    if (step.type === "show") {
      const badKeys = [...(step.rh ?? []), ...(step.lh ?? [])].filter((n) => !/^[A-G](?:#|b)?[0-8]$/.test(n))
      if (badKeys.length) fail(`${badKeys.join(", ")} is not a key name. Write keys like C4, Eb3 or F#5.`)
      else {
        const lit = new Set([...(step.rh ?? []), ...(step.lh ?? [])])
        const lost = Object.keys(step.labels ?? {}).filter((k) => !lit.has(k))
        if (lost.length) fail(`labels name ${lost.join(", ")}, which is not one of the lit keys.`)
        if (step.lh?.length) metLeft.add(keysOf(step.lh))
      }
      return
    }

    if (step.type === "choose") {
      const onward = step.choices.filter((c) => !c.again)
      for (const c of step.choices) {
        const to = ids.get(c.goTo)
        if (to === undefined) fail(`"${c.label}" goes to "${c.goTo}", but there is no step with that id.`)
        else if (c.again && to >= i) fail(`"${c.label}" is marked again, but "${c.goTo}" comes later in the lesson.`)
        else if (!c.again && to <= i) fail(`"${c.label}" goes back to "${c.goTo}". Add "again": true.`)
      }
      if (!onward.length) fail("Every choice goes back. Add one that moves on, or the player is stuck here.")
      else if (onward.length > 1) advise("Offer one way forward. The other choices should practise something again.")
      if (onward.length === step.choices.length) advise("Add a choice that practises the hardest part again.")
      return
    }

    if (!!step.phrases === !!step.notes) return fail('Give either "phrases" or "notes", not both.')
    const missing = (step.phrases ?? []).filter((p) => !Object.hasOwn(draft.phrases, p))
    if (missing.length) return fail(`There is no phrase called ${missing.join(", ")}.`)
    if (step.notes) {
      const before = errors.length
      checkMusic(where, step.notes)
      if (errors.length > before) return
    }
    step.phrases?.forEach((p) => used.add(p))

    const { rh, lh } = linesFor(draft, step)
    const all = [...rh, ...lh].flatMap((h) => h.notes)
    if (!all.length) return fail(`The ${step.hands} hand has nothing to play in this step.`)
    if (step.hands === "both" && (!rh.length || !lh.length))
      fail(`hands is "both", but the ${rh.length ? "left" : "right"} hand has nothing to play.`)
    const offPiano = all.filter((n) => !/^[A-G](?:#|b)?[0-8]$/.test(n) || toMidi(n) < 21 || toMidi(n) > 108)
    if (offPiano.length) return fail(`octaves moves ${offPiano[0]} off the piano.`)
    const span = Math.max(...all.map(toMidi)) - Math.min(...all.map(toMidi))
    if (span > WIDEST)
      advise(
        `This step covers ${Math.round(span / 12)} octaves, too wide for a phone. Bring the hands closer together.`,
      )

    const parts = step.phrases ?? []
    const newRight = parts.filter((p, k) => {
      const line = draft.phrases[p].rh
      return line && !metRight.has(line) && parts.findIndex((q) => draft.phrases[q].rh === line) === k
    })
    const leftHits = parts.length
      ? parts.flatMap((p) => (draft.phrases[p].lh ? parseLine(draft.phrases[p].lh, []).hits : []))
      : lh
    const newLeft = distinct(leftHits).filter((h) => !metLeft.has(keysOf(h.notes)))

    if (step.hands === "both") {
      if (draft.level !== "advanced") {
        if (newRight.length)
          advise(`Teach the right hand of ${newRight.join(", ")} alone before putting hands together.`)
        if (newLeft.length)
          advise(
            `The left hand meets ${newLeft
              .slice(0, 3)
              .map((h) => h.chord ?? h.notes.join("+"))
              .join(", ")} here for the first time. Teach it alone first.`,
          )
      }
    } else {
      const fresh = step.hands === "right" ? newRight.length > 0 : newLeft.length > 0
      const newHits =
        step.hands === "right" && parts.length
          ? newRight.reduce((n, p) => n + parseLine(draft.phrases[p].rh ?? "", []).hits.length, 0)
          : (step.hands === "right" ? rh : lh).length
      const joining = step.hands === "right" && parts.length > newRight.length
      if (step.hands === "right" && newRight.length > 1)
        advise(`Teach ${newRight.join(" and ")} one at a time, then join them.`)
      if (fresh && newHits > limits.firstTime)
        advise(
          `${newHits} notes is a lot to meet at once at this level. Split it into parts of ${limits.firstTime} or fewer.`,
        )
      if (fresh && !joining && novice && !FINGER.test([step.text, ...(step.tips ?? []).map((t) => t.text)].join(" ")))
        advise("This part is new. Say which finger goes on which key.")
    }
    if (step.hands !== "left") parts.forEach((p) => metRight.add(draft.phrases[p].rh ?? ""))
    if (step.hands !== "right") leftHits.forEach((h) => metLeft.add(keysOf(h.notes)))
  })

  const whole = { where: "lesson", message: "" }
  const unused = Object.keys(draft.phrases).filter((p) => !used.has(p))
  if (unused.length) advice.push({ ...whole, message: `No step plays ${unused.join(", ")}. Use or remove it.` })
  if (steps.length > 6 && !steps.some((s) => s.type === "choose"))
    advice.push({
      ...whole,
      message: 'Add a "choose" step after each part, so the player can practise the weak bit again.',
    })
  if (!steps.some((s) => s.type === "play")) advice.push({ ...whole, message: "Nothing is played in this lesson yet." })
  if (steps.at(-1)?.type === "choose")
    errors.push({ ...whole, message: "The last step can't be a choice. End on a step that plays or shows something." })

  function checkWords(step: DraftStep, advise: (m: string) => void) {
    const words = [step.title, step.text, ...(step.tips ?? []).map((t) => t.text)]
    if (step.title.length > TITLE_MAX)
      advise(`The title is ${step.title.length} characters. Keep it under ${TITLE_MAX}.`)
    if (NOTE_NAMES.test(step.title)) advise("Leave note names out of the title. The app already shows the notes.")
    if (step.text.length > TEXT_MAX || sentences(step.text) > 2)
      advise(`Shorten the text to one plain sentence, two at most (under ${TEXT_MAX} characters).`)
    for (const t of step.tips ?? [])
      if (t.text.length > TIP_MAX) advise(`Shorten the tip "${t.text.slice(0, 30)}…" to about 55 characters.`)
    if ((step.tips?.length ?? 0) > 2) advise("Two tips at most. Keep the ones that matter most.")
    if (step.type === "play" && !step.tips?.length) advise("Add a tip about hand placement, movement or rhythm.")
    const jargon = novice && words.map((w) => JARGON.exec(w)?.[0]).find(Boolean)
    if (jargon) advise(`"${jargon}" is a musician's word. Say what to do in plain words.`)
  }

  return { errors, advice }
}

function distinct(hits: Hit[]): Hit[] {
  const seen = new Set<string>()
  return hits.filter((h) => {
    const keys = keysOf(h.notes)
    return !seen.has(keys) && seen.add(keys)
  })
}

export function outline(draft: Draft): string {
  const phrases = Object.entries(draft.phrases).map(([id, p]) => {
    const hands = (["rh", "lh"] as const).flatMap((hand) => {
      if (!p[hand]) return []
      const { hits, ticks } = parseLine(p[hand], [])
      const midis = hits.flatMap((h) => h.notes).sort((a, b) => toMidi(a) - toMidi(b))
      const black = midis.some((n) => isBlack(toMidi(n)))
      return [
        `${hand} ${hits.length} notes, ${beatsText(ticks)} beats, ${midis[0]} to ${midis.at(-1)}${black ? "" : ", white keys only"}`,
      ]
    })
    return `- ${id}: ${hands.join("; ")}`
  })
  const chapters = draft.chapters.map((c) => `- ${c.title}: ${c.steps.map((s) => s.title).join(" > ")}`)
  return `Phrases\n${phrases.join("\n")}\n\nChapters\n${chapters.join("\n")}`
}
