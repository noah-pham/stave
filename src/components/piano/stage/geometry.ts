import { PerspectiveCamera, Raycaster, Vector2, Vector3, Plane } from "three"
import type { Camera } from "three"
import keys from "@openpiano/motion/data/keys.json"
import { views } from "@openpiano/motion"
import type { Angle } from "@openpiano/motion"
import type { Crop } from "@openpiano/stage"

const BLACK_TOP = 12.6
const BLACK_FRONT = -55.6
const KEY_BACK = -150

function fullCamera(angle: Angle) {
  const [eye, look, fov, roll] = views[angle]
  const cam = new PerspectiveCamera(fov, 16 / 9, 10, 6000)
  cam.position.set(eye[0], eye[1], eye[2])
  cam.lookAt(new Vector3(look[0], look[1], look[2]))
  cam.rotateZ((roll * Math.PI) / 180)
  cam.updateMatrixWorld()
  cam.updateProjectionMatrix()
  return cam
}

const cams = new Map<Angle, PerspectiveCamera>()
const camFor = (angle: Angle) => {
  let c = cams.get(angle)
  if (!c) cams.set(angle, (c = fullCamera(angle)))
  return c
}

function toFrame(cam: Camera, x: number, y: number, z: number): [number, number] {
  const p = new Vector3(x, y, z).project(cam)
  return [(p.x + 1) / 2, (1 - p.y) / 2]
}

const ZOOM_OUT: Partial<Record<Angle, number>> = { intimate: 1.35 }
const UPRIGHT_ZOOM = 1.02
const UPRIGHT_ASPECT = 2
const NARROWEST_KEY = 18
const HANDS_BELOW = 0.045

export type View = { width: number; height: number; rail: number }

export function cropFor(angle: Angle, lo: number, hi: number, { width, height, rail }: View): Crop {
  const cam = camFor(angle)
  lo = Math.max(21, lo)
  hi = Math.min(108, hi)
  const left = keys[lo - 21].limits[0]
  const right = keys[hi - 21].limits[1]
  const [x0, yFront] = toFrame(cam, left, 0, 0)
  const [x1] = toFrame(cam, right, 0, 0)
  const frameAspect = 16 / 9
  const aspect = width / height
  const bottom = Math.min(1, yFront + (angle !== "intimate" ? 0.015 : HANDS_BELOW))
  let w = (x1 - x0) * (aspect < UPRIGHT_ASPECT ? UPRIGHT_ZOOM : (ZOOM_OUT[angle] ?? 1))
  const back = keyBackEdge(cam)
  const railShare = Math.min(0.5, rail / height)
  const wholeKeys = ((bottom - back) * aspect) / frameAspect / (1 - railShare)
  const narrowest = (whiteKeyWidth(cam) * width) / NARROWEST_KEY
  w = Math.max(w, Math.min(wholeKeys, narrowest))
  w = Math.min(1, w)
  let h = (w * frameAspect) / aspect
  if (h > 1) {
    h = 1
    w = Math.min(1, (h * aspect) / frameAspect)
  }
  let x = (x0 + x1) / 2 - w / 2
  x = Math.max(0, Math.min(1 - w, x))
  return { x, y: Math.max(0, Math.min(1 - h, back - h * railShare)), w, h }
}

export const lerpCrop = (a: Crop, b: Crop, k: number): Crop => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  w: a.w + (b.w - a.w) * k,
  h: a.h + (b.h - a.h) * k,
})

export function keyBackEdge(camera: Camera): number {
  return toFrame(camera, 0, 0, KEY_BACK)[1]
}

export function keyCentreAt(camera: Camera, midi: number, v: number): number {
  const { x, black } = keys[midi - 21]
  ray.setFromCamera(new Vector2(0, 1 - v * 2), camera)
  const z = ray.ray.intersectPlane(whitePlane, hit)?.z ?? KEY_BACK
  return toFrame(camera, x, black ? BLACK_TOP : 0, z)[0]
}

export function whiteKeyWidth(camera: Camera): number {
  const [left, right] = keys[60 - 21].limits
  return toFrame(camera, right, 0, 0)[0] - toFrame(camera, left, 0, 0)[0]
}

const ray = new Raycaster()
const hit = new Vector3()
const blackPlane = new Plane(new Vector3(0, 1, 0), -BLACK_TOP)
const whitePlane = new Plane(new Vector3(0, 1, 0), 0)

export function keyAt(camera: Camera, u: number, v: number): number | null {
  ray.setFromCamera(new Vector2(u * 2 - 1, 1 - v * 2), camera)
  if (ray.ray.intersectPlane(blackPlane, hit) && hit.z <= BLACK_FRONT && hit.z >= KEY_BACK) {
    for (const k of keys) if (k.black && hit.x >= k.limits[0] && hit.x <= k.limits[1]) return k.pitch
  }
  if (ray.ray.intersectPlane(whitePlane, hit) && hit.z <= 18 && hit.z >= KEY_BACK) {
    for (const k of keys) if (!k.black && hit.x >= k.limits[0] && hit.x <= k.limits[1]) return k.pitch
  }
  return null
}
