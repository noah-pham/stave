import { mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"

const { chromium } = createRequire(import.meta.url)("playwright")
const [address, target] = process.argv.slice(2)
mkdirSync(target, { recursive: true })

const GRIPS = {
  rh: {
    1: [[64, 1]],
    2: [[64, 2]],
    3: [[64, 3]],
    4: [[64, 4]],
    5: [[67, 5]],
    chord: [
      [60, 1],
      [64, 3],
      [67, 5],
    ],
  },
  lh: {
    1: [[64, 1]],
    2: [[64, 2]],
    3: [[64, 3]],
    4: [[64, 4]],
    5: [[60, 5]],
    chord: [
      [60, 5],
      [64, 3],
      [67, 1],
    ],
  },
}

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
const page = await browser.newPage()
await page.route("**/openpiano/stage/stage.ts*", async (route) => {
  const response = await route.fetch()
  const draw = /renderer\.render\(scene, camera\);\s*scene\.background = null;/
  const source = await response.text()
  if (!draw.test(source)) throw new Error("stage.ts no longer draws the way this script expects")
  const body = source.replace(
    draw,
    `const matte = globalThis.matte
     if (matte !== undefined) { scene.background = null; instrument.visible = false; renderer.setClearColor(matte, 1) }
     renderer.render(scene, camera); instrument.visible = true; scene.background = null;`,
  )
  await route.fulfill({ response, body })
})
await page.goto(address)
const shots = await page.evaluate(async (grips) => {
  const { createStage } = await import("/src/vendor/openpiano/stage/stage.ts")
  const { planHands } = await import("/src/components/piano/stage/plan.ts")
  const canvas = document.createElement("canvas")
  const stage = await createStage(canvas, {
    quality: "mobile",
    maxPlateWidth: 3840,
    restScale: 1.5,
    firstAngle: "intimate",
    prefetch: [],
  })
  stage.setCrop({ x: 0.35, y: 0.55, w: 0.3, h: 0.45 })
  stage.size(960, 810)
  stage.setMarks(new Float32Array(88 * 4))
  const shot = (matte) => {
    globalThis.matte = matte
    stage.frame(1.12, "intimate")
    return canvas.toDataURL("image/png")
  }
  const shots = {}
  for (const [hand, fingers] of Object.entries(grips))
    for (const [name, keys] of Object.entries(fingers)) {
      stage.setNotes(planHands(keys.map(([midi, finger]) => ({ midi, finger, hand, time: 1, duration: 1.5 }))))
      stage.showHands(true)
      shots[`${hand}-${name}-hand`] = shot()
      shots[`${hand}-${name}-black`] = shot(0x000000)
      shots[`${hand}-${name}-white`] = shot(0xffffff)
      stage.showHands(false)
      shots[`${hand}-${name}-piano`] = shot()
    }
  return shots
}, GRIPS)
for (const [name, url] of Object.entries(shots))
  writeFileSync(`${target}/${name}.png`, Buffer.from(url.split(",")[1], "base64"))
await browser.close()
