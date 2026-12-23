import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, Lesson } from "./types"

const LEFT = {
  turn: "Gb2+Db3:4 | Ab2+Eb3:4",
  sink: "Bb2+F3:4 | Bb2+F3:2 Ab2+Eb3:2",
  rest: "Bb2+F3:4 | ~:2 Ab2+Eb3:2",
  roll: "Gb2:1 Db3:1 Gb3:2 | Ab2:1 Eb3:1 Ab3:2",
}

const wholeTune = ["turn", "sink", "turn", "rest"]

export const merryChristmasMrLawrenceDraft: Draft = {
  title: "Merry Christmas Mr. Lawrence",
  subtitle: "The main theme",
  composer: "Ryuichi Sakamoto",
  key: "B♭ minor",
  time: "4/4",
  tempo: 100,
  level: "early",
  story: "A few quiet notes turn around in the cold air, hang there, and turn again.",
  scene: "winter",
  source:
    "The first eight bars of the main theme, checked against two independent transcriptions. The left hand keeps the lowest note of each chord and the fifth above it. The bell-like introduction and the octave doublings are left out.",
  phrases: {
    turn: {
      rh: "Eb5:0.5 F5:0.5 Eb5:0.5 Bb4:0.5 Eb5:2 | ~:1 Eb5:0.5 F5:0.5 Eb5:0.5 F5:0.5 Ab5:0.5 F5:0.5",
      lh: LEFT.turn,
    },
    sink: { rh: "Eb5:0.5 F5:0.5 Eb5:0.5 Bb4:0.5 Db5:2 | ~:1 Db5:1 C5:0.5 Ab4:0.5 F4:1", lh: LEFT.sink },
    rest: { rh: "Eb5:0.5 F5:0.5 Eb5:0.5 Db5:0.5 Bb4:2 | ~:2 Ab4+C5+Eb5+F5:2", lh: LEFT.rest },
    roll: {
      rh: "Eb5:0.5 F5:0.5 Eb5:0.5 Bb4:0.5 Eb5:2 | ~:1 Eb5:0.5 F5:0.5 Eb5:0.5 F5:0.5 Ab5:0.5 F5:0.5",
      lh: LEFT.roll,
    },
  },
  chapters: [
    {
      id: "snow",
      title: "First snow",
      steps: [
        {
          id: "place",
          type: "show",
          title: "Five keys to rest on",
          text: "Start on the B♭ just above middle C. Put your right thumb there.",
          tips: [
            { about: "hands", text: "One finger per key: D♭, E♭, F, then A♭." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["Bb4", "Db5", "Eb5", "F5", "Ab5"],
        },
        {
          id: "turn",
          type: "play",
          title: "The turn",
          text: "Turn around one note, let it hang, then turn again and climb.",
          tips: [
            { about: "hands", text: "Start on E♭ with your middle finger." },
            { about: "rhythm", text: "Hold the fifth note for three beats." },
          ],
          phrases: ["turn"],
          hands: "right",
        },
        {
          id: "sink",
          type: "play",
          title: "It sinks",
          text: "The same start, but this time it falls all the way down.",
          tips: [
            { about: "hands", text: "Index holds D♭. Press it again with your ring finger." },
            { about: "move", text: "Fall with ring, middle, index, thumb." },
          ],
          phrases: ["sink"],
          hands: "right",
        },
        {
          id: "first-half",
          type: "play",
          title: "The first half",
          text: "The turn, then the fall.",
          tips: [{ about: "practice", text: "Slow down before you play D♭ again." }],
          phrases: ["turn", "sink"],
          hands: "right",
        },
        {
          id: "first-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise a line again, or move on.",
          choices: [
            { label: "The ending", goTo: "rest" },
            { label: "The turn", goTo: "turn", again: true },
            { label: "It sinks", goTo: "sink", again: true },
          ],
        },
      ],
    },
    {
      id: "still",
      title: "Then stillness",
      steps: [
        {
          id: "rest",
          type: "play",
          title: "One wide chord",
          text: "Five notes, a long wait, then four keys together.",
          tips: [
            { about: "hands", text: "Middle, ring, middle, index, thumb." },
            { about: "move", text: "Chord: thumb A♭, index C, middle E♭, ring F." },
          ],
          phrases: ["rest"],
          hands: "right",
        },
        {
          id: "tune",
          type: "play",
          title: "The whole tune",
          text: "All eight bars, right hand alone.",
          tips: [{ about: "listen", text: "Hold each long note for its full count." }],
          phrases: wholeTune,
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "turn-left" },
            { label: "One wide chord", goTo: "rest", again: true },
            { label: "It sinks", goTo: "sink", again: true },
          ],
        },
      ],
    },
    {
      id: "ground",
      title: "Under the snow",
      steps: [
        {
          id: "turn-left",
          type: "play",
          title: "Two wide pairs",
          text: "Left hand, on the G♭ in the second octave below middle C.",
          tips: [
            { about: "hands", text: "Pinky and thumb for every pair." },
            { about: "move", text: "Slide the same shape up to A♭ and E♭." },
          ],
          notes: { lh: LEFT.turn },
          hands: "left",
        },
        {
          id: "turn-both",
          type: "play",
          title: "The turn, both hands",
          text: "One pair under each bar.",
          tips: [{ about: "rhythm", text: "The left hand only plays on beat one." }],
          phrases: ["turn"],
          hands: "both",
        },
        {
          id: "sink-left",
          type: "play",
          title: "One step higher",
          text: "The same shape on B♭, then back down.",
          tips: [
            { about: "hands", text: "Pinky B♭, thumb F. Then pinky A♭, thumb E♭." },
            { about: "rhythm", text: "Four beats, then two, then two." },
          ],
          notes: { lh: LEFT.sink },
          hands: "left",
        },
        {
          id: "sink-both",
          type: "play",
          title: "The fall, both hands",
          text: "The last pair lands with C in the right hand.",
          tips: [{ about: "practice", text: "Stop there until both hands arrive together." }],
          phrases: ["sink"],
          hands: "both",
        },
        {
          id: "rest-left",
          type: "play",
          title: "A longer wait",
          text: "Hold the first pair for six beats, then step down.",
          tips: [{ about: "rhythm", text: "Count all six before you move." }],
          notes: { lh: LEFT.rest },
          hands: "left",
        },
        {
          id: "rest-both",
          type: "play",
          title: "The chord, both hands",
          text: "Six keys together at the end.",
          tips: [{ about: "listen", text: "Press all six softly, at the same moment." }],
          phrases: ["rest"],
          hands: "both",
        },
        {
          id: "both-check",
          type: "choose",
          title: "Nearly there",
          text: "Practise again, or play it all.",
          choices: [
            { label: "Play it all", goTo: "all" },
            { label: "The fall", detail: "Both hands", goTo: "sink-both", again: true },
            { label: "The chord", detail: "Both hands", goTo: "rest-both", again: true },
          ],
        },
      ],
    },
    {
      id: "drift",
      title: "Let it drift",
      steps: [
        {
          id: "all",
          type: "play",
          title: "The whole theme",
          text: "All eight bars, both hands.",
          tips: [{ about: "listen", text: "Leave space. The quiet is part of the tune." }],
          phrases: wholeTune,
          hands: "both",
        },
        {
          id: "roll-check",
          type: "choose",
          title: "One step further?",
          text: "Play it again, or let the left hand roll.",
          choices: [
            { label: "Roll the left hand", goTo: "roll-left" },
            { label: "The whole theme", detail: "Both hands", goTo: "all", again: true },
          ],
        },
        {
          id: "roll-left",
          type: "play",
          title: "The rolling hand",
          text: "Three keys, one after another, instead of a pair.",
          tips: [
            { about: "hands", text: "Pinky, index, then thumb at the top." },
            { about: "rhythm", text: "One beat, one beat, then hold for two." },
          ],
          notes: { lh: LEFT.roll },
          hands: "left",
        },
        {
          id: "roll-both",
          type: "play",
          title: "The turn, rolling",
          text: "The first two bars with the rolling left hand.",
          tips: [{ about: "practice", text: "Keep the left hand steady. The tune floats on top." }],
          phrases: ["roll"],
          hands: "both",
        },
      ],
    },
  ],
}

const WIDE: Finger[] = [5, 1]

const LEFT_FINGERS = {
  turn: [WIDE, WIDE],
  sink: [WIDE, WIDE, WIDE],
  rest: [WIDE, WIDE],
  roll: [5, 2, 1, 5, 2, 1],
} satisfies Record<string, (Finger | Finger[])[]>

const FINGERS: PhraseFingers = {
  turn: { rh: [3, 4, 3, 1, 3, 3, 4, 3, 4, 5, 4], lh: LEFT_FINGERS.turn },
  sink: { rh: [3, 4, 3, 1, 2, 4, 3, 2, 1], lh: LEFT_FINGERS.sink },
  rest: { rh: [3, 4, 3, 2, 1, [1, 2, 3, 4]], lh: LEFT_FINGERS.rest },
  roll: { rh: [3, 4, 3, 1, 3, 3, 4, 3, 4, 5, 4], lh: LEFT_FINGERS.roll },
  ...Object.fromEntries(Object.entries(LEFT_FINGERS).map(([id, lh]) => [`${id}-left`, { lh }])),
}

export const merryChristmasMrLawrence: Lesson = {
  ...fingeredByPhrase(
    compileLesson("merry-christmas-mr-lawrence", merryChristmasMrLawrenceDraft),
    merryChristmasMrLawrenceDraft,
    FINGERS,
  ),
  handPosition: { rh: { Bb4: 1, Db5: 2, Eb5: 3, F5: 4, Ab5: 5 } },
}
