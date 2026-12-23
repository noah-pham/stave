const AIR = 7
const FIRM = 1000

export type PlacedLabel = { x: number; width: number; firm?: boolean }

export function spreadLabels(labels: PlacedLabel[]): number[] {
  let offset = 0
  const offsets = labels.map(({ width }, i) => (offset += i ? (labels[i - 1].width + width) / 2 + AIR : 0))
  const groups: { sum: number; weight: number; count: number }[] = []
  labels.forEach(({ x, firm }, i) => {
    const weight = firm ? FIRM : 1
    groups.push({ sum: (x - offsets[i]) * weight, weight, count: 1 })
    while (groups.length > 1) {
      const [before, last] = groups.slice(-2)
      if (before.sum / before.weight <= last.sum / last.weight) break
      groups.splice(-2, 2, {
        sum: before.sum + last.sum,
        weight: before.weight + last.weight,
        count: before.count + last.count,
      })
    }
  })
  const starts = groups.flatMap(({ sum, weight, count }) => Array<number>(count).fill(sum / weight))
  return labels.map(({ x }, i) => {
    const nudge = Math.round((starts[i] + offsets[i] - x) * 10) / 10
    return Math.abs(nudge) < 0.1 ? 0 : nudge
  })
}
