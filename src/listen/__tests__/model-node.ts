import * as tf from "@tensorflow/tfjs"
import { setWasmPaths } from "@tensorflow/tfjs-backend-wasm"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { MODEL_SAMPLES, type Activations, type ModelRunner } from "../ml"

const ROOT = join(import.meta.dirname, "../../..")
const CACHE = join(ROOT, ".cache/activations-2")
const FRAMES = 172
const KEYS = 88
const BINS = 264
const KEPT_FROM = 120

const PARTS = [
  ["onsets", KEYS],
  ["frames", KEYS],
  ["contours", BINS],
] as const

function pack(a: Activations): Uint8Array {
  return Buffer.concat(
    PARTS.map(([name, width]) => Uint8Array.from(a[name].subarray(KEPT_FROM * width), (v) => Math.round(v * 255))),
  )
}

function unpack(bytes: Uint8Array): Activations {
  let at = 0
  const part = (width: number) => {
    const out = new Float32Array(FRAMES * width)
    for (let i = KEPT_FROM * width; i < out.length; i++) out[i] = bytes[at++] / 255
    return out
  }
  return { onsets: part(KEYS), frames: part(KEYS), contours: part(BINS) }
}

async function loadModel() {
  const dir = join(ROOT, "public/models/basic-pitch/")
  const json = JSON.parse(readFileSync(dir + "model.json", "utf8"))
  const weights = readFileSync(dir + "group1-shard1of1.bin")
  setWasmPaths(join(ROOT, "node_modules/@tensorflow/tfjs-backend-wasm/dist/"))
  if (!(await tf.setBackend("wasm"))) await tf.setBackend("cpu")
  await tf.ready()
  return tf.loadGraphModel({
    load: async () => ({
      modelTopology: json.modelTopology,
      weightSpecs: json.weightsManifest[0].weights,
      weightData: weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.byteLength),
      format: json.format,
    }),
  })
}

let loading: ReturnType<typeof loadModel> | null = null

export async function nodeRunner(): Promise<ModelRunner> {
  mkdirSync(CACHE, { recursive: true })
  return {
    async run(window: Float32Array): Promise<Activations> {
      const key = createHash("sha1")
        .update(new Uint8Array(window.buffer, window.byteOffset, window.byteLength))
        .digest("hex")
      const file = join(CACHE, key)
      if (existsSync(file)) return unpack(readFileSync(file))
      const model = await (loading ??= loadModel())
      const input = tf.tensor(window, [1, MODEL_SAMPLES, 1])
      const [contours, frames, onsets] = model.execute(input, ["Identity", "Identity_1", "Identity_2"]) as tf.Tensor[]
      const packed = pack({
        frames: (await frames.data()) as Float32Array,
        onsets: (await onsets.data()) as Float32Array,
        contours: (await contours.data()) as Float32Array,
      })
      tf.dispose([input, contours, frames, onsets])
      writeFileSync(file, packed)
      return unpack(packed)
    },
  }
}
