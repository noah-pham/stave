import MlWorker from "./ml.worker.ts?worker"
import type { Activations, ModelRunner } from "./ml"

type ModelInfo = { backend: string; ms: number }

export const TOO_SLOW_MS = 450

class WorkerRunner implements ModelRunner {
  private worker: Worker
  private next = 1
  private waiting = new Map<number, (a: Activations & { ms: number }) => void>()
  readonly ready: Promise<ModelInfo>
  readonly times: number[] = []

  constructor() {
    this.worker = new MlWorker()
    this.ready = new Promise((resolve, reject) => {
      this.worker.onmessage = (e) => {
        const d = e.data
        if (d.type === "ready") resolve({ backend: d.backend, ms: d.ms })
        else if (d.type === "error") reject(new Error(d.message))
        else if (d.type === "result") {
          this.times.push(d.ms)
          if (this.times.length > 8) this.times.shift()
          this.waiting.get(d.id)?.(d)
          this.waiting.delete(d.id)
        }
      }
      this.worker.onerror = (e) => reject(new Error(e.message))
    })
    const base = import.meta.env.BASE_URL
    this.worker.postMessage({
      type: "init",
      modelUrl: new URL(`${base}models/basic-pitch/model.json`, location.href).href,
      wasmPath: new URL(`${base}tfjs/`, location.href).href,
    })
  }

  run(window: Float32Array): Promise<Activations> {
    const id = this.next++
    return new Promise((resolve) => {
      this.waiting.set(id, resolve)
      this.worker.postMessage({ type: "run", id, window }, [window.buffer])
    })
  }

  get typicalMs(): number {
    const t = [...this.times].sort((a, b) => a - b)
    return t[Math.floor(t.length / 2)] ?? 0
  }
}

let shared: WorkerRunner | null = null
let failed = false

export async function loadModel(): Promise<WorkerRunner | null> {
  if (failed || typeof Worker === "undefined") return null
  shared ??= new WorkerRunner()
  try {
    const info = await shared.ready
    console.info(`[listen] Basic Pitch ready on ${info.backend}, ${Math.round(info.ms)} ms per strike`)
    if (info.ms > TOO_SLOW_MS * 1.5) {
      failed = true
      return null
    }
    return shared
  } catch {
    failed = true
    shared = null
    return null
  }
}

export type { WorkerRunner }
