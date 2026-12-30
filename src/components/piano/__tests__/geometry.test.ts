import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import keys from "@openpiano/motion/data/keys.json"
import { views } from "@openpiano/motion/views"
import { cropFor, FRAME_ASPECT, keyAt, keyBackEdge, keyCentreAt, VIEW, whiteKeyWidth } from "../stage/geometry"

const screens = [
  { width: 1440, height: 300, rail: 38 },
  { width: 926, height: 130, rail: 26 },
  { width: 428, height: 305, rail: 38 },
]

function stageCamera(crop: ReturnType<typeof cropFor>) {
  const [eye, look, fov] = views[VIEW]
  const camera = new PerspectiveCamera(fov, FRAME_ASPECT, 10, 6000)
  camera.position.set(...eye)
  camera.lookAt(...look)
  camera.setViewOffset(1920, 1080, crop.x * 1920, crop.y * 1080, crop.w * 1920, crop.h * 1080)
  camera.updateMatrixWorld()
  return camera
}

describe.each(screens)("keys on a $width x $height piano", (screen) => {
  const crop = cropFor(55, 79, screen)
  const camera = stageCamera(crop)
  const seen = (x: number, y: number, z: number) => {
    const p = new Vector3(x, y, z).project(camera)
    return [(p.x + 1) / 2, (1 - p.y) / 2]
  }

  it("sit where the 3D stage draws them", () => {
    const [left, right] = keys[60 - 21].limits
    expect(whiteKeyWidth(crop)).toBeCloseTo(seen(right, 0, 0)[0] - seen(left, 0, 0)[0], 6)
    expect(keyBackEdge(crop)).toBeCloseTo(seen(0, 0, -150)[1], 6)
    expect(keyCentreAt(crop, 60, keyBackEdge(crop))).toBeCloseTo(seen(keys[60 - 21].x, 0, -150)[0], 6)
  })

  it("answer to a press", () => {
    for (const key of keys.filter(({ pitch }) => pitch >= 55 && pitch <= 79)) {
      const [u, v] = key.black ? seen(key.x, 12.6, -100) : seen(key.x, 0, -20)
      expect(keyAt(crop, u, v)).toBe(key.pitch)
    }
    expect(keyAt(crop, 0.5, seen(0, 0, 60)[1])).toBeNull()
  })
})
