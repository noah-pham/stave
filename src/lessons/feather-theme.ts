import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, Lesson } from "./types"

const LEFT = {
  float: "G3+D4:4 | ~:4",
  lift: "A3+E4:4 | ~:4",
  gust: "F#3+D4:4 | ~:4",
  hover: "G3+D4:4 | ~:4",
  swirl: "E3+B3:4 | ~:4",
  sink: "C3+G3:4 | ~:4",
  land: "A2+E3:4 | D3+A3:4 | G3+D4:4",
  rock: "G3:0.5 D4:1 D4:1 D4:1 D4:0.5 | G3:0.5 D4:1 D4:1 D4:1 D4:0.5",
}

const wholeTune = ["float", "lift", "gust", "hover", "swirl", "sink", "land"]

export const featherThemeDraft: Draft = {
  title: "Feather Theme",
  subtitle: "From Forrest Gump",
  composer: "Alan Silvestri",
  key: "G major",
  time: "4/4",
  tempo: 84,
  level: "early",
  story: "A feather floats down, catches the wind, and lands softly at your feet.",
  scene: "feather",
  source:
    "The first 15 bars of the piano theme, checked against three transcriptions. Two gave the high notes a little early and one on the beat, and the lesson follows the two. The left hand holds pairs and leaves out the passing low notes.",
  phrases: {
    float: { rh: "B4:0.5 C5:0.5 D5:0.5 D5:1 B4:1 D5:0.5 | ~:0.5 G5:1 D5:1 B4:1.5", lh: LEFT.float },
    lift: { rh: "C5:0.5 D5:0.5 E5:0.5 E5:1 C5:1 E5:0.5 | ~:4", lh: LEFT.lift },
    gust: { rh: "C5:0.5 D5:0.5 E5:0.5 E5:1 C5:1 E5:0.5 | ~:0.5 A5:1 F#5:1 D5:1.5", lh: LEFT.gust },
    hover: { rh: "B4:0.5 C5:0.5 D5:0.5 D5:1 G5:1 D5:0.5 | ~:4", lh: LEFT.hover },
    swirl: { rh: "E5:0.5 F#5:0.5 G5:0.5 G5:1 E5:1 G5:0.5 | ~:1 E5:0.5 G5:1 E5:1.5", lh: LEFT.swirl },
    sink: { rh: "C5:0.5 D5:0.5 E5:0.5 E5:1 C5:1 E5:0.5 | ~:4", lh: LEFT.sink },
    land: { rh: "C5:0.5 D5:0.5 E5:0.5 E5:1 C5:1 A4:0.5 | ~:1 B4:0.5 C5:1 A4:1.5 | G4:4", lh: LEFT.land },
    rock: { rh: "B4:0.5 C5:0.5 D5:0.5 D5:1 B4:1 D5:0.5 | ~:0.5 G5:1 D5:1 B4:1.5", lh: LEFT.rock },
  },
  chapters: [
    {
      id: "air",
      title: "In the air",
      steps: [
        {
          id: "place",
          type: "show",
          title: "Your starting keys",
          text: "Find the B almost an octave above middle C. Put your right thumb there.",
          tips: [
            { about: "hands", text: "Index on C, middle on D. Pinky waits on G." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["B4", "C5", "D5", "G5"],
        },
        {
          id: "float",
          type: "play",
          title: "It floats",
          text: "Three notes up, a small sway, then a high note and back down.",
          tips: [
            { about: "hands", text: "Thumb, index, middle. Pinky for the high G." },
            { about: "rhythm", text: "Most notes come between the beats." },
          ],
          phrases: ["float"],
          hands: "right",
        },
        {
          id: "lift",
          type: "play",
          title: "A little lift",
          text: "The same shape, one key higher, then a long wait.",
          tips: [
            { about: "move", text: "Slide your thumb up to C." },
            { about: "rhythm", text: "Hold the last note for four and a half beats." },
          ],
          phrases: ["lift"],
          hands: "right",
        },
        {
          id: "gust",
          type: "play",
          title: "A gust of wind",
          text: "The same start, then up to the highest note and down.",
          tips: [{ about: "hands", text: "Pinky on A, ring on F♯, index on D." }],
          phrases: ["gust"],
          hands: "right",
        },
        {
          id: "hover",
          type: "play",
          title: "It hovers",
          text: "Like the first line, but jump up to G instead of down to B.",
          tips: [
            { about: "move", text: "Slide your thumb back to B." },
            { about: "hands", text: "Pinky on G, then middle on D." },
          ],
          phrases: ["hover"],
          hands: "right",
        },
        {
          id: "first-half",
          type: "play",
          title: "The first half",
          text: "All four lines without stopping.",
          tips: [{ about: "listen", text: "Let each long note hang in the air." }],
          phrases: ["float", "lift", "gust", "hover"],
          hands: "right",
        },
        {
          id: "first-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise a line again, or move on.",
          choices: [
            { label: "The way down", goTo: "swirl" },
            { label: "It floats", goTo: "float", again: true },
            { label: "A gust of wind", goTo: "gust", again: true },
          ],
        },
      ],
    },
    {
      id: "down",
      title: "The way down",
      steps: [
        {
          id: "swirl",
          type: "play",
          title: "It swirls",
          text: "A higher start, then the same two keys back and forth.",
          tips: [{ about: "move", text: "Thumb on E, index on F♯, middle on G." }],
          phrases: ["swirl"],
          hands: "right",
        },
        {
          id: "sink",
          type: "play",
          title: "It sinks",
          text: "You know this one. It is the little lift again.",
          tips: [{ about: "move", text: "Slide your thumb down to C." }],
          phrases: ["sink"],
          hands: "right",
        },
        {
          id: "land",
          type: "play",
          title: "It lands",
          text: "Up once more, then settle down to G.",
          tips: [
            { about: "hands", text: "Start with your middle finger. Thumb on A." },
            { about: "move", text: "Then middle on B, ring C, index A, thumb G." },
          ],
          phrases: ["land"],
          hands: "right",
        },
        {
          id: "tune",
          type: "play",
          title: "The whole tune",
          text: "All of it, right hand alone.",
          tips: [{ about: "practice", text: "Tap the beat with your foot. The tune floats off it." }],
          phrases: wholeTune,
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "float-left" },
            { label: "It lands", goTo: "land", again: true },
            { label: "It swirls", goTo: "swirl", again: true },
          ],
        },
      ],
    },
    {
      id: "ground",
      title: "The ground below",
      steps: [
        {
          id: "float-left",
          type: "play",
          title: "One wide pair",
          text: "Left hand on the G just below middle C, and the D above it.",
          tips: [
            { about: "hands", text: "Pinky on G, thumb on D." },
            { about: "rhythm", text: "Hold for eight slow beats." },
          ],
          notes: { lh: LEFT.float },
          hands: "left",
        },
        {
          id: "float-both",
          type: "play",
          title: "It floats, both hands",
          text: "Press both hands together once, then the tune goes on.",
          tips: [{ about: "listen", text: "Keep the left hand softer than the tune." }],
          phrases: ["float"],
          hands: "both",
        },
        {
          id: "up-left",
          type: "play",
          title: "Up one, down two",
          text: "The next two pairs, eight beats each.",
          tips: [{ about: "hands", text: "Pinky A and thumb E. Then pinky F♯ and thumb D." }],
          notes: { lh: `${LEFT.lift} | ${LEFT.gust}` },
          hands: "left",
        },
        {
          id: "half-both",
          type: "play",
          title: "The first half, both hands",
          text: "Change the pair at the start of every line.",
          tips: [{ about: "practice", text: "Move your left hand early, while the tune waits." }],
          phrases: ["float", "lift", "gust", "hover"],
          hands: "both",
        },
        {
          id: "low-left",
          type: "play",
          title: "The low pairs",
          text: "Two pairs stepping down, eight beats each.",
          tips: [{ about: "hands", text: "Pinky E and thumb B. Then pinky C and thumb G." }],
          notes: { lh: `${LEFT.swirl} | ${LEFT.sink}` },
          hands: "left",
        },
        {
          id: "down-both",
          type: "play",
          title: "The way down, both hands",
          text: "The swirl, then the sinking line.",
          tips: [{ about: "listen", text: "Let it get a little quieter." }],
          phrases: ["swirl", "sink"],
          hands: "both",
        },
        {
          id: "land-left",
          type: "play",
          title: "The last three pairs",
          text: "One pair in every bar now.",
          tips: [{ about: "hands", text: "Pinky and thumb on A and E, D and A, G and D." }],
          notes: { lh: LEFT.land },
          hands: "left",
        },
        {
          id: "land-both",
          type: "play",
          title: "The landing, both hands",
          text: "Three pairs under the last line.",
          tips: [{ about: "rhythm", text: "Slow down a little before the last note." }],
          phrases: ["land"],
          hands: "both",
        },
        {
          id: "both-check",
          type: "choose",
          title: "Nearly there",
          text: "Practise again, or play it all.",
          choices: [
            { label: "Play it all", goTo: "all" },
            { label: "The first half", detail: "Both hands", goTo: "half-both", again: true },
            { label: "The landing", detail: "Both hands", goTo: "land-both", again: true },
          ],
        },
      ],
    },
    {
      id: "wind",
      title: "On the wind",
      steps: [
        {
          id: "all",
          type: "play",
          title: "The whole theme",
          text: "Both hands, from the first breeze to the ground.",
          tips: [{ about: "listen", text: "Gentle and unhurried. Nothing pushes a feather." }],
          phrases: wholeTune,
          hands: "both",
        },
        {
          id: "rock-check",
          type: "choose",
          title: "One step further?",
          text: "Play it again, or let the left hand sway.",
          choices: [
            { label: "Sway the left hand", goTo: "rock-left" },
            { label: "The whole theme", detail: "Both hands", goTo: "all", again: true },
          ],
        },
        {
          id: "rock-left",
          type: "play",
          title: "The swaying hand",
          text: "One low note, then the upper key again and again.",
          tips: [
            { about: "hands", text: "Pinky on G, thumb on D." },
            { about: "rhythm", text: "The thumb plays between the beats." },
          ],
          notes: { lh: LEFT.rock },
          hands: "left",
        },
        {
          id: "rock-both",
          type: "play",
          title: "It floats, swaying",
          text: "The first line over the swaying left hand.",
          tips: [{ about: "practice", text: "Learn it one beat at a time. It is a real knot." }],
          phrases: ["rock"],
          hands: "both",
        },
      ],
    },
  ],
}

const WIDE: Finger[] = [5, 1]

const LEFT_FINGERS = {
  float: [WIDE],
  lift: [WIDE],
  gust: [WIDE],
  hover: [WIDE],
  swirl: [WIDE],
  sink: [WIDE],
  land: [WIDE, WIDE, WIDE],
  rock: [5, 1, 1, 1, 1, 5, 1, 1, 1, 1],
  up: [WIDE, WIDE],
  low: [WIDE, WIDE],
} satisfies Record<string, (Finger | Finger[])[]>

const FINGERS: PhraseFingers = {
  float: { rh: [1, 2, 3, 3, 1, 3, 5, 3, 1], lh: LEFT_FINGERS.float },
  lift: { rh: [1, 2, 3, 3, 1, 3], lh: LEFT_FINGERS.lift },
  gust: { rh: [1, 2, 3, 3, 1, 3, 5, 4, 2], lh: LEFT_FINGERS.gust },
  hover: { rh: [1, 2, 3, 3, 5, 3], lh: LEFT_FINGERS.hover },
  swirl: { rh: [1, 2, 3, 3, 1, 3, 1, 3, 1], lh: LEFT_FINGERS.swirl },
  sink: { rh: [1, 2, 3, 3, 1, 3], lh: LEFT_FINGERS.sink },
  land: { rh: [3, 4, 5, 5, 3, 1, 3, 4, 2, 1], lh: LEFT_FINGERS.land },
  rock: { rh: [1, 2, 3, 3, 1, 3, 5, 3, 1], lh: LEFT_FINGERS.rock },
  ...Object.fromEntries(Object.entries(LEFT_FINGERS).map(([id, lh]) => [`${id}-left`, { lh }])),
}

export const featherTheme: Lesson = {
  ...fingeredByPhrase(compileLesson("feather-theme", featherThemeDraft), featherThemeDraft, FINGERS),
  handPosition: { rh: { B4: 1, C5: 2, D5: 3, G5: 5 } },
}
