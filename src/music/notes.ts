const LETTER_TO_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

const NOTE_RE = /^([A-Ga-g])(#{1,2}|b{1,2})?(-?\d)$/

export function toMidi(note: string): number {
  const m = NOTE_RE.exec(note.trim())
  if (!m) throw new Error(`Invalid note name: "${note}"`)
  const [, letter, acc = "", octave] = m
  const shift = acc.startsWith("#") ? acc.length : -acc.length
  return (Number(octave) + 1) * 12 + LETTER_TO_PC[letter.toUpperCase()] + shift
}

export function isBlack(midi: number): boolean {
  return [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12)
}

export function prettyName(note: string, withOctave = false): string {
  const m = NOTE_RE.exec(note.trim())
  if (!m) return note
  const [, letter, acc = "", octave] = m
  const pretty = acc.replace(/#/g, "♯").replace(/b/g, "♭")
  return `${letter.toUpperCase()}${pretty}${withOctave ? octave : ""}`
}

const SHARP_NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"]
export function midiName(midi: number): string {
  return SHARP_NAMES[((midi % 12) + 12) % 12]
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}
