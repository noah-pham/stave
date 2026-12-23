import { test } from "vitest"
import { Detector } from "../detector"
import { Judge } from "../judge"
import { Follower } from "../follower"
import { expectedFor, listenRange } from "../expected"
import { succession } from "@/lessons/succession"
import { toMidi } from "@/music/notes"
import { chunks, SR } from "./fixtures"
import { CLEAN, LIVING_ROOM, renderRoom, reseed, type Room, type RoomEvent } from "./room"
import { NoiseMeter } from "../profile"

const steps = succession.chapters.flatMap((c) => c.steps).filter((s) => s.sequence?.length)

const wrongLog: string[] = []
function session(room: Room, gap = 0.9, shift = 0) {
  let moments = 0,
    advanced = 0,
    wrongs = 0,
    missing = 0,
    falseAdvance = 0
  for (const step of steps) {
    reseed(steps.indexOf(step) + 1)
    const seq = step.sequence!
    const events: RoomEvent[] = seq.map((mo, i) => ({
      notes: [...(mo.lh ?? []), ...(mo.rh ?? [])].map(toMidi),
      at: 1.0 + i * gap,
      hold: gap * 0.8,
    }))
    const total = 1.0 + seq.length * gap + 1
    const sig = renderRoom(events, total, room)
    const nm = new NoiseMeter(SR)
    for (const c of chunks(sig.subarray(0, Math.floor(0.8 * SR)))) nm.push(c)
    const det = new Detector({ sampleRate: SR, noiseRms: nm.result(), cents: room.cents })
    const judge = new Judge({ octaveTolerant: true })
    let moment = 0
    const set = () => {
      const e0 = expectedFor(step, moment)!
      const e = { notes: e0.notes.map((m) => m + shift), allowed: e0.allowed }
      judge.expect(e)
      det.expected = e.notes
      det.range = listenRange(e)
    }
    set()
    for (const c of chunks(sig)) {
      for (const r of det.push(c)) {
        const v = judge.add(r.notes, r.time, r.stage === "sustain")
        if (!v) continue
        const playing = Math.floor((r.time - 1.0 + 0.05) / gap)
        if (v.kind === "match") {
          if (playing < moment) falseAdvance++
          if (moment < seq.length - 1) {
            moment++
            set()
          } else moment = seq.length
        } else if (v.kind === "wrong") {
          wrongs++
          if (wrongLog.length < 25)
            wrongLog.push(
              `${step.id}#${moment} heard ${v.heard} want ${v.expected} dt=${(r.time - 1 - playing * gap).toFixed(2)} ${r.stage} [${r.notes.map((n) => n.midi + "/" + n.strength.toFixed(3)).join(",")}]`,
            )
        } else missing++
      }
      const s = judge.settle(det.time)
      if (s?.kind === "missing") missing++
    }
    moments += seq.length
    advanced += Math.min(moment, seq.length)
  }
  return { moments, advanced, pct: Math.round((100 * advanced) / moments), wrongs, missing, falseAdvance }
}

function followSession(room: Room, gap = 0.9, shift = 0) {
  let moments = 0,
    advanced = 0,
    wrongs = 0,
    missing = 0,
    skips = 0
  for (const step of steps) {
    reseed(steps.indexOf(step) + 1)
    const seq = step.sequence!
    const events: RoomEvent[] = seq.map((mo, i) => ({
      notes: [...(mo.lh ?? []), ...(mo.rh ?? [])].map(toMidi),
      at: 1.0 + i * gap,
      hold: gap * 0.8,
    }))
    const sig = renderRoom(events, 1.0 + seq.length * gap + 1, room)
    const nm = new NoiseMeter(SR)
    for (const c of chunks(sig.subarray(0, Math.floor(0.8 * SR)))) nm.push(c)
    const det = new Detector({ sampleRate: SR, noiseRms: nm.result(), cents: room.cents })
    const exps = seq.map((_, i) => {
      const e = expectedFor(step, i)!
      return { notes: e.notes.map((m) => m + shift), allowed: e.allowed }
    })
    const f = new Follower({ octaveTolerant: true })
    let moment = 0
    const set = () => {
      f.follow(exps, moment)
      det.expected = f.favoured
      det.range = listenRange(exps[moment])
    }
    set()
    for (const c of chunks(sig)) {
      for (const r of det.push(c)) {
        if (moment >= seq.length) break
        const v = f.add(r.notes, r.time, r.stage === "sustain")
        if (v?.kind === "advance") {
          skips += v.skipped
          moment = v.to
          if (moment < seq.length) set()
        } else if (v?.heard.kind === "wrong") wrongs++
        else if (v) missing++
      }
      const s = moment < seq.length ? f.settle(det.time) : null
      if (s) missing++
    }
    moments += seq.length
    advanced += Math.min(moment, seq.length)
  }
  return { moments, advanced, pct: Math.round((100 * advanced) / moments), wrongs, missing, skips }
}

test.runIf(!!process.env.WILD)(
  "living-room report",
  () => {
    console.log("clean      ", JSON.stringify(session(CLEAN)))
    console.log("living room", JSON.stringify(session(LIVING_ROOM)))
    console.log("WRONGS\n" + wrongLog.join("\n"))
    console.log("room, false accept (semitone off)", JSON.stringify(session(LIVING_ROOM, 0.9, 1)))
    console.log("FOLLOW living room", JSON.stringify(followSession(LIVING_ROOM)))
    console.log("FOLLOW room false accept", JSON.stringify(followSession(LIVING_ROOM, 0.9, 1)))
    console.log("FOLLOW room full bass", JSON.stringify(followSession({ ...LIVING_ROOM, micLow: 20 })))
    console.log("FOLLOW clean", JSON.stringify(followSession(CLEAN)))
    console.log("room, no thud", JSON.stringify(session({ ...LIVING_ROOM, thud: 0 })))
    console.log("room, dry", JSON.stringify(session({ ...LIVING_ROOM, wet: 0, rt60: 0 })))
    console.log("room, full bass mic", JSON.stringify(session({ ...LIVING_ROOM, micLow: 20 })))
  },
  120000,
)
