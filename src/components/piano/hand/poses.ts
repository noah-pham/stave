import { Matrix4, Quaternion, Vector3 } from "three"
import rig from "@openpiano/motion/data/rig.json"
import { isBlack } from "@/music/notes"
import { keyCentre } from "../layout"

export type FingeredKey = { midi: number; finger: number }
export type HandShape = { x: number; z: number; turn: number; swing: number[]; curl: number[]; glow: number[] }

export const KEY_PITCH = 23.5

const WHITE_KEY_TOP = 0.6
const TIP_ON_WHITE = 0.78
const BETWEEN_BLACKS = 0.5
const EDGE = 0.45
const BLACK_ROWS = [0.28, 0.4, 0.5]
const TIP_CLEARANCE = 0.3
const REST_FROM_FRONT = [0.6, 1.5, 1.7, 1.5, 1.15]
const NATURAL_REACH = 0.86
const FULL_REACH = 0.985
const DRIFT_COST = 0.22
const WIDEST_SWING = 0.5
const WAITING_WEIGHT = 0.6
const TURN_COST = 6
const MOST_CURL = 1.5
const KNUCKLE_SHARE = 0.45
const JOINT_SHARE = [-0.42, 0.95, 0.62]

const up = new Vector3(0, 1, 0)
const digits = rig.map((points) => {
  const joints = points.map((p) => new Vector3(...p))
  const bones = joints.slice(1).map((p, i) => p.clone().sub(joints[i]))
  const ahead = joints[3].clone().sub(joints[0]).setY(0)
  return {
    joints,
    bones,
    angle: Math.atan2(ahead.x, -ahead.z),
    across: new Vector3().crossVectors(up, ahead).normalize(),
    reach: ahead.length(),
  }
})

function bend(finger: number, curl: number) {
  const { bones, across } = digits[finger]
  let pitch = 0
  return bones.map((bone, i) => {
    pitch += curl * JOINT_SHARE[i] * (finger === 0 && i === 0 ? 0.4 : 1)
    const turn = new Quaternion().setFromAxisAngle(across, pitch)
    return { turn, bone: bone.clone().applyQuaternion(turn) }
  })
}

const reachOf = (finger: number, curl: number) => {
  const tip = bend(finger, curl).reduce((sum, { bone }) => sum.add(bone), new Vector3())
  return Math.hypot(tip.x, tip.z)
}

function curlFor(finger: number, distance: number) {
  let straight = 0
  let curled = MOST_CURL
  for (let i = 0; i < 14; i++) {
    const middle = (straight + curled) / 2
    if (reachOf(finger, middle) > distance) straight = middle
    else curled = middle
  }
  return (straight + curled) / 2
}

function tipTarget({ midi, finger }: FingeredKey, side: number, keyLength: number, weight: number) {
  const front = keyLength - REST_FROM_FRONT[finger - 1]
  const open = Math.max(keyLength * WHITE_KEY_TOP + TIP_CLEARANCE, Math.min(front, keyLength * TIP_ON_WHITE))
  const [furthest, ideal, nearest] = (
    isBlack(midi) ? BLACK_ROWS.map((row) => row * keyLength) : [keyLength * BETWEEN_BLACKS, open, keyLength - EDGE]
  ).map((row) => row * KEY_PITCH)
  return { finger: finger - 1, x: keyCentre(midi) * KEY_PITCH * side, furthest, ideal, nearest, weight }
}

type Target = ReturnType<typeof tipTarget>

function aim({ finger, x, furthest, ideal, nearest }: Target, hand: { x: number; z: number; turn: number }) {
  const root = digits[finger].joints[0]
  const c = Math.cos(hand.turn)
  const s = Math.sin(hand.turn)
  const dx = x - (hand.x + root.x * c - root.z * s)
  const rootZ = hand.z + root.x * s + root.z * c
  const natural = rootZ - Math.sqrt(Math.max(0, (digits[finger].reach * NATURAL_REACH) ** 2 - dx * dx))
  const z = Math.max(furthest, Math.min(nearest, natural))
  const dz = z - rootZ
  return {
    drift: (z - ideal) / KEY_PITCH,
    swing: Math.atan2(dx, -dz) - hand.turn - digits[finger].angle,
    reach: Math.hypot(dx, dz) / digits[finger].reach,
  }
}

function strain(targets: Target[], hand: { x: number; z: number; turn: number }) {
  let sum = (hand.turn * TURN_COST) ** 2
  for (const target of targets) {
    const { swing, reach, drift } = aim(target, hand)
    const effort = (swing * (target.finger ? 2.4 : 1)) ** 2 + ((reach - NATURAL_REACH) * 3) ** 2
    const overSwing = Math.max(0, Math.abs(swing) - WIDEST_SWING) * 20
    const overReach = Math.max(0, reach - FULL_REACH) * 40
    sum += target.weight * (effort + (drift * DRIFT_COST) ** 2 + overSwing ** 2 + overReach ** 2)
  }
  return sum
}

function place(targets: Target[]) {
  const mean = (of: (t: Target) => number) => targets.reduce((sum, t) => sum + of(t), 0) / targets.length
  let best = {
    x: mean((t) => t.x - digits[t.finger].joints[3].x),
    z: mean((t) => t.ideal - digits[t.finger].joints[3].z * NATURAL_REACH),
    turn: 0,
  }
  let least = strain(targets, best)
  for (let step = 24; step > 0.3;) {
    const from = best
    for (const dx of [-step, 0, step])
      for (const dz of [-step, 0, step])
        for (const dt of [-step / 120, 0, step / 120]) {
          const next = { x: from.x + dx, z: from.z + dz, turn: from.turn + dt }
          const cost = strain(targets, next)
          if (cost < least) [best, least] = [next, cost]
        }
    if (best === from) step /= 2
  }
  return best
}

function fits(a: FingeredKey, b: FingeredKey, side: number) {
  const fingers = b.finger - a.finger
  const keys = (keyCentre(b.midi) - keyCentre(a.midi)) * side * Math.sign(fingers)
  const apart = Math.abs(fingers)
  return apart > 0 && keys >= apart * 0.45 && keys <= apart * 1.25 + 0.5
}

export function shapeHand(
  playing: FingeredKey[],
  nearby: FingeredKey[],
  side: number,
  lit: boolean,
  keyLength: number,
): HandShape {
  const waiting: FingeredKey[] = []
  for (const key of nearby) if ([...playing, ...waiting].every((other) => fits(other, key, side))) waiting.push(key)
  const targets = [
    ...playing.map((key) => tipTarget(key, side, keyLength, 1)),
    ...waiting.map((key) => tipTarget(key, side, keyLength, WAITING_WEIGHT)),
  ].sort((a, b) => a.finger - b.finger)
  const hand = place(targets)
  const aims = new Map(targets.map((t) => [t.finger, aim(t, hand)]))
  const follow = (finger: number, of: "swing" | "reach", natural: number) => {
    const below = targets.filter((t) => t.finger < finger).at(-1)?.finger
    const above = targets.find((t) => t.finger > finger)?.finger
    const value = (f: number) => aims.get(f)![of]
    if (below !== undefined && above !== undefined)
      return value(below) + ((value(above) - value(below)) * (finger - below)) / (above - below)
    const near = (below ?? above)!
    return natural + (value(near) - natural) * KNUCKLE_SHARE ** (Math.abs(near - finger) - 0.5)
  }
  const swing: number[] = []
  const curl: number[] = []
  for (let finger = 0; finger < 5; finger++) {
    const own = aims.get(finger)
    swing.push(own ? own.swing : follow(finger, "swing", 0))
    curl.push(curlFor(finger, (own ? own.reach : follow(finger, "reach", NATURAL_REACH)) * digits[finger].reach))
  }
  const glow = swing.map((_, finger) => (lit && playing.some((key) => key.finger === finger + 1) ? 1 : 0))
  return { ...hand, swing, curl, glow }
}

const mixAll = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)

export function blendShapes(from: HandShape, to: HandShape, t: number): HandShape {
  const [x, z, turn] = mixAll([from.x, from.z, from.turn], [to.x, to.z, to.turn], t)
  return {
    x,
    z,
    turn,
    swing: mixAll(from.swing, to.swing, t),
    curl: mixAll(from.curl, to.curl, t),
    glow: mixAll(from.glow, to.glow, t),
  }
}

export function skeletonOf(shape: HandShape) {
  const palm = new Quaternion().setFromAxisAngle(up, -shape.turn)
  const origin = new Vector3(shape.x, 0, shape.z)
  const boneAt = (joint: Vector3, at: Vector3, turn: Quaternion) => {
    const offset = joint.clone().applyQuaternion(turn)
    return new Matrix4().makeRotationFromQuaternion(turn).setPosition(at.clone().sub(offset))
  }
  const root = boneAt(new Vector3(), origin, palm)
  const tips: Vector3[] = []
  const fingers = digits.flatMap(({ joints }, finger) => {
    const swing = new Quaternion().setFromAxisAngle(up, -shape.swing[finger]).premultiply(palm)
    const at = joints[0].clone().applyQuaternion(palm).add(origin)
    const bones = bend(finger, shape.curl[finger]).map(({ turn, bone }, i) => {
      const matrix = boneAt(joints[i], at, swing.clone().multiply(turn))
      at.add(bone.applyQuaternion(swing))
      return matrix
    })
    tips.push(at)
    return bones
  })
  const arm = new Quaternion().setFromAxisAngle(up, -shape.turn * 0.4)
  return { bones: [root, ...fingers, boneAt(new Vector3(), origin, arm)], tips }
}
