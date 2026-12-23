import { test } from "vitest"
import { nodeRunner } from "./model-node"
import { emptyTally, haveVoices, runScene, SONGS, type Scene, type Tally } from "./noise-scenes"

const TUNED_ON = ["talk-a", "sing-a", "tv-a", "song-a"]
const HELD_OUT = ["talk-b", "talk-c", "sing-b", "crowd-a"]

const [part, parts] = (process.env.PART ?? "0/1").split("/").map(Number)

type Row = { name: string; voices: string[]; levels: number[]; plays: boolean; shift?: number; dynamics?: number }

const ROWS: Row[] = [
  { name: "piano alone", voices: ["none"], levels: [0], plays: true },
  { name: "soft piano alone", voices: ["none"], levels: [0], plays: true, dynamics: 0.08 },
  { name: "wrong keys", voices: ["none"], levels: [0], plays: true, shift: 1 },
  ...(["tuned", "held out"] as const).flatMap((set) => {
    const voices = set === "tuned" ? TUNED_ON : HELD_OUT
    return [
      { name: `voices only, across the room (${set})`, voices, levels: [-20], plays: false },
      { name: `voices only, close by (${set})`, voices, levels: [-10], plays: false },
      { name: `voices only, at the piano (${set})`, voices, levels: [-3], plays: false },
      { name: `piano + voices across the room (${set})`, voices, levels: [-20], plays: true },
      { name: `piano + voices close by (${set})`, voices, levels: [-10], plays: true },
      { name: `piano + voices at the piano (${set})`, voices, levels: [-3], plays: true },
      { name: `wrong keys + voices (${set})`, voices, levels: [-10], plays: true, shift: 1 },
    ]
  }),
  { name: "humming the right notes, no piano", voices: ["hum"], levels: [-20, -10, -3], plays: false },
  { name: "piano + humming along", voices: ["hum"], levels: [-10, -3], plays: true },
]

const line = (t: Tally) => {
  const min = t.seconds / 60
  return [
    t.notes ? `heard ${((100 * t.onTime) / t.notes).toFixed(1)}%` : "",
    `false moves ${t.early} (${(t.early / min).toFixed(1)}/min)`,
    `"wrong" ${(t.wrong / min).toFixed(1)}/min`,
    `stray keys ${(t.strayKeys / min).toFixed(1)}/min`,
    `model ${(t.asked / min).toFixed(0)}/min`,
  ]
    .filter(Boolean)
    .join(", ")
}

test.runIf(!!process.env.NOISE && haveVoices)(
  "background noise report",
  async () => {
    const runner = await nodeRunner()
    const only = process.env.ROWS ? new RegExp(process.env.ROWS) : null
    for (const [r, row] of ROWS.entries()) {
      if (r % parts !== part || (only && !only.test(row.name))) continue
      const tally = emptyTally()
      const log: string[] = []
      const scenes: Scene[] = row.voices.flatMap((voice, v) =>
        row.levels.flatMap((level) =>
          SONGS.filter((_, i) => row.voices.length === 1 || i % row.voices.length === v).map((song, i) => ({
            song,
            voice,
            level,
            plays: row.plays,
            shift: row.shift,
            dynamics: row.dynamics,
            room: 1 + ((i + v) % 4),
            seed: 1 + i * 3 + v,
          })),
        ),
      )
      for (const scene of scenes) await runScene(scene, runner, tally, log)
      console.log(`${row.name}: ${line(tally)}` + (process.env.LOG ? `\n${log.join("\n")}` : ""))
    }
  },
  900000,
)
