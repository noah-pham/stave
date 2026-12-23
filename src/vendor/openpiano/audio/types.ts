// Stave: the two shapes that instrument.ts needs from openpiano's bank.ts and sequence.ts.

/** Event positions use the score clock. Sound lengths use the audio clock. */
export interface Sound {
  time: number
  sample: string
  speed: number
  level: number
  /** Start and length of a segment in the source recording. */
  offset: number
  length: number
  /** When a damper touches the string, in score seconds. */
  release: number
  /** Time for the damped string to lose 60 dB, in real seconds. */
  decay: number
}

export interface Bank {
  has(name: string): boolean
  get(name: string): AudioBuffer
}
