import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, Lesson } from "./types"

const LEFT = {
  step: "R:1 | B2+F#3:2 G2+D3:1",
  skip: "R:1 | A2+E3:2 D3+A3:1",
  look: "R:1 | A2+E3:2 D3+A3:1",
  sky: "R:1 | A2+E3:2 G2+D3:2",
  far: "F#2+C#3:2 B2+F#3:2",
  high: "E2+B2:2 G2+D3:2",
  home: "A2+E3:3",
}

const wholeTune = ["step", "skip", "step", "look", "sky", "far", "high", "home", "step", "skip"]

export const summerKikujiroDraft: Draft = {
  title: "Summer",
  subtitle: "From Kikujiro",
  composer: "Joe Hisaishi",
  key: "D major",
  time: "4/4",
  tempo: 76,
  level: "intermediate",
  story: "Two friends walk down a hot, bright road. Short skipping notes, then a long look at the sky.",
  scene: "summer",
  source:
    "The theme and its middle part, checked against three transcriptions. The left hand holds two notes of each chord instead of the plucked pattern. One quick ornament in the middle part and the inner chord notes are left out.",
  phrases: {
    step: { rh: "A4:0.25 D5:0.25 E5:0.25 F#5:0.25 | E5:0.5 D5:0.25 D5:2.25", lh: LEFT.step },
    skip: { rh: "A4:0.25 D5:0.25 E5:0.25 F#5:0.25 | E5:0.5 D5:0.25 E5:0.5 F#5:0.5 F#5:1.25", lh: LEFT.skip },
    look: { rh: "A4:0.25 D5:0.25 E5:0.25 F#5:0.25 | E5:0.5 D5:0.25 E5:0.5 A5:0.5 F#5:1.25", lh: LEFT.look },
    sky: {
      rh: "F#5:0.5 G5:0.5 | A5:0.5 A5:0.25 A5:0.75 A5:0.5 A5:0.5 F#5:0.25 D5:0.75 F#5:0.25 G5:0.25",
      lh: LEFT.sky,
    },
    far: { rh: "A5:0.5 A5:0.25 A5:0.75 A5:0.5 A5:0.5 F#5:0.25 D5:0.75 D5:0.25 E5:0.25", lh: LEFT.far },
    high: { rh: "F#5:0.5 F#5:0.25 F#5:0.75 F#5:0.5 F#5:0.5 B5:0.5 E5:0.5 D5:0.5", lh: LEFT.high },
    home: { rh: "E5:1 E5:0.5 E5:0.25 E5:0.25 E5:0.5 C#5:0.5", lh: LEFT.home },
  },
  chapters: [
    {
      id: "road",
      title: "Down the road",
      steps: [
        {
          id: "place",
          type: "show",
          title: "Four keys to start",
          text: "Put your right thumb on the A above middle C.",
          tips: [
            { about: "hands", text: "Then index D, middle E, ring F♯." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["A4", "D5", "E5", "F#5"],
        },
        {
          id: "step",
          type: "play",
          title: "The first steps",
          text: "Four quick notes up, then two back and a long one.",
          tips: [
            { about: "hands", text: "Thumb, index, middle, ring. Then middle, index, index." },
            { about: "rhythm", text: "The quick four lead into beat one." },
          ],
          phrases: ["step"],
          hands: "right",
        },
        {
          id: "skip",
          type: "play",
          title: "A little skip",
          text: "The same four notes, then a new ending with two F♯s.",
          tips: [
            { about: "rhythm", text: "Both F♯ come just before you expect them." },
            { about: "hands", text: "Ring finger on F♯ both times." },
          ],
          phrases: ["skip"],
          hands: "right",
        },
        {
          id: "look",
          type: "play",
          title: "Looking up",
          text: "Same again, but reach for the high A.",
          tips: [{ about: "hands", text: "Pinky on A, then ring finger on F♯." }],
          phrases: ["look"],
          hands: "right",
        },
        {
          id: "road-tune",
          type: "play",
          title: "The walking tune",
          text: "First steps, skip, first steps, look up.",
          tips: [{ about: "listen", text: "Keep it light, like bare feet on a warm road." }],
          phrases: ["step", "skip", "step", "look"],
          hands: "right",
        },
        {
          id: "road-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise a line again, or move on.",
          choices: [
            { label: "The middle part", goTo: "sky" },
            { label: "A little skip", goTo: "skip", again: true },
            { label: "Looking up", goTo: "look", again: true },
          ],
        },
      ],
    },
    {
      id: "sky",
      title: "The open sky",
      steps: [
        {
          id: "sky",
          type: "play",
          title: "Wide open",
          text: "Two notes lead up to A. Press it five times, then drop.",
          tips: [
            { about: "move", text: "Shift up: thumb on D, middle on F♯, pinky on A." },
            { about: "rhythm", text: "Long, short, long, then steady." },
          ],
          phrases: ["sky"],
          hands: "right",
        },
        {
          id: "far",
          type: "play",
          title: "Further away",
          text: "The same rhythm, but it ends lower.",
          tips: [{ about: "hands", text: "Pinky on A, middle on F♯, thumb on D twice." }],
          phrases: ["far"],
          hands: "right",
        },
        {
          id: "high",
          type: "play",
          title: "The highest note",
          text: "Five times on F♯, then a jump up to B.",
          tips: [{ about: "hands", text: "Middle on F♯, pinky on B, then index and thumb." }],
          phrases: ["high"],
          hands: "right",
        },
        {
          id: "home",
          type: "play",
          title: "The way back",
          text: "Five times on E, then down to C♯.",
          tips: [
            { about: "hands", text: "Middle on E, index on C♯." },
            { about: "rhythm", text: "One long, then four quicker ones." },
          ],
          phrases: ["home"],
          hands: "right",
        },
        {
          id: "sky-tune",
          type: "play",
          title: "The middle part",
          text: "All four lines without stopping.",
          tips: [{ about: "practice", text: "Say the rhythm out loud before you play it." }],
          phrases: ["sky", "far", "high", "home"],
          hands: "right",
        },
        {
          id: "tune",
          type: "play",
          title: "The whole tune",
          text: "Walk, look at the sky, and walk home.",
          tips: [{ about: "listen", text: "The middle part sings. The walk stays light." }],
          phrases: wholeTune,
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "step-left" },
            { label: "The highest note", goTo: "high", again: true },
            { label: "Wide open", goTo: "sky", again: true },
          ],
        },
      ],
    },
    {
      id: "steps",
      title: "The second walker",
      steps: [
        {
          id: "step-left",
          type: "play",
          title: "Two calm pairs",
          text: "Left hand, starting on the B just over an octave below middle C.",
          tips: [
            { about: "hands", text: "Pinky and thumb for every pair." },
            { about: "rhythm", text: "Wait one beat, then change every two beats." },
          ],
          notes: { lh: LEFT.step },
          hands: "left",
        },
        {
          id: "skip-left",
          type: "play",
          title: "The other two pairs",
          text: "The same shape on A, then a jump up to D.",
          tips: [{ about: "move", text: "Keep the shape of your hand and just travel." }],
          notes: { lh: LEFT.skip },
          hands: "left",
        },
        {
          id: "step-both",
          type: "play",
          title: "First steps, both hands",
          text: "The first pair lands after the four quick notes.",
          tips: [{ about: "rhythm", text: "Left hand on beats one and three." }],
          phrases: ["step"],
          hands: "both",
        },
        {
          id: "skip-both",
          type: "play",
          title: "The skip, both hands",
          text: "The second F♯ comes just before the left hand.",
          tips: [{ about: "practice", text: "Go slowly there: F♯ first, then the left hand." }],
          phrases: ["skip"],
          hands: "both",
        },
        {
          id: "road-both",
          type: "play",
          title: "The walk, both hands",
          text: "All four lines of the walking tune.",
          tips: [{ about: "listen", text: "The left hand is quiet, like an even footstep." }],
          phrases: ["step", "skip", "step", "look"],
          hands: "both",
        },
        {
          id: "road-both-check",
          type: "choose",
          title: "Halfway there",
          text: "Practise again, or learn the middle part.",
          choices: [
            { label: "The middle part", goTo: "sky-left" },
            { label: "The skip", detail: "Both hands", goTo: "skip-both", again: true },
            { label: "The other two pairs", detail: "Left hand", goTo: "skip-left", again: true },
          ],
        },
      ],
    },
    {
      id: "home",
      title: "Home before dark",
      steps: [
        {
          id: "sky-left",
          type: "play",
          title: "Under the open sky",
          text: "Two pairs, one white key apart.",
          tips: [{ about: "hands", text: "Pinky on A, thumb on E, then both down a white key." }],
          notes: { lh: LEFT.sky },
          hands: "left",
        },
        {
          id: "far-left",
          type: "play",
          title: "Two more pairs",
          text: "Down to F♯ and C♯, then up to B and F♯.",
          tips: [{ about: "hands", text: "Pinky and thumb again, on black keys first." }],
          notes: { lh: LEFT.far },
          hands: "left",
        },
        {
          id: "high-left",
          type: "play",
          title: "The lowest pair",
          text: "Start on the second E below middle C, then climb to G.",
          tips: [{ about: "move", text: "Look down at the low E before you start." }],
          notes: { lh: LEFT.high },
          hands: "left",
        },
        {
          id: "sky-both",
          type: "play",
          title: "Wide open, both hands",
          text: "The first two lines of the middle part.",
          tips: [{ about: "rhythm", text: "Left hand on beats one and three, all the way." }],
          phrases: ["sky", "far"],
          hands: "both",
        },
        {
          id: "high-both",
          type: "play",
          title: "The top, both hands",
          text: "The highest note, then the way back.",
          tips: [{ about: "listen", text: "This is the brightest moment. Let it shine." }],
          phrases: ["high", "home"],
          hands: "both",
        },
        {
          id: "last-check",
          type: "choose",
          title: "Nearly there",
          text: "Practise again, or play it all.",
          choices: [
            { label: "Play it all", goTo: "all" },
            { label: "Wide open", detail: "Both hands", goTo: "sky-both", again: true },
            { label: "The top", detail: "Both hands", goTo: "high-both", again: true },
          ],
        },
        {
          id: "all",
          type: "play",
          title: "Summer",
          text: "The whole tune, both hands.",
          tips: [{ about: "listen", text: "Easy and light. There is no hurry in summer." }],
          phrases: wholeTune,
          hands: "both",
        },
      ],
    },
  ],
}

const WIDE: Finger[] = [5, 1]

const LEFT_FINGERS = {
  step: [WIDE, WIDE],
  skip: [WIDE, WIDE],
  look: [WIDE, WIDE],
  sky: [WIDE, WIDE],
  far: [WIDE, WIDE],
  high: [WIDE, WIDE],
  home: [WIDE],
} satisfies Record<string, (Finger | Finger[])[]>

const FINGERS: PhraseFingers = {
  step: { rh: [1, 2, 3, 4, 3, 2, 2], lh: LEFT_FINGERS.step },
  skip: { rh: [1, 2, 3, 4, 3, 2, 3, 4, 4], lh: LEFT_FINGERS.skip },
  look: { rh: [1, 2, 3, 4, 3, 2, 3, 5, 4], lh: LEFT_FINGERS.look },
  sky: { rh: [3, 4, 5, 5, 5, 5, 5, 3, 1, 3, 4], lh: LEFT_FINGERS.sky },
  far: { rh: [5, 5, 5, 5, 5, 3, 1, 1, 2], lh: LEFT_FINGERS.far },
  high: { rh: [3, 3, 3, 3, 3, 5, 2, 1], lh: LEFT_FINGERS.high },
  home: { rh: [3, 3, 3, 3, 3, 2], lh: LEFT_FINGERS.home },
  ...Object.fromEntries(Object.entries(LEFT_FINGERS).map(([id, lh]) => [`${id}-left`, { lh }])),
}

export const summerKikujiro: Lesson = {
  ...fingeredByPhrase(compileLesson("summer-kikujiro", summerKikujiroDraft), summerKikujiroDraft, FINGERS),
  handPosition: { rh: { A4: 1, D5: 2, E5: 3, "F#5": 4 } },
}
