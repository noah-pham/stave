const FADE_IN_MS = 35
const FADE_OUT_MS = 40
const SETTLED = 0.02

export function fadeMarks(shown: Float32Array, target: Float32Array, elapsed: number): boolean {
  let changed = false
  for (let i = 0; i < target.length; i += 4) {
    const from = shown[i + 3]
    const to = target[i + 3]
    if (from === 0 && to === 0) continue
    const goal = to === 0 ? [shown[i], shown[i + 1], shown[i + 2], 0] : target.subarray(i, i + 4)
    if (from === 0) shown.set(target.subarray(i, i + 3), i)
    let furthest = 0
    for (let c = 0; c < 4; c++) furthest = Math.max(furthest, Math.abs(goal[c] - shown[i + c]))
    if (furthest === 0) continue
    changed = true
    const k = furthest < SETTLED ? 1 : 1 - Math.exp(-elapsed / (to > from ? FADE_IN_MS : FADE_OUT_MS))
    for (let c = 0; c < 4; c++) shown[i + c] = k === 1 ? goal[c] : shown[i + c] + (goal[c] - shown[i + c]) * k
  }
  return changed
}
