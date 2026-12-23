import type { Scene } from "./paint"
import type { PaintDone, PaintJob } from "./paint.worker"

export type Picture = { image: ImageData; order: Uint8Array }
type Spec = Omit<PaintJob, "id">

const MAX_KEPT = 20
const finished = new Map<string, Picture>()
const inProgress = new Map<string, Promise<Picture>>()
const waiting = new Map<number, { spec: Spec; resolve: (p: Picture) => void }>()

let worker: Worker | null = null
let nextId = 1

function getWorker() {
  if (worker) return worker
  worker = new Worker(new URL("./paint.worker.ts", import.meta.url), { type: "module" })
  worker.onmessage = (e: MessageEvent<PaintDone>) => {
    const { id, pixels, order } = e.data
    const job = waiting.get(id)
    if (!job) return
    waiting.delete(id)
    job.resolve({ image: new ImageData(pixels, job.spec.w, job.spec.h), order })
  }
  return worker
}

const keyOf = (s: { seed: number; scene: Scene; w: number; h: number }) => `${s.scene}:${s.seed}:${s.w}x${s.h}`

export function ready(spec: Spec): Picture | undefined {
  return finished.get(keyOf(spec))
}

export function requestPicture(spec: Spec): Promise<Picture> {
  const key = keyOf(spec)
  const have = finished.get(key)
  if (have) {
    finished.delete(key)
    finished.set(key, have)
    return Promise.resolve(have)
  }
  let job = inProgress.get(key)
  if (!job) {
    job = new Promise<Picture>((resolve) => {
      const id = nextId++
      waiting.set(id, { spec, resolve })
      getWorker().postMessage({ id, ...spec } satisfies PaintJob)
    }).then((picture) => {
      inProgress.delete(key)
      finished.set(key, picture)
      if (finished.size > MAX_KEPT) finished.delete(finished.keys().next().value!)
      return picture
    })
    inProgress.set(key, job)
  }
  return job
}
