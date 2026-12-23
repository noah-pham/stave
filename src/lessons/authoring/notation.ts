import { toMidi } from "@/music/notes"

export const TICKS = 960

export type Hit = { at: number; ticks: number; notes: string[]; chord?: string; hint?: string }
export type Line = { hits: Hit[]; ticks: number; bars: number[] }

const TOKEN = /\||[^\s()|]+(?:\([^)]*\))?/g
const EVENT = /^(?:([^=]+)=)?([^:=]+)(?::(\d+(?:\.\d+)?|\.\d+)(?:\/(\d+))?)?$/
const NOTE = /^[A-G](?:#|b)?[0-8]$/

const LOWEST = toMidi("A0")
const HIGHEST = toMidi("C8")

export function prettyChord(name: string): string {
  return name
    .replace(/(^|\/)([A-G])b/g, "$1$2♭")
    .replace(/(^|\/)([A-G])#/g, "$1$2♯")
    .replace(/b(?=\d)/g, "♭")
    .replace(/#(?=\d)/g, "♯")
}

export function parseLine(text: string, errors: string[]): Line {
  const hits: Hit[] = []
  const bars: number[] = []
  let at = 0
  let barStart = 0
  for (const token of text.match(TOKEN) ?? []) {
    if (token === "|") {
      if (at > barStart) bars.push(at - barStart)
      barStart = at
      continue
    }
    const open = token.indexOf("(")
    const hint = open === -1 ? undefined : token.slice(open + 1, -1).trim()
    const m = EVENT.exec(open === -1 ? token : token.slice(0, open))
    if (!m) {
      errors.push(`Can't read "${token}". Write notes like C5:1, C3+E3+G3:2, Cm=C3+Eb3+G3:2, R:1 or ~:1.`)
      continue
    }
    const [, chord, what, num, den] = m
    const beats = num === undefined ? 1 : Number(num) / (den ? Number(den) : 1)
    const ticks = Math.round(beats * TICKS)
    if (!Number.isFinite(beats) || ticks < TICKS / 16 || beats > 32) {
      errors.push(`"${token}": a length must be between 1/16 and 32 beats.`)
      continue
    }
    if (what === "~") {
      const last = hits[hits.length - 1]
      if (!last || last.at + last.ticks !== at)
        errors.push(`"${token}": there is no note just before it to keep holding.`)
      else last.ticks += ticks
    } else if (what !== "R") {
      const notes = what.split("+")
      const bad = notes.filter((n) => !NOTE.test(n) || toMidi(n) < LOWEST || toMidi(n) > HIGHEST)
      if (bad.length)
        errors.push(
          `"${token}": ${bad.join(", ")} is not a piano key. Use a capital letter, # or b, and an octave, like Eb4.`,
        )
      else if (new Set(notes.map(toMidi)).size !== notes.length)
        errors.push(`"${token}": the same key is listed twice.`)
      else hits.push({ at, ticks, notes, ...(chord && { chord }), ...(hint && { hint }) })
    }
    at += ticks
  }
  if (at > barStart) bars.push(at - barStart)
  return { hits, ticks: at, bars }
}

export function checkBars(line: Line, time: string, errors: string[]): void {
  if (line.bars.length < 2) return
  const [top, bottom] = time.split("/").map(Number)
  const full = (top * 4 * TICKS) / bottom
  line.bars.forEach((ticks, i) => {
    const edge = i === 0 || i === line.bars.length - 1
    if (ticks > full + 8 || (!edge && ticks < full - 8))
      errors.push(
        `Bar ${i + 1} adds up to ${beatsText(ticks)} beats, but ${time} has ${beatsText(full)}. Check the note lengths.`,
      )
  })
}

export const beatsText = (ticks: number) => String(Math.round((ticks / TICKS) * 1000) / 1000)

const QUALITY: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "5": [0, 7],
  "6": [0, 4, 7, 9],
  m6: [0, 3, 7, 9],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  mMaj7: [0, 3, 7, 11],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  aug: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  add9: [0, 2, 4, 7],
  madd9: [0, 2, 3, 7],
  "9": [0, 2, 4, 7, 10],
  maj9: [0, 2, 4, 7, 11],
  m9: [0, 2, 3, 7, 10],
}

export function strangers(chord: string, notes: string[]): string[] {
  const m = /^([A-G](?:#|b)?)([^/]*)(?:\/([A-G](?:#|b)?))?$/.exec(chord)
  const quality = m && QUALITY[m[2]]
  if (!m || !quality) return []
  const root = toMidi(`${m[1]}4`)
  const allowed = new Set(quality.map((s) => (root + s) % 12))
  if (m[3]) allowed.add(toMidi(`${m[3]}4`) % 12)
  return notes.filter((n) => !allowed.has(toMidi(n) % 12))
}
