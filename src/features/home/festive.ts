import { noise, rgb, type Rgb } from "./pigment"

export const festive = ["bells", "village", "candle"] as const
export type Festive = (typeof festive)[number]

export const isFestive = (scene: string): scene is Festive => festive.some((s) => s === scene)

type Dab = { x: number; y: number; length: number; width: number; angle: number; color: Rgb }
type Sketch = {
  color: (x: number, y: number) => Rgb
  flow: (x: number, y: number) => number
  details: (chance: () => number) => Dab[]
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => {
  const k = Math.min(1, Math.max(0, t))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}
const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const glow = (x: number, y: number, cx: number, cy: number, r: number) =>
  Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r))

const c = {
  midnight: rgb("#13224a"),
  blue: rgb("#24458a"),
  dusk: rgb("#5f86bd"),
  snow: rgb("#fbf3e0"),
  shade: rgb("#a9bedb"),
  deep: rgb("#6484b4"),
  flame: rgb("#ffd98a"),
  amber: rgb("#f0a03c"),
  ember: rgb("#c8552a"),
  gold: rgb("#e3a637"),
  bronze: rgb("#8f5420"),
  umber: rgb("#4a2a18"),
  wine: rgb("#a92a2a"),
  berry: rgb("#d5402f"),
  fir: rgb("#1d4632"),
  pine: rgb("#3c6b3c"),
  dark: rgb("#10261f"),
}

function flakes(chance: () => number, count: number, aspect: number, spare: (x: number, y: number) => boolean): Dab[] {
  return Array.from({ length: count }, () => {
    const size = 0.0045 + 0.0075 * chance() ** 2
    return { x: chance() * aspect, y: chance(), length: size, width: size, angle: chance() * 3, color: c.snow }
  }).filter((d) => !spare(d.x, d.y))
}

function sprig(chance: () => number, x: number, y: number, angle: number, length: number, needle: number): Dab[] {
  const count = Math.round(length * 170)
  return Array.from({ length: count }, (_, i) => {
    const t = i / count
    const side = i % 2 ? 1 : -1
    const lean = angle + side * (0.5 + 0.45 * chance())
    const reach = needle * (1.1 - 0.55 * t) * (0.75 + 0.5 * chance())
    const px = x + Math.cos(angle) * length * t
    const py = y + Math.sin(angle) * length * t
    const pick = chance()
    return {
      x: px + (Math.cos(lean) * reach) / 2,
      y: py + (Math.sin(lean) * reach) / 2,
      length: reach,
      width: 0.0065,
      angle: lean,
      color: pick > 0.93 ? c.snow : pick > 0.5 ? c.pine : pick > 0.16 ? c.fir : c.dark,
    }
  })
}

function berry(x: number, y: number, r: number): Dab[] {
  return [
    { x, y, length: r * 2, width: r * 2, angle: 0, color: c.wine },
    { x: x - r * 0.15, y: y - r * 0.15, length: r * 1.4, width: r * 1.4, angle: 0, color: c.berry },
    { x: x - r * 0.35, y: y - r * 0.4, length: r * 0.5, width: r * 0.45, angle: 0, color: c.snow },
  ]
}

type Bell = { x: number; y: number; tilt: number; size: number }

function inBell({ x, y, tilt, size }: Bell, px: number, py: number) {
  const dx = (px - x) / size
  const dy = (py - y) / size
  return { s: dx * Math.cos(tilt) + dy * Math.sin(tilt), t: dy * Math.cos(tilt) - dx * Math.sin(tilt) }
}

function bellColor(bell: Bell, px: number, py: number): Rgb | null {
  const { s, t } = inBell(bell, px, py)
  if (Math.hypot(s / 0.44, (t - 1) / 0.09) < 0.84) return mix(c.umber, c.dark, 0.3 + s)
  if (Math.hypot(s - 0.03, t - 1.09) < 0.085) return mix(c.gold, c.bronze, 0.5 + s * 5)
  if (Math.abs(Math.hypot(s, t + 0.05) - 0.07) < 0.028) return c.bronze
  const body = t < 0 || t > 1.09 ? 0 : 0.25 * Math.sqrt(Math.min(1, t / 0.2)) + 0.06 * t + 0.14 * t ** 5
  const rim = 0.45 * Math.sqrt(Math.max(0, 1 - ((t - 1) / 0.09) ** 2))
  const half = Math.max(t < 1 ? body : 0, rim)
  if (Math.abs(s) >= half) return null
  const round = s / half
  const base =
    round < -0.4 ? mix(c.bronze, c.gold, (round + 1) / 0.6) : mix(c.gold, c.umber, smooth(-0.15, 1.05, round) * 0.9)
  const shine = Math.exp(-(((round + 0.38) / 0.17) ** 2)) * smooth(0.02, 0.2, t)
  const lit = mix(base, c.flame, shine)
  const band = Math.abs(t - 0.78) < 0.018 || Math.abs(t - 0.24) < 0.014
  return band ? mix(lit, c.umber, 0.6) : round > 0.86 ? mix(lit, c.dusk, 0.45) : lit
}

function bells(aspect: number, seed: number): Sketch {
  const drift = noise(seed ^ 0x33)
  const mid = aspect / 2
  const pair: Bell[] = [
    { x: mid - 0.075, y: 0.27, tilt: 0.3, size: 0.5 },
    { x: mid + 0.085, y: 0.27, tilt: -0.34, size: 0.47 },
  ]
  const lights = Array.from({ length: 11 }, (_, i) => ({
    x: (aspect * (i + 0.2 + 0.7 * drift(i * 3.1, 2.5))) / 11,
    y: 0.38 + 0.36 * drift(i * 5.7, 8.5),
    r: 0.014 + 0.018 * drift(i * 2.3, 5.5),
  }))
  const hill = (x: number) => 0.85 - 0.05 * Math.sin(x * 2.6 + 0.6)
  const garland = (x: number) => 0.075 + 0.13 * (1 - ((x - mid) / mid) ** 2)
  const bellAt = (x: number, y: number) => bellColor(pair[0], x, y) ?? bellColor(pair[1], x, y)

  return {
    color(x, y) {
      const bell = bellAt(x, y)
      if (bell) return bell
      if (y > hill(x)) return mix(c.snow, c.shade, smooth(0, 0.16, y - hill(x)) * 0.9)
      let sky = mix(c.midnight, c.blue, smooth(0.05, 0.6, y))
      sky = mix(sky, c.dusk, smooth(0.5, 0.88, y) * 0.75)
      sky = mix(sky, c.amber, glow(x, y, mid, 0.55, 0.42) * 0.22)
      for (const l of lights) {
        const d = Math.hypot(x - l.x, y - l.y)
        if (d < l.r) return mix(c.flame, c.amber, d / l.r)
        sky = mix(sky, c.amber, glow(x, y, l.x, l.y, l.r * 2) * 0.55)
      }
      return sky
    },
    flow(x, y) {
      for (const bell of pair) {
        const { s, t } = inBell(bell, x, y)
        if (t > 0 && t < 1.1 && Math.abs(s) < 0.45) return bell.tilt + (t > 0.9 ? 0 : Math.PI / 2 - s * 0.7)
      }
      return y > hill(x) ? -0.1 : -0.95 + drift(x * 3, y * 3) * 0.5
    },
    details(chance) {
      const dabs = flakes(chance, 150, aspect, (x, y) => bellAt(x, y) !== null)
      for (let x = -0.02; x < aspect + 0.03; x += 0.031) {
        const away = x < mid ? Math.PI : 0
        for (const lift of [-0.75, 0.15, 0.95])
          dabs.push(...sprig(chance, x, garland(x) - 0.015, away + (x < mid ? -lift : lift), 0.12, 0.05))
      }
      for (const angle of [-2.7, -2.1, -1.6, -1, -0.4]) dabs.push(...sprig(chance, mid, 0.225, angle, 0.17, 0.05))
      for (let i = 0; i < 13; i++) {
        const x = (aspect * (i + 0.2 + 0.6 * chance())) / 13
        if (Math.abs(x - mid) > 0.17) dabs.push(...berry(x, garland(x) + 0.05 * (chance() - 0.4), 0.0155))
      }
      return [...dabs, ...bow(mid, 0.215, 0.2)]
    },
  }
}

function bow(x: number, y: number, size: number): Dab[] {
  const dabs: Dab[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 26; i++) {
      const t = i / 26
      const tail = { x: x + side * size * (0.1 + 0.52 * t), y: y + size * (0.12 + 0.95 * t - 0.25 * t * t) }
      dabs.push({
        ...tail,
        length: size * 0.2,
        width: size * 0.17,
        angle: 1.05 * side,
        color: mix(c.wine, c.umber, 0.25),
      })
      if (i % 3 === 0)
        dabs.push({ ...tail, length: size * 0.2, width: size * 0.045, angle: 1.05 * side, color: c.berry })
    }
    for (let ring = 1; ring >= 0.25; ring -= 0.15)
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2
        const reach = 0.42 * ring * Math.cos(a)
        dabs.push({
          x: x + side * size * (0.46 + reach),
          y: y - size * 0.08 + size * Math.sin(a) * ring * 0.25 * (0.55 + (0.42 + reach) * 0.75),
          length: size * 0.16,
          width: size * 0.09,
          angle: side * (a + Math.PI / 2),
          color: ring < 0.5 ? mix(c.wine, c.dark, 0.45) : Math.sin(a) < -0.2 ? c.berry : c.wine,
        })
      }
  }
  dabs.push({ x, y, length: size * 0.26, width: size * 0.28, angle: Math.PI / 2, color: c.wine })
  dabs.push({
    x: x - size * 0.03,
    y: y - size * 0.02,
    length: size * 0.18,
    width: size * 0.1,
    angle: 1.4,
    color: c.berry,
  })
  return dabs
}

type House = { x: number; y: number; w: number; h: number; wall: Rgb }

function village(aspect: number, seed: number): Sketch {
  const drift = noise(seed ^ 0x51)
  const star = { x: aspect * 0.26, y: 0.22 }
  const church = { x: aspect * 0.6, y: 0.66 }
  const far = (x: number) => 0.5 - 0.07 * Math.sin(x * 3.1 + 0.4) - 0.03 * Math.sin(x * 7.3)
  const ground = (x: number) => 0.655 + 0.022 * Math.sin(x * 4.2 + 1.2)
  const front = (x: number) => 0.87 - 0.05 * Math.sin(x * 2.4 + 0.3)
  const houses: House[] = [
    { x: aspect * 0.14, y: 0.71, w: 0.17, h: 0.1, wall: c.ember },
    { x: aspect * 0.34, y: 0.685, w: 0.14, h: 0.085, wall: c.bronze },
    { x: aspect * 0.86, y: 0.72, w: 0.19, h: 0.11, wall: c.ember },
  ]
  const windows = [
    ...houses.flatMap((h) => [-0.25, 0.25].map((s) => ({ x: h.x + s * h.w, y: h.y - h.h * 0.48, w: 0.017, h: 0.022 }))),
    { x: church.x - 0.055, y: church.y - 0.07, w: 0.013, h: 0.032 },
    { x: church.x + 0.075, y: church.y - 0.07, w: 0.013, h: 0.032 },
    { x: church.x + 0.13, y: church.y - 0.07, w: 0.013, h: 0.032 },
    { x: church.x - 0.055, y: church.y - 0.215, w: 0.012, h: 0.02 },
  ]
  const trees = [0.03, 0.235, 0.455, 0.745, 0.975].map((u, i) => ({
    x: aspect * u,
    y: 0.73 + 0.05 * drift(i * 4.1, 1.5),
    h: 0.19 + 0.1 * drift(i * 2.7, 6.5),
  }))

  const building = (x: number, y: number): Rgb | null => {
    for (const w of windows)
      if (Math.abs(x - w.x) < w.w && Math.abs(y - w.y) < w.h)
        return mix(c.flame, c.amber, Math.abs(y - w.y) / w.h - 0.2)
    const tower = x - church.x + 0.055
    const up = church.y - y
    if (Math.abs(tower) < 0.052 && up > 0 && up < 0.27) return mix(rgb("#d9b98c"), c.bronze, smooth(-0.02, 0.06, tower))
    if (up >= 0.27 && up < 0.5 && Math.abs(tower) < 0.066 * (1 - (up - 0.27) / 0.23)) return tower < 0 ? c.snow : c.deep
    if (Math.abs(tower) < 0.004 && up >= 0.5 && up < 0.55) return c.gold
    if (Math.abs(tower) < 0.016 && Math.abs(up - 0.53) < 0.004) return c.gold
    const nave = x - church.x
    if (nave > 0 && nave < 0.19 && up > 0 && up < 0.125) return mix(rgb("#d9b98c"), c.bronze, 0.25 + nave * 2)
    if (up >= 0.125 && up < 0.215 && nave > -0.01 && nave < 0.2 - (up - 0.125) * 0.7)
      return mix(c.snow, c.shade, nave * 3)
    for (const h of houses) {
      const dx = x - h.x
      const rise = h.y - y
      if (Math.abs(dx) < h.w / 2 && rise > 0 && rise < h.h) return mix(h.wall, c.umber, 0.3 + dx * 3)
      if (rise >= h.h && rise < h.h * 1.85 && Math.abs(dx) < h.w * 0.6 - (rise - h.h) * 0.75)
        return mix(c.snow, c.shade, 0.25 + dx * 4)
      if (rise >= h.h && rise < h.h * 2.2 && Math.abs(dx - h.w * 0.27) < 0.014) return c.umber
    }
    return null
  }

  return {
    color(x, y) {
      const wall = y < front(x) ? building(x, y) : null
      if (wall) return wall
      if (y > ground(x)) {
        let snow = y > front(x) ? mix(c.snow, c.shade, smooth(0, 0.16, y - front(x))) : mix(c.shade, c.snow, 0.35)
        if (y < front(x)) snow = mix(snow, c.deep, smooth(0.09, 0, front(x) - y) * 0.7)
        const path = aspect * 0.52 + 0.16 * Math.sin((y - 0.66) * 9) - (y - 0.66) * 0.35
        if (Math.abs(x - path) < 0.012 + (y - 0.64) * 0.16) snow = mix(snow, c.deep, 0.4)
        for (const w of windows) snow = mix(snow, c.amber, glow(x, y * 1.4, w.x, (w.y + 0.1) * 1.4, 0.07) * 0.5)
        return snow
      }
      if (y > far(x)) return mix(c.deep, c.blue, 0.15 + smooth(0.4, 0.1, y - far(x)) * 0.3)
      let sky = mix(c.midnight, c.blue, smooth(0, 0.42, y))
      sky = mix(sky, c.dusk, smooth(0.25, 0.55, y) * 0.55)
      return mix(sky, c.flame, glow(x, y, star.x, star.y, 0.12) * 0.55)
    },
    flow(x, y) {
      if (building(x, y)) return Math.PI / 2
      if (y > ground(x)) return -0.12 + drift(x * 2, y * 3) * 0.3
      if (y > far(x)) return -0.35
      return Math.atan2(y - star.y, x - star.x) + Math.PI / 2
    },
    details(chance) {
      const dabs: Dab[] = []
      for (let i = 0; i < 46; i++) {
        const x = chance() * aspect
        const y = chance() * 0.42
        const size = 0.005 + 0.006 * chance()
        if (!building(x, y))
          dabs.push({ x, y, length: size, width: size, angle: 0, color: chance() > 0.4 ? c.snow : c.flame })
      }
      for (const [angle, length] of [
        [Math.PI / 2, 0.2],
        [0, 0.13],
        [0.78, 0.07],
        [-0.78, 0.07],
      ])
        dabs.push({ ...star, length, width: 0.011, angle, color: c.flame })
      dabs.push({ ...star, length: 0.034, width: 0.034, angle: 0, color: c.snow })
      for (const tree of trees) dabs.push(...firTree(chance, tree.x, tree.y, tree.h))
      return [...dabs, ...flakes(chance, 120, aspect, (_, y) => y > 0.9)]
    },
  }
}

function firTree(chance: () => number, x: number, y: number, h: number): Dab[] {
  const dabs: Dab[] = [{ x, y: y - 0.005, length: 0.045, width: 0.014, angle: Math.PI / 2, color: c.umber }]
  const rows = Math.round(h * 75)
  for (let row = 0; row < rows; row++) {
    const t = 1 - row / rows
    const half = h * 0.36 * t * (0.72 + 0.28 * ((row % 4) / 3))
    const count = 2 + Math.round(half * 110)
    for (let i = 0; i < count; i++) {
      const s = (i / (count - 1)) * 2 - 1
      const pick = chance()
      dabs.push({
        x: x + s * half,
        y: y - h * (1 - t) - 0.02 + Math.abs(s) * half * 0.35,
        length: 0.024,
        width: 0.009,
        angle: s < 0 ? Math.PI - 0.7 : 0.7,
        color: row % 4 === 0 && pick > 0.35 ? c.snow : pick > 0.6 ? c.pine : pick > 0.2 ? c.fir : c.dark,
      })
    }
  }
  return dabs
}

function candle(aspect: number, seed: number): Sketch {
  const drift = noise(seed ^ 0x77)
  const mid = aspect * 0.5
  const wick = { x: mid + 0.0, y: 0.345 }
  const sill = 0.8
  const edge = { left: aspect * 0.13, right: aspect * 0.87, top: 0.07 }
  const hill = (x: number) => 0.55 - 0.06 * Math.sin(x * 3.4 + 2.2)
  const nearHill = (x: number) => 0.68 + 0.05 * Math.sin(x * 3 + 0.3)
  const flame = (x: number, y: number) => {
    const up = (wick.y - y + 0.012) / 0.125
    return up > 0 && up < 1 ? 0.034 * Math.sqrt(up) * (1 - up) * 2.1 - Math.abs(x - wick.x) : -1
  }
  const onCandle = (x: number, y: number) =>
    Math.abs(x - mid) < 0.05 && y > 0.375 + 0.008 * Math.sin(x * 90) && y < 0.76
  const holder = (x: number, y: number) => {
    const dish = Math.hypot((x - mid) / 0.15, (y - 0.79) / 0.034) < 1
    const cup = Math.abs(x - mid) < 0.066 - (y - 0.735) * 0.1 && y > 0.735 && y < 0.79
    const ring = Math.abs(Math.hypot(x - mid - 0.165, y - 0.775) - 0.032) < 0.01
    return dish || cup || ring
  }
  const bars = (x: number, y: number) =>
    x < edge.left || x > edge.right || y < edge.top || Math.abs(x - mid) < 0.013 || Math.abs(y - 0.3) < 0.013

  return {
    color(x, y) {
      const light = glow(x, y, wick.x, wick.y - 0.03, 0.3)
      const lick = flame(x, y)
      if (lick > 0) return lick > 0.013 ? c.snow : lick > 0.006 ? c.flame : c.amber
      if (onCandle(x, y)) {
        const wax = mix(c.snow, rgb("#d8a878"), smooth(-0.03, 0.055, x - mid))
        return mix(wax, c.amber, smooth(0.17, 0, y - 0.375) * 0.4)
      }
      if (holder(x, y)) return mix(c.gold, c.umber, smooth(-0.13, 0.16, x - mid) * 0.75 + smooth(0.77, 0.83, y) * 0.3)
      if (y > sill) {
        const wood = mix(rgb("#8a4a26"), c.umber, smooth(sill, 1, y) * 0.8 + drift(x * 3, y * 26) * 0.3)
        return mix(wood, c.amber, glow(x * 0.7, y, mid * 0.7, sill, 0.17) * 0.6)
      }
      if (bars(x, y)) {
        const outer = x < edge.left - 0.045 || x > edge.right + 0.045 || y < edge.top - 0.035
        const wood = outer ? mix(rgb("#5a2320"), c.umber, 0.35) : mix(rgb("#a2683a"), c.umber, 0.25)
        return mix(wood, c.amber, light * 0.75)
      }
      const drifted = sill - 0.03 - 0.045 * smooth(0.16, 0, Math.min(x - edge.left, edge.right - x))
      if (y > drifted) return mix(c.snow, c.flame, light)
      let view = mix(c.midnight, c.blue, smooth(0, 0.45, y))
      view = mix(view, c.dusk, smooth(0.2, 0.55, y) * 0.8)
      if (y > hill(x)) view = mix(c.shade, c.deep, smooth(0, 0.14, y - hill(x)) * 0.8)
      if (y > nearHill(x)) view = mix(c.snow, c.shade, smooth(0, 0.14, y - nearHill(x)))
      return mix(view, c.amber, light * 0.62)
    },
    flow(x, y) {
      if (flame(x, y) > 0 || onCandle(x, y)) return Math.PI / 2
      if (y > sill - 0.06) return 0.02
      if (bars(x, y)) return x < edge.left || x > edge.right || Math.abs(x - mid) < 0.013 ? Math.PI / 2 : 0
      return y > hill(x) ? 0.12 : -0.9 + drift(x * 3, y * 3) * 0.4
    },
    details(chance) {
      const seen = (x: number, y: number) =>
        !bars(x, y) && y < sill - 0.04 && !onCandle(x, y) && !holder(x, y) && Math.hypot(x - wick.x, y - wick.y) > 0.09
      const outside = [
        ...firTree(chance, aspect * 0.23, 0.66, 0.25),
        ...firTree(chance, aspect * 0.31, 0.64, 0.17),
        ...firTree(chance, aspect * 0.77, 0.67, 0.28),
        ...flakes(chance, 170, aspect, () => false),
      ].filter((d) => seen(d.x, d.y))
      const branches = [-1, 1].flatMap((side) => {
        const from = mid + side * 0.19
        const out = side < 0 ? Math.PI : 0
        return [-0.22, 0.02, 0.24].flatMap((lift, i) =>
          sprig(chance, from, 0.845, out + side * lift, 0.34 - i * 0.05, 0.062),
        )
      })
      const berries = [-0.36, -0.29, -0.25, 0.27, 0.31, 0.4].flatMap((dx) =>
        berry(mid + dx, 0.84 + 0.03 * (chance() - 0.5), 0.0175),
      )
      const thread: Dab = { x: wick.x, y: wick.y + 0.022, length: 0.03, width: 0.006, angle: 1.5, color: c.umber }
      return [...outside, ...branches, ...berries, thread]
    },
  }
}

const sketches: Record<Festive, (aspect: number, seed: number) => Sketch> = { bells, village, candle }

const LAYERS = [
  { size: 0.036, from: 0 },
  { size: 0.018, from: 26 },
  { size: 0.0095, from: 30 },
  { size: 0.0055, from: 38 },
]

export function paintFestive(out: Uint8ClampedArray, w: number, h: number, seed: number, scene: Festive) {
  const sketch = sketches[scene](w / h, seed)
  const tooth = noise(seed ^ 0x2f1)
  const bristle = noise(seed ^ 0x6d3)
  let state = seed || 1
  const chance = () => {
    state = Math.imul(state ^ (state >>> 15), state | 1)
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61)
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296
  }

  for (let i = 0; i < out.length; i += 4) {
    out[i] = c.snow[0]
    out[i + 1] = c.snow[1]
    out[i + 2] = c.snow[2]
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
