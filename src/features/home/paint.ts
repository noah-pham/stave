export const scenes = ["summer", "dunes", "sea", "dusk", "night", "winter"] as const
export type Scene = (typeof scenes)[number]

type Palette = {
  sky: string
  haze: string
  paper: string
  far: string
  field: string
  patch: string
  streak: string
  scrub: string
  disc?: string
}

const palettes: Record<Scene, Palette> = {
  summer: {
    sky: "#2e74cd",
    haze: "#5594e2",
    paper: "#f6dfb0",
    far: "#e9a244",
    field: "#eda65a",
    patch: "#7f7f2c",
    streak: "#dd7f3a",
    scrub: "#1d2412",
  },
  dunes: {
    sky: "#f0cf92",
    haze: "#f6e0b4",
    paper: "#fbeecb",
    far: "#e08a4c",
    field: "#e58f50",
    patch: "#94882f",
    streak: "#d9693a",
    scrub: "#5d6426",
    disc: "#e2603a",
  },
  sea: {
    sky: "#f3dcae",
    haze: "#efc08a",
    paper: "#fdf1d6",
    far: "#2c6b86",
    field: "#2f79a8",
    patch: "#1f5583",
    streak: "#7db4c4",
    scrub: "#263d25",
  },
  dusk: {
    sky: "#33508f",
    haze: "#d9826a",
    paper: "#f4c79a",
    far: "#6b4a6a",
    field: "#a8573f",
    patch: "#5c5a2c",
    streak: "#d98945",
    scrub: "#1c1a1c",
    disc: "#f6cf8a",
  },
  night: {
    sky: "#16264a",
    haze: "#22407a",
    paper: "#e9dcb4",
    far: "#2b4a5a",
    field: "#35552f",
    patch: "#1d3726",
    streak: "#7f8a3a",
    scrub: "#0c130f",
    disc: "#f3e3b2",
  },
  winter: {
    sky: "#8fb1cc",
    haze: "#c5d5dc",
    paper: "#fbf6ea",
    far: "#7f94a6",
    field: "#ebe6da",
    patch: "#a9b4b4",
    streak: "#cf9a68",
    scrub: "#33403a",
  },
}

export function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

export function sceneFor(id: string, wanted?: string): Scene {
  return scenes.find((s) => s === wanted) ?? scenes[hash(id) % scenes.length]
}

type Rgb = [number, number, number]
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb

function noise(seed: number) {
  const at = (x: number, y: number) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }
  return (x: number, y: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const fx = x - xi
    const fy = y - yi
    const sx = fx * fx * (3 - 2 * fx)
    const sy = fy * fy * (3 - 2 * fy)
    const top = at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx
    const low = at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx
    return top * (1 - sy) + low * sy
  }
}

export function landscape(seed: number, wide = false) {
  const r = noise(seed ^ 0x5bd1)
  const pick = (i: number, lo: number, hi: number) => lo + (hi - lo) * r(i * 7.31 + 0.5, 3.7)
  const phase = pick(4, 0, 6)
  const scrub = (u: number) => 0.93 - 0.07 * Math.sin(u * 5 + phase)

  if (wide) {
    const climb = (u: number, from: number) => {
      const t = Math.min(1, Math.max(0, (u - from) / (1.05 - from)))
      return t * t * (3 - 2 * t)
    }
    return {
      far: (u: number) => 0.83 - 0.5 * climb(u, 0.3) + 0.015 * Math.sin(u * 9 + phase),
      near: (u: number) => 0.9 - 0.24 * climb(u, 0.45) + 0.03 * Math.sin(u * 5 + phase),
      scrub: (u: number) => scrub(u) + 0.03,
      disc: { u: 0.63, v: 0.24, r: 0.085 },
      slope: -0.8,
      nearSlope: -0.2,
    }
  }

  const horizon = pick(1, 0.36, 0.52)
  const tilt = pick(2, -0.2, 0.2)
  const bend = pick(3, 0.03, 0.09)
  const nearTilt = -Math.sign(tilt || 1) * pick(5, 0.08, 0.22)
  const near = horizon + pick(6, 0.16, 0.26)
  return {
    far: (u: number) => horizon + tilt * (u - 0.5) + bend * Math.sin(u * 3.6 + phase),
    near: (u: number) => near + nearTilt * (u - 0.5) + bend * Math.sin(u * 2.7 + phase + 2),
    scrub,
    disc: { u: tilt > 0 ? pick(7, 0.62, 0.82) : pick(7, 0.18, 0.38), v: pick(8, 0.14, 0.24), r: pick(9, 0.055, 0.085) },
    slope: tilt,
    nearSlope: nearTilt,
  }
}

export function paint(
  out: Uint8ClampedArray,
  w: number,
  h: number,
  seed: number,
  scene: Scene,
  grain = 1,
  wide = w > h * 2,
) {
  const p = palettes[scene]
  const c = {
    sky: rgb(p.sky),
    haze: rgb(p.haze),
    paper: rgb(p.paper),
    far: rgb(p.far),
    field: rgb(p.field),
    patch: rgb(p.patch),
    streak: rgb(p.streak),
    scrub: rgb(p.scrub),
    disc: p.disc ? rgb(p.disc) : null,
  }
  const land = landscape(seed, wide)
  const hazeDepth = wide ? 0.17 : 0.3
  const n1 = noise(seed)
  const n2 = noise(seed ^ 0x9e37)
  const n3 = noise(seed ^ 0x7f4a)

  const dir = (angle: number) => [Math.cos(angle), Math.sin(angle)] as const
  const [skyX, skyY] = dir(-1.05)
  const [farX, farY] = dir(Math.atan(land.slope * (h / w)) - 0.1)
  const [nearX, nearY] = dir(land.nearSlope < 0 ? -1.15 : -1.95)

  for (let y = 0, i = 0; y < h; y++) {
    const v = y / h
    const gy = y / grain
    for (let x = 0; x < w; x++, i += 4) {
      const u = x / w
      const gx = x / grain
      const tooth = n1(gx * 0.62, gy * 0.62)
      const rag = n2(gx * 0.3, gy * 0.09) - 0.5
      let col: Rgb

      const scrubAt = land.scrub(u) + (n3(gx * 0.05, 1.5) - 0.5) * 0.16 + rag * 0.09
      const nearAt = land.near(u) + rag * 0.05 + (tooth - 0.5) * 0.012
      const farAt = land.far(u) + rag * 0.03 + (tooth - 0.5) * 0.01

      if (v > scrubAt) {
        col = tooth > 0.86 && n2(gx * 0.05, gy * 0.05) > 0.5 ? c.patch : c.scrub
      } else if (v > farAt) {
        const front = v > nearAt
        const ax = front ? nearX : farX
        const ay = front ? nearY : farY
        const along = gx * ax + gy * ay
        const across = gy * ax - gx * ay
        const stroke = n3(along * 0.035, across * 0.3) * 0.62 + tooth * 0.38
        const mass = n2(u * 3.2 * (w / h) + (front ? 9 : 0), v * 7) * 0.65 + n1(along * 0.012, across * 0.05) * 0.35
        const edge = front ? v - nearAt : v - farAt
        if (edge < 0.02 && stroke > 0.6) col = c.paper
        else if (mass * 0.62 + stroke * 0.38 > (front ? 0.53 : 0.57)) col = c.patch
        else if (stroke > 0.63 && mass < 0.46) col = c.streak
        else if (stroke < 0.24 && tooth < 0.3) col = c.paper
        else col = front ? c.field : c.far
      } else {
        const along = gx * skyX + gy * skyY
        const across = gy * skyX - gx * skyY
        const stroke = n3(along * 0.03, across * 0.34) * 0.6 + tooth * 0.4
        const low = Math.max(0, 1 - (farAt - v) / hazeDepth)
        const cloud = (wide ? Math.min(1, u * 1.7) : 1) * n2(u * 2.4 * (w / h), v * 3 + 4)
        const du = (u - land.disc.u) * (w / h)
        const dv = v - land.disc.v
        const d = Math.sqrt(du * du + dv * dv) + (tooth - 0.5) * 0.018 + rag * 0.01
        if (c.disc && d < land.disc.r) col = stroke > 0.7 ? c.paper : c.disc
        else if (stroke > 0.88 - Math.max(0, cloud - 0.5) * 0.45) col = c.paper
        else if (low * 0.75 + stroke * 0.5 > 0.68) col = c.haze
        else col = c.sky
      }

      const lift = (n1(gx * 0.11, gy * 0.11) - 0.5) * 13 + (tooth - 0.5) * 11
      out[i] = col[0] + lift
      out[i + 1] = col[1] + lift
      out[i + 2] = col[2] + lift
      out[i + 3] = 255
    }
  }
}

export function strokeOrder(w: number, h: number, seed: number): Uint8Array {
  const n1 = noise(seed ^ 0x1234)
  const order = new Uint8Array(w * h)
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const sweep = (x / w) * 0.62 + (y / h) * 0.38
      const brush = n1((x + y * 0.5) * 0.02, (y - x * 0.35) * 0.12) * 0.6 + n1(x * 0.5, y * 0.5) * 0.4
      order[i] = Math.min(254, Math.max(0, (sweep * 0.66 + brush * 0.34) * 255))
    }
  }
  return order
}
