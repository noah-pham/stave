export const STAGES = ["opened", "started", "quarter", "half", "most", "finished"] as const
export type Stage = (typeof STAGES)[number]

export function stagesReached(done: number[], steps: number): Stage[] {
  const completed = done.filter((step) => step < steps).length
  const share = completed / steps
  const reached: Record<Stage, boolean> = {
    opened: true,
    started: completed > 0,
    quarter: share >= 0.25,
    half: share >= 0.5,
    most: share >= 0.75,
    finished: share >= 0.75 && done.includes(steps - 1),
  }
  return STAGES.filter((stage) => reached[stage])
}
