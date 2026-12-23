import { paint, strokeOrder, type Scene } from "./paint"

export type PaintJob = { id: number; w: number; h: number; seed: number; scene: Scene; grain: number }
export type PaintDone = { id: number; pixels: Uint8ClampedArray<ArrayBuffer>; order: Uint8Array }

const post = self.postMessage.bind(self) as (message: PaintDone, transfer: Transferable[]) => void

self.onmessage = (e: MessageEvent<PaintJob>) => {
  const { id, w, h, seed, scene, grain } = e.data
  const pixels = new Uint8ClampedArray(w * h * 4)
  paint(pixels, w, h, seed, scene, grain)
  const order = strokeOrder(w, h, seed)
  post({ id, pixels, order }, [pixels.buffer, order.buffer])
}
