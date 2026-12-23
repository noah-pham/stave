import { writeFile } from "node:fs/promises"
import { chromium } from "playwright"
import { hash, paint } from "../src/features/home/paint.ts"

const SIZE = 1024
const GRAIN = 4.5
const CREAM = [255, 246, 222]

const WIDE = 1600
const hillside = new Uint8ClampedArray(WIDE * SIZE * 4)
paint(hillside, WIDE, SIZE, hash("stave-7"), "summer", GRAIN, true)
const pixels = new Uint8ClampedArray(SIZE * SIZE * 4)
for (let y = 0; y < SIZE; y++) pixels.set(hillside.subarray(y * WIDE * 4, (y * WIDE + SIZE) * 4), y * SIZE * 4)

const CLEF =
  "M314 801Q300 854 291 906Q282 958 282 1012Q282 1059 288 1100Q295 1142 307 1177Q320 1217 341 1252Q362 1288 386 1311Q409 1334 427 1334Q451 1334 493 1249Q514 1206 524 1156Q534 1106 534 1049Q534 978 515 908Q496 837 460 775Q423 713 372 666L407 498Q422 500 432 501Q442 502 447 502Q508 502 556 468Q604 433 632 377Q661 321 661 254Q661 177 622 116Q582 54 503 25Q508 8 532 -117Q538 -147 541 -164Q544 -182 545 -195Q546 -208 546 -225Q546 -275 522 -314Q497 -354 456 -376Q414 -398 363 -398Q311 -398 271 -378Q231 -359 208 -324Q185 -290 185 -245Q185 -197 212 -165Q238 -133 287 -133Q329 -133 356 -164Q382 -194 382 -236Q382 -272 357 -299Q332 -326 292 -326H282Q308 -365 364 -365Q433 -365 472 -320Q511 -275 511 -205Q511 -188 507 -160Q503 -131 493 -91Q483 -51 478 -25Q472 1 470 12Q436 2 390 2Q304 2 222 52Q142 102 96 184Q50 266 50 361Q50 451 91 530Q132 609 192 675Q253 741 314 801ZM341 826Q364 838 390 870Q416 903 440 945Q464 987 479 1030Q494 1072 494 1106Q494 1142 483 1163Q472 1184 445 1184Q421 1184 398 1162Q376 1140 358 1104Q341 1067 331 1022Q321 977 321 930Q321 898 328 872Q334 846 341 826ZM495 55Q593 97 593 227Q593 270 571 306Q549 341 512 362Q475 383 429 383ZM398 379Q371 373 347 354Q323 334 308 306Q294 279 294 248Q294 223 307 196Q320 170 339 154Q352 142 365 136Q380 129 380 123Q380 120 370 117Q332 126 302 151Q271 176 254 212Q236 247 236 287Q236 330 254 370Q271 410 302 442Q334 474 374 490L345 641Q229 547 174 456Q120 366 120 277Q120 212 154 156Q188 100 247 66Q306 31 380 31Q400 31 420 35Q441 39 464 45Z"

function drawStave({ middle, half, line, from, clefAt, clefWeight, notes }) {
  const at = (x, k) => middle(x) + (k / 2) * half(x)
  const near = (x) => half(x) / half(from)
  const tilt = (x) => (Math.atan2(middle(x + 0.01) - middle(x - 0.01), 0.02) * 180) / Math.PI
  const px = (n) => (n * SIZE).toFixed(1)
  const steps = Array.from({ length: 41 }, (_, i) => from + ((1.03 - from) * i) / 40)

  const lines = [-2, -1, 0, 1, 2].map((k) => {
    const edge = (side) => steps.map((x) => `${px(x)} ${px(at(x, k) + (side * line * near(x)) / 2)}`)
    return `<path d="M${edge(-1).join("L")}L${edge(1).reverse().join("L")}Z"/>`
  })
  const s = (half(clefAt) * 2 * SIZE) / 1000
  const clef = `<path transform="translate(${px(clefAt)} ${px(middle(clefAt))}) rotate(${tilt(clefAt)}) scale(${s} ${-s}) translate(-330 -500)" stroke="#fff6de" stroke-width="${clefWeight}" d="${CLEF}"/>`
  const heads = notes.map(([x, step]) => {
    const r = (half(x) / 4) * SIZE * 1.15
    return `<g transform="translate(${px(x)} ${px(at(x, step / 2))}) rotate(${tilt(x)})"><ellipse rx="${r * 1.3}" ry="${r}" transform="rotate(-20)"/><path d="M${r * 0.82} ${-r * 0.3}h${r * 0.42}v${-r * 6}h${-r * 0.42}z"/></g>`
  })
  return `<g fill="#fff6de">${lines.join("")}${clef}${heads.join("")}</g>`
}

const HOME_SCREEN = drawStave({
  middle: (x) => 0.6 - 0.4 * x ** 0.85,
  half: (x) => 0.185 - 0.095 * x,
  line: 0.019,
  from: 0.07,
  clefAt: 0.27,
  clefWeight: 16,
  notes: [
    [0.55, 5],
    [0.79, 5],
  ],
})
const TINY = drawStave({
  middle: (x) => 0.6 - 0.26 * x,
  half: (x) => 0.29 - 0.07 * x,
  line: 0.042,
  from: -0.03,
  clefAt: 0.44,
  clefWeight: 50,
  notes: [],
})

const browser = await chromium.launch()
const page = await browser.newPage()
const files = await page.evaluate(
  async ({ base64, SIZE, GRAIN, CREAM, HOME_SCREEN, TINY }) => {
    const sky = new ImageData(
      Uint8ClampedArray.from(atob(base64), (c) => c.charCodeAt(0)),
      SIZE,
      SIZE,
    )
    const canvas = (size) => Object.assign(document.createElement("canvas"), { width: size, height: size })
    const shape = async (drawing, blur) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${drawing}</svg>`
      const img = new Image()
      img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
      await img.decode()
      const ctx = canvas(SIZE).getContext("2d")
      ctx.filter = `blur(${blur}px)`
      ctx.drawImage(img, 0, 0)
      return ctx.getImageData(0, 0, SIZE, SIZE).data
    }
    const tooth = (x, y) => {
      const n = Math.sin(Math.floor(x / GRAIN) * 127.1 + Math.floor((y + x * 0.6) / (GRAIN * 2.4)) * 311.7) * 43758.5453
      return n - Math.floor(n)
    }
    const paintOver = async (drawing) => {
      const image = new ImageData(new Uint8ClampedArray(sky.data), SIZE, SIZE)
      const mask = await shape(drawing, 3)
      for (let y = 0, i = 0; y < SIZE; y++)
        for (let x = 0; x < SIZE; x++, i += 4) {
          const t = tooth(x, y)
          if (mask[i + 3] / 255 < 0.3 + t * 0.35) continue
          for (let k = 0; k < 3; k++) image.data[i + k] = CREAM[k] - t * 8
        }
      const c = canvas(SIZE)
      c.getContext("2d").putImageData(image, 0, 0)
      return c
    }
    const master = await paintOver(HOME_SCREEN)
    const tiny = await paintOver(TINY)

    const png = (size, from = master, corner = 0) => {
      const c = canvas(size)
      const ctx = c.getContext("2d")
      ctx.imageSmoothingQuality = "high"
      if (corner) {
        ctx.beginPath()
        ctx.roundRect(0, 0, size, size, size * corner)
        ctx.clip()
      }
      ctx.drawImage(from, 0, 0, size, size)
      return c.toDataURL("image/png").split(",")[1]
    }
    return {
      "apple-touch-icon.png": png(180),
      "icons/icon-192.png": png(192),
      "icons/icon-512.png": png(512),
      "icons/mark-96.png": png(96, tiny, 0.24),
    }
  },
  { base64: Buffer.from(pixels.buffer).toString("base64"), SIZE, GRAIN, CREAM, HOME_SCREEN, TINY },
)
await browser.close()

for (const [name, data] of Object.entries(files)) {
  await writeFile(new URL(`../public/${name}`, import.meta.url), Buffer.from(data, "base64"))
  console.log(name)
}

await writeFile(
  new URL("../public/favicon.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><clipPath id="c"><rect width="${SIZE}" height="${SIZE}" rx="240"/></clipPath><g clip-path="url(#c)"><path fill="#2e74cd" d="M0 0h1024v1024H0z"/><path fill="#d9822f" d="M0 900c360 0 640-60 1024-250v374H0z"/>${TINY}</g></svg>\n`,
)
console.log("favicon.svg")
