import * as z from "zod"

const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens")
  .max(40)

const line = z.string().min(1).max(4000)
const keys = z.array(z.string().max(4)).max(12)

export const LEVELS = ["beginner", "early", "intermediate", "advanced"] as const
export type Level = (typeof LEVELS)[number]

const SCENES = [
  "summer",
  "dunes",
  "sea",
  "dusk",
  "night",
  "winter",
  "bells",
  "village",
  "candle",
  "palms",
  "road",
  "feather",
  "toys",
] as const

const phrase = z.strictObject({
  rh: line.optional().describe('Right hand, e.g. "C5:1.25 B4:0.125 C5:0.125 D5:0.5 | G4:2"'),
  lh: line.optional().describe('Left hand, e.g. "Cm=C3+Eb3+G3:2 Ab=Ab2+C3+Eb3:2"'),
})

const tip = z.strictObject({
  about: z.enum(["hands", "move", "rhythm", "listen", "practice"]),
  text: z.string().min(1).max(200).describe("One or two short sentences, about 55 characters"),
})

const base = {
  id: slug,
  title: z.string().min(1).max(80).describe("Two to four plain words, no note names"),
  text: z.string().min(1).max(400).describe("One plain sentence saying what to do"),
  tips: z.array(tip).max(3).optional().describe("One or two teacher's tips"),
}

const show = z.strictObject({
  ...base,
  type: z.literal("show").describe("A still picture: point at keys, or teach one chord"),
  rh: keys.optional().describe('Keys lit for the right hand, e.g. ["C5"]'),
  lh: keys.optional().describe('Keys lit for the left hand, e.g. ["C3","Eb3","G3"]'),
  labels: z
    .record(z.string(), z.string().max(12))
    .optional()
    .describe('Words shown on keys instead of the note name, e.g. {"C5":"start"}'),
})

const play = z.strictObject({
  ...base,
  type: z.literal("play").describe("Step through notes one at a time with Next"),
  phrases: z.array(z.string()).min(1).max(40).optional().describe("Phrase ids, played one after another"),
  notes: phrase.optional().describe("Instead of phrases: a small drill used only here, like switching two chords"),
  hands: z.enum(["right", "left", "both"]).describe("Which hands play"),
  octaves: z
    .strictObject({ rh: z.number().int().min(-3).max(3).optional(), lh: z.number().int().min(-3).max(3).optional() })
    .optional()
    .describe('Move a hand by whole octaves for this step, e.g. {"rh":1}'),
  tempo: z.number().min(20).max(240).optional(),
})

const choose = z.strictObject({
  ...base,
  type: z.literal("choose").describe("A check-in: practise a weak part again, or move on"),
  choices: z
    .array(
      z.strictObject({
        label: z.string().min(1).max(60),
        detail: z.string().max(60).optional(),
        goTo: z.string().describe("Step id"),
        again: z.boolean().optional().describe("true when this goes back to practise something"),
      }),
    )
    .min(2)
    .max(5),
})

export const chapterSchema = z.strictObject({
  id: slug,
  title: z.string().min(1).max(60),
  steps: z
    .array(z.discriminatedUnion("type", [show, play, choose]))
    .min(1)
    .max(30),
})

export const phrasesSchema = z.record(slug, phrase)

export const infoSchema = z.strictObject({
  title: z.string().min(1).max(80),
  subtitle: z.string().max(80).optional(),
  composer: z.string().min(1).max(80),
  key: z.string().max(30).describe('e.g. "C minor"'),
  time: z
    .string()
    .regex(/^([1-9]|1[0-6])\/(2|4|8|16)$/)
    .describe('Time signature, e.g. "4/4". One beat is always a quarter note.'),
  tempo: z.number().min(20).max(240).describe("Quarter notes per minute"),
  level: z.enum(LEVELS),
  story: z.string().min(1).max(300).describe("One or two sentences: the story this lesson tells. Shown on its card."),
  scene: z
    .enum(SCENES)
    .optional()
    .describe(
      "The painting on the lesson's card: pick the one that fits the mood of the music. bells, village and candle are for Christmas songs. palms is snow on a warm shore, road a summer walk, feather a feather in the wind, toys old friends on a shelf",
    ),
  source: z.string().max(300).optional().describe("Where the notes came from, and anything you were unsure of"),
})

export const draftSchema = infoSchema.extend({
  phrases: phrasesSchema.describe("Every small part of the music, written once, by id"),
  chapters: z.array(chapterSchema).min(1).max(30),
})

export type Draft = z.infer<typeof draftSchema>
export type DraftStep = Draft["chapters"][number]["steps"][number]
export type PlayStep = Extract<DraftStep, { type: "play" }>
