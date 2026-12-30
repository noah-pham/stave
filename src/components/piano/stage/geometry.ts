import keys from "@openpiano/motion/data/keys.json"
import { views } from "@openpiano/motion/views"
import type { Crop } from "@openpiano/stage"

export const VIEW = "intimate"
export const FRAME_ASPECT = 16 / 9

const BLACK_TOP = 12.6
const BLACK_FRONT = -55.6
const KEY_BACK = -150
const KEY_FRONT = 18
const BLACK_REACH = -46

type Vec = readonly [number, number, number]

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Vec): Vec => {
  const length = Math.hypot(...a)
  return [a[0] / length, a[1] / length, a[2] / length]
}

const [eye, look, fov] = views[VIEW]
const back = unit(minus(eye, look))
const right = unit(cross([0, 1, 0], back))
const up = cross(back, right)
const halfHeight = Math.tan((fov * Math.PI) / 360)
const halfWidth = halfHeight * FRAME_ASPECT

function toFrame(x: number, y: number, z: number): [number, number] {
  const p = minus([x, y, z], eye)
  const depth = -dot(p, back)
  return [(1 + dot(p, right) / depth / halfWidth) / 2, (1 - dot(p, up) / depth / halfHeight) / 2]
}

function onPlane(crop: Crop, u: number, v: number, height: number): { x: number; z: number } {
  const across = ((crop.x + u * crop.w) * 2 - 1) * halfWidth
  const upward = (1 - (crop.y + v * crop.h) * 2) * halfHeight
  const ray = [0, 1, 2].map((i) => right[i] * across + up[i] * upward - back[i])
  const reach = (height - eye[1]) / ray[1]
  return { x: eye[0] + ray[0] * reach, z: eye[2] + ray[2] * reach }
}

const KEYS_BACK_EDGE = toFrame(0, 0, KEY_BACK)[1]
const middleC = keys[60 - 21].limits
const WHITE_KEY_WIDTH = toFrame(middleC[1], 0, 0)[0] - toFrame(middleC[0], 0, 0)[0]

const ZOOM_OUT = 1.35
const UPRIGHT_ZOOM = 1.02
const UPRIGHT_ASPECT = 2
const NARROWEST_KEY = 18
const HANDS_BELOW = 0.045

export type View = { width: number; height: number; rail: number }

export function cropFor(lo: number, hi: number, { width, height, rail }: View): Crop {
  lo = Math.max(21, lo)
  hi = Math.min(108, hi)
  const [x0, yFront] = toFrame(keys[lo - 21].limits[0], 0, 0)
  const [x1] = toFrame(keys[hi - 21].limits[1], 0, 0)
  const aspect = width / height
  const bottom = Math.min(1, yFront + HANDS_BELOW)
  const railShare = Math.min(0.5, rail / height)
  const wholeKeys = ((bottom - KEYS_BACK_EDGE) * aspect) / FRAME_ASPECT / (1 - railShare)
  const narrowest = (WHITE_KEY_WIDTH * width) / NARROWEST_KEY
  let w = (x1 - x0) * (aspect < UPRIGHT_ASPECT ? UPRIGHT_ZOOM : ZOOM_OUT)
  w = Math.min(1, Math.max(w, Math.min(wholeKeys, narrowest)))
  let h = (w * FRAME_ASPECT) / aspect
  if (h > 1) {
    h = 1
    w = Math.min(1, (h * aspect) / FRAME_ASPECT)
  }
  const x = Math.max(0, Math.min(1 - w, (x0 + x1) / 2 - w / 2))
  return { x, y: Math.max(0, Math.min(1 - h, KEYS_BACK_EDGE - h * railShare)), w, h }
}

export function placeOf(midi: number): { x: number; y: number } {
  const { x, black } = keys[midi - 21]
  const [u, v] = black ? toFrame(x, BLACK_TOP, BLACK_REACH) : toFrame(x, 0, 0)
  return { x: u, y: v }
}

export const lerpCrop = (a: Crop, b: Crop, k: number): Crop => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  w: a.w + (b.w - a.w) * k,
  h: a.h + (b.h - a.h) * k,
})

export const keyBackEdge = (crop: Crop) => (KEYS_BACK_EDGE - crop.y) / crop.h

export const whiteKeyWidth = (crop: Crop) => WHITE_KEY_WIDTH / crop.w

export function keyCentreAt(crop: Crop, midi: number, v: number): number {
  const { x, black } = keys[midi - 21]
  const { z } = onPlane(crop, 0.5, v, 0)
  return (toFrame(x, black ? BLACK_TOP : 0, z)[0] - crop.x) / crop.w
}

export function keyAt(crop: Crop, u: number, v: number): number | null {
  const pressed = (black: boolean, front: number) => {
    const { x, z } = onPlane(crop, u, v, black ? BLACK_TOP : 0)
    if (z > front || z < KEY_BACK) return null
    return keys.find((k) => k.black === black && x >= k.limits[0] && x <= k.limits[1])?.pitch ?? null
  }
  return pressed(true, BLACK_FRONT) ?? pressed(false, KEY_FRONT)
}
