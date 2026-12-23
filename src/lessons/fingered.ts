import type { Finger, Moment } from "./types"

export function fingered(fingers: Finger[], moments: Moment[]): Moment[] {
  let next = 0
  return moments.map((m) => (m.rh && next < fingers.length ? { ...m, fingers: [fingers[next++]] } : m))
}
