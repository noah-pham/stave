import { flakes, glow, mix, smooth, type Dab, type Draw, type Sketch } from "./brush"
import { noise, rgb, type Rgb } from "./pigment"

export const film = ["palms", "road", "feather", "toys"] as const
export type Film = (typeof film)[number]

const c = {
  white: rgb("#fdf6e6"),
  cream: rgb("#f3dfb4"),
  shade: rgb("#a9bedb"),
  ink: rgb("#101f3d"),
  midnight: rgb("#173058"),
  blue: rgb("#2c62a8"),
  sky: rgb("#3f86d6"),
  pale: rgb("#a9d0ee"),
  rose: rgb("#d99a94"),
  sun: rgb("#ffd98a"),
  gold: rgb("#efb03a"),
  amber: rgb("#dd8433"),
  rust: rgb("#b5502c"),
  red: rgb("#c93a2e"),
  umber: rgb("#4a2a18"),
  bark: rgb("#7a4c2b"),
  honey: rgb("#c98a4b"),
  meadow: rgb("#8fae3f"),
  leaf: rgb("#4f7f35"),
  fir: rgb("#21492f"),
  dark: rgb("#10261f"),
  teal: rgb("#3f7f86"),
}

const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, tilt = 0) => {
  const dx = x - cx
  const dy = y - cy
  const cos = Math.cos(tilt)
  const sin = Math.sin(tilt)
  return Math.hypot((dx * cos + dy * sin) / rx, (dy * cos - dx * sin) / ry)
}

const near = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t)
}

type Puff = { x: number; y: number; r: number }

function cloudColor(puffs: Puff[], x: number, y: number): Rgb | null {
  let light = -1
  for (const p of puffs) {
    const d = oval(x, y, p.x, p.y, p.r, p.r * 0.78)
    if (d < 1) light = Math.max(light, 0.55 - ((y - p.y) / p.r) * 0.6 - ((x - p.x) / p.r) * 0.2)
  }
  return light < 0 ? null : mix(c.shade, c.white, 0.25 + light)
}

function palms(aspect: number, seed: number): Sketch {
  const drift = noise(seed ^ 0x41)
  const moon = { x: aspect * 0.35, y: 0.27, r: 0.095 }
  const sea = 0.6
  const shore = (x: number) => 0.8 - 0.07 * Math.sin(x * 2.1 + 0.7) + 0.012 * Math.sin(x * 9)
  const trees = [
    { x: aspect * 0.8, y: 0.86, topX: aspect * 0.69, topY: 0.25, size: 0.31 },
    { x: aspect * 0.9, y: 0.88, topX: aspect * 0.95, topY: 0.43, size: 0.23 },
  ]

  return {
    color(x, y) {
      if (y > shore(x)) return mix(c.white, c.shade, smooth(0, 0.17, y - shore(x)) * 0.85)
      const light = glow(x, y, moon.x, moon.y, 0.27)
      if (y > sea) {
        const water = mix(c.blue, c.midnight, smooth(sea, 0.82, y) * 0.8 + drift(x * 5, y * 40) * 0.35)
        const path = Math.abs(x - moon.x) < 0.035 + (y - sea) * 0.55 && drift(x * 9, y * 75) > 0.36
        return path ? mix(c.sun, c.white, 0.4) : water
      }
      const d = Math.hypot(x - moon.x, y - moon.y) / moon.r
      if (d < 1) return mix(c.white, c.sun, smooth(0.3, 1, d) * 0.7)
      let sky = mix(c.ink, c.blue, smooth(0, 0.5, y))
      sky = mix(sky, c.rose, smooth(0.36, 0.62, y) * 0.65)
      return mix(sky, c.pale, light * 0.5)
    },
    flow(x, y) {
      if (y > shore(x)) return -0.15 + drift(x * 2, y * 3) * 0.3
      if (y > sea) return 0
      return Math.atan2(y - moon.y, x - moon.x) + Math.PI / 2
    },
    details(chance) {
      const back = flakes(chance, 90, aspect, () => false)
      const front = flakes(chance, 110, aspect, (_, y) => y > 0.86)
      return [...back, ...trees.flatMap((t) => palm(chance, t.x, t.y, t.topX, t.topY, t.size)), ...front]
    },
  }
}

function palm(chance: () => number, x: number, y: number, topX: number, topY: number, size: number): Dab[] {
  const dabs: Dab[] = []
  const drift = noise(Math.round(topX * 1000))
  const bend = (topX - x) * 0.55
  for (let i = 0; i <= 60; i++) {
    const t = i / 60
    const px = x + (topX - x) * t - bend * Math.sin(t * Math.PI) * 0.5
    const py = y + (topY - y) * t
    const thick = size * (0.15 - 0.075 * t)
    dabs.push({ x: px, y: py, length: thick, width: 0.02, angle: 0.15, color: i % 3 ? c.umber : c.bark })
    if (i % 2) dabs.push({ x: px - thick * 0.38, y: py, length: 0.016, width: 0.009, angle: 1.4, color: c.white })
  }
  for (const [angle, reach] of [
    [-2.95, 1],
    [-2.45, 0.95],
    [-1.95, 0.75],
    [-1.3, 0.75],
    [-0.75, 0.95],
    [-0.2, 1],
    [0.45, 0.8],
    [2.7, 0.8],
  ]) {
    const long = size * reach
    const side = Math.cos(angle) < 0 ? -1 : 1
    for (let i = 0; i < 46; i++) {
      const t = i / 45
      const fall = size * 0.62 * t * t
      const px = topX + Math.cos(angle) * long * t
      const py = topY + Math.sin(angle) * long * t * 0.75 + fall
      const leaf = size * 0.36 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) + 0.012
      for (const lean of [0.55, 1.15]) {
        const a = Math.PI / 2 - side * lean * 0.75
        dabs.push({
          x: px + (Math.cos(a) * leaf) / 2,
          y: py + (Math.sin(a) * leaf) / 2,
          length: leaf,
          width: 0.009,
          angle: a,
          color: chance() > 0.55 ? c.fir : chance() > 0.4 ? c.dark : c.leaf,
        })
      }
      if (drift(t * 9, angle * 5) < 0.4) continue
      dabs.push({
        x: px,
        y: py - 0.004,
        length: 0.024,
        width: 0.012 * (1 - 0.5 * t) * (0.6 + 0.6 * chance()),
        angle: Math.atan2(Math.sin(angle) * 0.75 * long + size * 1.24 * t, Math.cos(angle) * long),
        color: chance() > 0.12 ? c.white : c.shade,
      })
    }
  }
  return dabs
}

function road(aspect: number, seed: number): Sketch {
  const drift = noise(seed ^ 0x61)
  const horizon = 0.56
  const hills = (x: number) => horizon - 0.05 - 0.045 * Math.sin(x * 3.2 + 0.4)
  const middle = (y: number) => aspect * 0.5 + 0.13 * Math.sin((y - horizon) * 6.5) * (1 - y) * 2
  const half = (y: number) => 0.012 + (y - horizon) * 0.52
  const puffs: Puff[] = [
    [0.57, 0.36, 0.13],
    [0.68, 0.27, 0.15],
    [0.8, 0.31, 0.14],
    [0.9, 0.38, 0.11],
    [0.74, 0.4, 0.13],
    [0.1, 0.2, 0.07],
    [0.17, 0.17, 0.08],
    [0.25, 0.21, 0.06],
  ].map(([u, y, r]) => ({ x: aspect * u, y, r }))
  const man = { x: aspect * 0.44, y: 0.87, h: 0.36 }
  const boy = { x: aspect * 0.575, y: 0.885, h: 0.25 }

  const walker = (x: number, y: number, who: typeof man, shirt: Rgb, legs: Rgb, pack: Rgb | null): Rgb | null => {
    const s = (x - who.x) / who.h
    const t = (who.y - y) / who.h
    if (pack && oval(s, t, 0, 0.61, 0.13, 0.15) < 1) return mix(pack, c.umber, smooth(-0.02, 0.2, s) * 0.5)
    if (near(s, t, -0.12, 0.74, -0.2, 0.45) < 0.04 || near(s, t, 0.12, 0.74, 0.2, 0.45) < 0.04)
      return t > 0.58 ? shirt : c.honey
    if (t > 0.42 && t < 0.8 && Math.abs(s) < 0.15 - smooth(0.7, 0.82, t) * 0.07)
      return mix(shirt, c.midnight, smooth(0, 0.16, s) * 0.35)
    if (near(s, t, -0.07, 0.43, -0.09, 0.04) < 0.057 || near(s, t, 0.07, 0.43, 0.1, 0.07) < 0.057)
      return t < 0.05 ? c.umber : t < 0.24 ? c.honey : legs
    return null
  }
  const people = (x: number, y: number) =>
    walker(x, y, boy, c.gold, c.blue, c.red) ?? walker(x, y, man, c.white, c.teal, null)

  return {
    color(x, y) {
      const person = people(x, y)
      if (person) return person
      if (y > horizon) {
        const off = Math.abs(x - middle(y))
        if (off < half(y)) {
          const shadow = [man, boy].some((p) => oval(x, y, p.x + p.h * 0.28, p.y + 0.008, p.h * 0.34, 0.016, 0.08) < 1)
          const dust = mix(c.cream, c.honey, 0.12 + drift(x * 6, y * 30) * 0.35)
          return shadow ? mix(dust, c.midnight, 0.45) : dust
        }
        const edge = smooth(0.05, 0, off - half(y))
        const field = mix(c.gold, c.meadow, smooth(0.3, 0.65, drift(x * 4, y * 14)))
        return mix(mix(field, c.leaf, smooth(0.72, 1, y) * 0.65), c.leaf, edge * 0.6)
      }
      if (y > hills(x)) return mix(c.leaf, c.teal, 0.3 + drift(x * 5, y * 9) * 0.4)
      return cloudColor(puffs, x, y) ?? mix(c.sky, c.pale, smooth(0.1, 0.58, y) * 0.75)
    },
    flow(x, y) {
      if (people(x, y)) return Math.PI / 2
      if (y > horizon) return Math.abs(x - middle(y)) < half(y) ? 0.05 : -1.35 + drift(x * 3, y * 4) * 0.5
      return cloudColor(puffs, x, y) ? drift(x * 8, y * 8) * 3 : -0.35 + drift(x * 3, y * 3) * 0.5
    },
    details(chance) {
      const heads = [0.04, 0.12, 0.205, 0.8, 0.875, 0.96].map((u, i) => ({
        x: aspect * u,
        y: 0.67 + 0.12 * chance() + (i % 3 === 1 ? -0.06 : 0),
        r: 0.052 + 0.014 * chance(),
      }))
      return [...heads.flatMap((f) => sunflower(chance, f.x, f.y, f.r)), ...[man, boy].flatMap(strawHat)]
    },
  }
}

function strawHat({ x, y, h }: { x: number; y: number; h: number }): Dab[] {
  const at = (up: number, length: number, width: number, color: Rgb, across = 0): Dab => ({
    x: x + across * h,
    y: y - up * h,
    length: length * h,
    width: width * h,
    angle: 0,
    color,
  })
  const layers = [
    at(0.8, 0.09, 0.09, c.honey),
    at(0.865, 0.155, 0.15, c.umber),
    at(0.915, 0.44, 0.075, c.honey),
    at(0.928, 0.44, 0.065, c.cream),
    at(0.985, 0.215, 0.14, c.cream),
    at(1, 0.12, 0.07, c.white, -0.03),
    at(0.95, 0.215, 0.036, c.red),
  ]
  return layers.flatMap((d) => [d, d])
}

function sunflower(chance: () => number, x: number, y: number, r: number): Dab[] {
  const dabs: Dab[] = []
  for (let py = y; py < 1.02; py += 0.014)
    dabs.push({ x: x + 0.006 * Math.sin(py * 20), y: py, length: 0.03, width: 0.012, angle: 1.55, color: c.fir })
  for (const [side, drop] of [
    [-1, 2],
    [1, 2.9],
  ])
    for (let i = 0; i < 5; i++)
      dabs.push({
        x: x + side * (0.018 + i * 0.011),
        y: y + r * drop + i * 0.004,
        length: 0.044,
        width: 0.03 - i * 0.004,
        angle: side * 0.45,
        color: i % 2 ? c.leaf : c.fir,
      })
  for (const [ring, count, color] of [
    [1, 19, c.amber],
    [0.84, 17, c.gold],
    [0.72, 13, c.sun],
  ] as const)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + chance() * 0.2
      dabs.push({
        x: x + Math.cos(a) * r * ring * 0.8,
        y: y + Math.sin(a) * r * ring * 0.8,
        length: r * 0.72,
        width: r * 0.27,
        angle: a,
        color,
      })
    }
  dabs.push({ x, y, length: r * 0.98, width: r * 0.98, angle: 0, color: c.umber })
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4
    const d = r * 0.42 * Math.sqrt(i / 16)
    dabs.push({
      x: x + Math.cos(a) * d,
      y: y + Math.sin(a) * d,
      length: 0.008,
      width: 0.007,
      angle: a,
      color: i % 3 ? c.bark : c.amber,
    })
  }
  return dabs
}

function feather(aspect: number, seed: number): Sketch {
  const drift = noise(seed ^ 0x71)
  const puffs: Puff[] = [
    [0.02, 0.5, 0.13],
    [0.12, 0.44, 0.14],
    [0.23, 0.51, 0.12],
    [0.86, 0.13, 0.08],
    [0.93, 0.09, 0.1],
    [1.01, 0.14, 0.09],
    [0.77, 0.58, 0.1],
    [0.88, 0.54, 0.13],
    [1, 0.57, 0.12],
  ].map(([u, y, r]) => ({ x: aspect * u, y, r }))
  const crowns = [-0.02, 0.1, 0.22, 0.36, 0.5, 0.63, 0.77, 0.9, 1.02].map((u, i) => ({
    x: aspect * u,
    y: 0.83 + 0.05 * drift(i * 3.7, 2.5),
    r: 0.1 + 0.045 * drift(i * 5.3, 7.5),
  }))

  return {
    color(x, y) {
      let tree: Rgb | null = null
      for (const t of crowns) {
        const d = oval(x, y, t.x, t.y, t.r, t.r * 0.85)
        if (d < 1 + drift(x * 26, y * 26) * 0.18)
          tree = mix(
            c.meadow,
            c.fir,
            smooth(-0.8, 0.9, (y - t.y) / t.r + (x - t.x) / t.r / 2 + drift(x * 18, y * 18) - 0.5),
          )
      }
      if (tree) return tree
      if (y > 0.85) return c.fir
      const sky = mix(c.sky, c.pale, smooth(0.05, 0.8, y) * 0.85)
      return cloudColor(puffs, x, y) ?? mix(sky, c.sun, glow(x, y, aspect * 0.5, 0.82, 0.3) * 0.35)
    },
    flow(x, y) {
      if (y > 0.74) return drift(x * 9, y * 9) * 3
      return cloudColor(puffs, x, y) ? drift(x * 8, y * 8) * 3 : -0.3 + 0.7 * Math.sin(x * 3 + y * 2)
    },
    details: (chance) => plume(chance, aspect * 0.5, 0.4),
  }
}

function plume(chance: () => number, x: number, y: number): Dab[] {
  const dabs: Dab[] = []
  const size = 0.72
  const spine = (t: number) => {
    const along = (t - 0.5) * size
    const curve = 0.13 * (1 - (2 * t - 1) ** 2)
    const lean = -0.62
    return {
      x: x + along * Math.cos(lean) + curve * Math.sin(lean),
      y: y + 0.05 + along * Math.sin(lean) - curve * Math.cos(lean),
      angle: lean + 0.7 * (t - 0.5),
    }
  }
  const barbs = (from: number, scale: number, colors: Rgb[], width: number) => {
    for (let i = 0; i < 170; i++) {
      const t = from + (1 - from) * (i / 169)
      const at = spine(t)
      const full = 0.135 * scale * Math.sin(Math.PI * Math.min(1, (t - 0.12) * 1.02)) ** 0.6
      if (!(full > 0.004)) continue
      for (const side of [-1, 1]) {
        const reach = full * (side < 0 ? 0.8 : 1.1) * (0.86 + 0.18 * chance())
        const a = at.angle + side * (0.62 + 0.25 * (1 - t))
        dabs.push({
          x: at.x + (Math.cos(a) * reach) / 2,
          y: at.y + (Math.sin(a) * reach) / 2,
          length: reach,
          width,
          angle: a,
          color: colors[Math.floor(chance() * colors.length)],
        })
      }
    }
  }
  barbs(0.2, 1.08, [c.shade, mix(c.shade, c.blue, 0.35)], 0.016)
  barbs(0.2, 1, [c.white, c.white, c.white, mix(c.white, c.shade, 0.5)], 0.01)
  for (let i = 0; i < 12; i++) {
    const at = spine(0.15 + chance() * 0.09)
    const a = at.angle + (chance() > 0.5 ? 1 : -1) * (0.9 + chance() * 0.6)
    dabs.push({
      x: at.x + Math.cos(a) * 0.03,
      y: at.y + Math.sin(a) * 0.03,
      length: 0.07,
      width: 0.006,
      angle: a,
      color: c.white,
    })
  }
  for (let i = 0; i <= 90; i++) {
    const at = spine((i / 90) * 0.95)
    dabs.push({
      ...at,
      length: 0.022,
      width: 0.0125 - 0.007 * (i / 90),
      color: i < 24 ? c.cream : mix(c.honey, c.cream, 0.45),
    })
  }
  return dabs
}

function toys(aspect: number, seed: number): Sketch {
  const drift = noise(seed ^ 0x91)
  const shelf = 0.8
  const bear = { x: aspect * 0.42, y: 0.8 }
  const rabbit = { x: aspect * 0.635, y: 0.8 }
  const ball = { x: aspect * 0.17, y: 0.695, r: 0.108 }
  const blocks = [
    { x: aspect * 0.86, y: 0.735, r: 0.066, color: c.gold },
    { x: aspect * 0.95, y: 0.735, r: 0.066, color: c.red },
    { x: aspect * 0.9, y: 0.603, r: 0.066, color: c.leaf },
  ]
  const lit = (color: Rgb, d: number, side: number) =>
    mix(mix(color, c.sun, 0.22), c.umber, smooth(0.2, 1.1, d * 0.45 + side * 0.6) * 0.62)

  const bearColor = (x: number, y: number): Rgb | null => {
    const s = x - bear.x
    const t = bear.y - y
    const fur = c.honey
    if (oval(s, t, 0, 0.375, 0.062, 0.048) < 1) return mix(c.cream, c.honey, smooth(-0.02, 0.07, s) * 0.5)
    if (oval(s, t, 0, 0.268, 0.03, 0.02) < 1) return c.red
    if (oval(s, t, -0.055, 0.268, 0.042, 0.032, 0.3) < 1 || oval(s, t, 0.055, 0.268, 0.042, 0.032, -0.3) < 1)
      return mix(c.red, c.umber, 0.12 + Math.abs(Math.abs(s) - 0.055) * 5)
    for (const side of [-1, 1]) {
      const foot = oval(s, t, side * 0.105, 0.055, 0.058, 0.062)
      if (foot < 0.6) return mix(c.cream, c.honey, 0.25)
      if (foot < 1) return lit(fur, foot, side * 0.4)
    }
    const head = oval(s, t, 0, 0.405, 0.128, 0.112)
    if (head < 1) return lit(fur, head, s / 0.128)
    for (const side of [-1, 1]) {
      const ear = Math.hypot(s - side * 0.1, t - 0.505) / 0.047
      if (ear < 0.55) return mix(c.cream, c.honey, 0.35)
      if (ear < 1) return lit(fur, ear, side * 0.4)
    }
    const arm = near(s, t, -0.1, 0.235, -0.155, 0.13) / 0.04
    if (arm < 1) return lit(fur, arm, -0.2)
    const hug = near(s, t, 0.1, 0.235, 0.21, 0.2) / 0.04
    if (hug < 1) return lit(fur, hug, 0.25)
    const tummy = oval(s, t, 0, 0.14, 0.072, 0.085)
    if (tummy < 1) return mix(c.cream, c.honey, 0.3 + smooth(0, 0.08, s) * 0.3)
    const body = oval(s, t, 0, 0.15, 0.125, 0.15)
    return body < 1 ? lit(fur, body, s / 0.125) : null
  }

  const rabbitColor = (x: number, y: number): Rgb | null => {
    const tilt = 0.12
    const dx = x - rabbit.x
    const dy = rabbit.y - y
    const s = dx * Math.cos(tilt) + dy * Math.sin(tilt)
    const t = dy * Math.cos(tilt) - dx * Math.sin(tilt)
    const cloth = mix(c.white, c.shade, 0.12)
    for (const side of [-1, 1]) {
      const foot = oval(s, t, side * 0.068, 0.035, 0.05, 0.04)
      if (foot < 1) return lit(cloth, foot, side * 0.3)
    }
    const head = oval(s, t, 0, 0.338, 0.087, 0.082)
    if (head < 1) return lit(cloth, head, s / 0.087)
    for (const side of [-1, 1]) {
      const ear = oval(s, t, side * 0.047, 0.475, 0.026, 0.092, -side * 0.12)
      if (ear < 0.55) return mix(c.rose, c.cream, 0.3)
      if (ear < 1) return lit(cloth, ear, side * 0.4)
    }
    if (oval(s, t, 0, 0.253, 0.055, 0.019) < 1) return c.gold
    const body = oval(s, t, 0, 0.14, 0.088, 0.13)
    if (body < 1) return mix(lit(c.blue, body, s / 0.088), c.white, Math.abs(((t * 22) % 1) - 0.5) < 0.12 ? 0.5 : 0)
    return null
  }

  const ballColor = (x: number, y: number): Rgb | null => {
    const s = (x - ball.x) / ball.r
    const t = (y - ball.y) / ball.r
    const d = Math.hypot(s, t)
    if (d > 1) return null
    if (Math.hypot(s + 0.38, t + 0.42) < 0.15) return c.white
    const band = t + 0.28 * s
    const color = Math.abs(band) < 0.2 ? c.cream : band < 0 ? c.red : c.blue
    return mix(color, c.umber, smooth(0.25, 1.2, d * 0.5 + (s + t) * 0.4) * 0.6)
  }

  const blockColor = (x: number, y: number): Rgb | null => {
    for (const b of blocks) {
      const s = (x - b.x) / b.r
      const t = (y - b.y) / b.r
      if (Math.max(Math.abs(s), Math.abs(t)) > 0.97) continue
      if (Math.max(Math.abs(s), Math.abs(t)) > 0.76) return mix(b.color, c.umber, 0.3 + s * 0.15)
      if (
        b.color === c.leaf
          ? Math.hypot(s, t) < 0.42
          : b.color === c.gold
            ? Math.abs(s) + Math.abs(t) < 0.52
            : t < 0.4 && t > -0.45 && Math.abs(s) < (t + 0.45) * 0.6
      )
        return mix(b.color, c.umber, 0.12)
      return mix(c.cream, c.honey, 0.2 + s * 0.12)
    }
    return null
  }
  const toy = (x: number, y: number) => bearColor(x, y) ?? rabbitColor(x, y) ?? ballColor(x, y) ?? blockColor(x, y)

  return {
    color(x, y) {
      const thing = toy(x, y)
      if (thing) return thing
      if (y > shelf) {
        const shadow = Math.max(
          ...[bear.x, rabbit.x, ball.x, aspect * 0.91].map((sx) => glow(x, y * 2.6, sx + 0.03, shelf * 2.6, 0.15)),
        )
        const wood = mix(c.honey, c.bark, smooth(shelf, 0.92, y) * 0.5 + drift(x * 2, y * 34) * 0.55)
        if (y > 0.915) return mix(c.bark, c.umber, 0.45 + drift(x * 3, y * 30) * 0.4)
        return mix(wood, c.umber, shadow * 0.6)
      }
      const wall = mix(c.teal, c.midnight, 0.25 + smooth(0.35, 1.15, Math.hypot(x - aspect * 0.4, y - 0.3)) * 0.6)
      return mix(wall, c.sun, glow(x, y, aspect * 0.36, 0.26, 0.5) * 0.42)
    },
    flow(x, y) {
      if (bearColor(x, y)) return Math.atan2(y - bear.y + 0.28, x - bear.x) + Math.PI / 2
      if (rabbitColor(x, y)) return 1.4
      if (ballColor(x, y)) return Math.atan2(y - ball.y, x - ball.x) + Math.PI / 2
      if (blockColor(x, y)) return 0.05
      return y > shelf ? 0.01 : -0.9 + drift(x * 3, y * 3) * 0.6
    },
    details(chance) {
      const stars = Array.from({ length: 26 }, () => {
        const x = chance() * aspect
        const y = chance() * 0.66
        const size = 0.005 + 0.004 * chance()
        return { x, y, length: size, width: size, angle: 0, color: c.sun }
      }).filter((d) => !toy(d.x, d.y))
      const dot = (x: number, y: number, size: number, color: Rgb): Dab => ({
        x,
        y,
        length: size,
        width: size,
        angle: 0,
        color,
      })
      const eyes = [
        [bear.x - 0.046, 0.37, 0.028],
        [bear.x + 0.046, 0.37, 0.028],
        [rabbit.x - 0.076, 0.452, 0.023],
        [rabbit.x - 0.009, 0.4435, 0.023],
      ].flatMap(([x, y, size]) => [
        dot(x, y, size, c.dark),
        dot(x, y, size * 0.9, c.dark),
        dot(x - size * 0.2, y - size * 0.22, size * 0.34, c.white),
      ])
      const nose = { ...dot(bear.x, 0.41, 0.03, c.umber), length: 0.042 }
      const smile = [-1, 1].map((side) => ({
        ...dot(bear.x + side * 0.012, 0.442, 0.006, c.umber),
        length: 0.028,
        angle: -side * 0.45,
      }))
      const snout = { ...dot(rabbit.x - 0.039, 0.48, 0.015, c.rust), length: 0.022 }
      return [...stars, ...eyes, nose, nose, ...smile, ...smile, snout, snout]
    },
  }
}

export const filmSketches: Record<Film, Draw> = { palms, road, feather, toys }
