import { noise, rgb, type Rgb } from "./pigment"

export type Dab = { x: number; y: number; length: number; width: number; angle: number; color: Rgb }
export type Sketch = {
  color: (x: number, y: number) => Rgb
  flow: (x: number, y: number) => number
  details: (chance: () => number) => Dab[]
}
export type Draw = (aspect: number, seed: number) => Sketch

const canvas = rgb("#fbf3e0")

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => {
  const k = Math.min(1, Math.max(0, t))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}
export const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
export const glow = (x: number, y: number, cx: number, cy: number, r: number) =>
  Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r))

export function flakes(
  chance: () => number,
  count: number,
  aspect: number,
  spare: (x: number, y: number) => boolean,
): Dab[] {
  return Array.from({ length: count }, () => {
    const size = 0.0045 + 0.0075 * chance() ** 2
    return { x: chance() * aspect, y: chance(), length: size, width: size, angle: chance() * 3, color: canvas }
  }).filter((d) => !spare(d.x, d.y))
}

const LAYERS = [
  { size: 0.036, from: 0 },
  { size: 0.018, from: 26 },
  { size: 0.0095, from: 30 },
  { size: 0.0055, from: 38 },
]

export function paintSketch(out: Uint8ClampedArray, w: number, h: number, seed: number, draw: Draw) {
  const sketch = draw(w / h, seed)
  const tooth = noise(seed ^ 0x2f1)
  const bristle = noise(seed ^ 0x6d3)
  let state = seed || 1
  const chance = () => {
    state = Math.imul(state ^ (state >>> 15), state | 1)
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61)
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296
  }

  for (let i = 0; i < out.length; i += 4) {
    out[i] = canvas[0]
    out[i + 1] = canvas[1]
    out[i + 2] = canvas[2]
    out[i + 3] = 255
  }

  let turn = 0
  const press = (d: Dab, dry: number) => {
    turn++
    const cx = d.x * h
    const cy = d.y * h
    const long = Math.max(0.7, (d.length * h) / 2)
    const wide = Math.max(0.7, (d.width * h) / 2)
    const cos = Math.cos(d.angle)
    const sin = Math.sin(d.angle)
    const reachX = Math.abs(cos) * long + Math.abs(sin) * wide + 1
    const reachY = Math.abs(sin) * long + Math.abs(cos) * wide + 1
    const lift = (chance() - 0.5) * 16
    for (let y = Math.max(0, Math.floor(cy - reachY)); y <= Math.min(h - 1, cy + reachY); y++)
      for (let x = Math.max(0, Math.floor(cx - reachX)); x <= Math.min(w - 1, cx + reachX); x++) {
        const along = (x - cx) * cos + (y - cy) * sin
        const across = (y - cy) * cos - (x - cx) * sin
        const reach = (along / long) ** 4 + (across / wide) ** 2
        if (reach > 1) continue
        const hair = bristle(across * 0.9 + turn * 7.7, along * 0.06)
        const worn = reach * 0.55 + hair * 0.4
        if (worn + 0.45 > dry && worn + tooth(x * 0.62, y * 0.62) * 0.45 > dry) continue
        const i = (y * w + x) * 4
        const grain = lift + (hair - 0.5) * 20
        out[i] = d.color[0] + grain
        out[i + 1] = d.color[1] + grain
        out[i + 2] = d.color[2] + grain
      }
  }

  for (const { size, from } of LAYERS) {
    const gap = size * 0.72
    const spots: Dab[] = []
    for (let gy = -gap; gy < 1 + gap; gy += gap)
      for (let gx = -gap; gx < w / h + gap; gx += gap) {
        const x = gx + (chance() - 0.5) * gap
        const y = gy + (chance() - 0.5) * gap
        const color = sketch.color(x, y)
        if (from) {
          const i =
            (Math.min(h - 1, Math.max(0, Math.round(y * h))) * w + Math.min(w - 1, Math.max(0, Math.round(x * h)))) * 4
          const off = Math.abs(out[i] - color[0]) + Math.abs(out[i + 1] - color[1]) + Math.abs(out[i + 2] - color[2])
          if (off < from * 3) continue
        }
        const angle = sketch.flow(x, y) + (chance() - 0.5) * 0.3
        spots.push({ x, y, length: size * 2.6, width: size * 0.95, angle, color })
      }
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(chance() * (i + 1))
      ;[spots[i], spots[j]] = [spots[j], spots[i]]
    }
    for (const spot of spots) press(spot, 1.02)
  }
  for (const d of sketch.details(chance)) press(d, 1.12)
}
