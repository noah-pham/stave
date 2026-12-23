import * as tf from "@tensorflow/tfjs"
import { setWasmPaths } from "@tensorflow/tfjs-backend-wasm"
import { MODEL_SAMPLES } from "./ml"

type InMsg = { type: "init"; modelUrl: string; wasmPath: string } | { type: "run"; id: number; window: Float32Array }

let model: tf.GraphModel | null = null

async function timeOne(): Promise<number> {
  const zeros = new Float32Array(MODEL_SAMPLES)
  for (const t of infer(zeros)) await t.data()
  const t0 = performance.now()
  const outs = infer(zeros)
  for (const t of outs) await t.data()
  tf.dispose(outs)
  return performance.now() - t0
}

async function pickBackend(wasmPath: string, modelUrl: string): Promise<{ backend: string; ms: number }> {
  setWasmPaths(wasmPath)
  let best: { backend: string; ms: number } | null = null
  for (const name of ["webgl", "wasm", "cpu"]) {
    if (best && best.ms < 120) break
    if (name === "cpu" && best) break
    try {
      if (!(await tf.setBackend(name))) continue
      await tf.ready()
      model ??= await tf.loadGraphModel(modelUrl)
      const ms = await timeOne()
      if (!best || ms < best.ms) best = { backend: name, ms }
    } catch {}
  }
  if (!best) throw new Error("no backend")
  await tf.setBackend(best.backend)
  return best
}

function infer(window: Float32Array) {
  return tf.tidy(() => {
    const input = tf.tensor(window, [1, MODEL_SAMPLES, 1])
    return model!.execute(input, ["Identity", "Identity_1", "Identity_2"]) as tf.Tensor[]
  })
}

self.onmessage = async (e: MessageEvent<InMsg>) => {
  const msg = e.data
  if (msg.type === "init") {
    try {
      const { backend, ms } = await pickBackend(msg.wasmPath, msg.modelUrl)
      postMessage({ type: "ready", backend, ms })
    } catch (err) {
      postMessage({ type: "error", message: String(err) })
    }
    return
  }
  if (msg.type === "run" && model) {
    const t0 = performance.now()
    const [contours, frames, onsets] = infer(msg.window)
    const f = (await frames.data()) as Float32Array
    const o = (await onsets.data()) as Float32Array
    const c = (await contours.data()) as Float32Array
    tf.dispose([contours, frames, onsets])
    postMessage(
      { type: "result", id: msg.id, frames: f, onsets: o, contours: c, ms: performance.now() - t0 },
      {
        transfer: [f.buffer, o.buffer, c.buffer],
      },
    )
  }
}
