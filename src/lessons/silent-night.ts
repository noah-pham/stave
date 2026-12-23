import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, Lesson } from "./types"

const CALM = "G4:0.75 A4:0.25 G4:0.5 E4:1.5"
const RISE = "D5:1 D5:0.5 B4:1.5 | C5:1 C5:0.5 G4:1.5"
const SWAY = "A4:1 A4:0.5 C5:0.75 B4:0.25 A4:0.5"
const PEAK = "D5:1 D5:0.5 F5:0.75 D5:0.25 B4:0.5 | C5:1.5 E5:1.5"
const REST = "C5:0.75 G4:0.25 E4:0.5 G4:0.75 F4:0.25 D4:0.5 | C4:3"

const HOME_CHORD = "C3+E3+G3"
const PULL_CHORD = "B2+F3+G3"
const WARM_CHORD = "C3+F3+A3"

const rock = (chord: string) => {
  const [low, middle, top] = chord.split("+")
  return `${low}:0.5 ${middle}:0.5 ${top}:0.5`
}
const rockBar = (chord: string) => `${rock(chord)} ${rock(chord)}`

const wholeTune = ["calm", "calm", "rise", "sway", "calm", "sway", "calm", "peak", "rest"]
const rocking = wholeTune.map((id) => `${id}-rock`)

export const silentNightDraft: Draft = {
  title: "Silent Night",
  subtitle: "One whole verse",
  composer: "Franz Xaver Gruber",
  key: "C major",
  time: "6/8",
  tempo: 60,
  level: "beginner",
  story:
    "A village asleep under fresh snow, one star above it. The tune rocks like a cradle, reaches up once, then settles.",
  scene: "village",
  source:
    "Gruber's carol of 1818, public domain, all 12 bars in the form sung today. Tune checked against the Mutopia Project hymn setting and a German folk song collection. The simple left hand is our own, and follows the chords of the hymn setting and, in bar 11, Gruber's own guitar part.",
  phrases: {
    calm: { rh: CALM, lh: `C=${HOME_CHORD}:3` },
    rise: { rh: RISE, lh: `G7=${PULL_CHORD}:3 | C=${HOME_CHORD}:3` },
    sway: { rh: SWAY, lh: `F=${WARM_CHORD}:3` },
    peak: { rh: PEAK, lh: `G7=${PULL_CHORD}:3 | C=${HOME_CHORD}:3` },
    rest: { rh: REST, lh: `C=${HOME_CHORD}:1.5 G7=${PULL_CHORD}:1.5 | C=${HOME_CHORD}:3` },
    "calm-rock": { rh: CALM, lh: rockBar(HOME_CHORD) },
    "rise-rock": { rh: RISE, lh: `${rockBar(PULL_CHORD)} | ${rockBar(HOME_CHORD)}` },
    "sway-rock": { rh: SWAY, lh: rockBar(WARM_CHORD) },
    "peak-rock": { rh: PEAK, lh: `${rockBar(PULL_CHORD)} | ${rockBar(HOME_CHORD)}` },
    "rest-rock": { rh: REST, lh: `${rock(HOME_CHORD)} ${rock(PULL_CHORD)} | C=${HOME_CHORD}:3` },
  },
  chapters: [
    {
      id: "quiet",
      title: "A quiet start",
      steps: [
        {
          id: "place",
          type: "show",
          title: "Only white keys",
          text: "Find middle C. Skip one key and put your right thumb on E.",
          tips: [
            { about: "hands", text: "Then middle finger on G and ring on A." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["E4", "G4", "A4"],
        },
        {
          id: "calm",
          type: "play",
          title: "The first four notes",
          text: "Start in the middle, touch the next key, come back, then sink.",
          tips: [
            { about: "hands", text: "Middle, ring, middle, thumb." },
            { about: "rhythm", text: "A long one, a tiny one, then a very long last one." },
          ],
          phrases: ["calm"],
          hands: "right",
        },
        {
          id: "rise",
          type: "play",
          title: "Reaching up",
          text: "Two notes the same, then one lower. Then the same again, further down.",
          tips: [
            { about: "move", text: "Slide up first: thumb on G, pinky on D." },
            { about: "hands", text: "Pinky, pinky, middle. Ring, ring, thumb." },
          ],
          phrases: ["rise"],
          hands: "right",
        },
        {
          id: "sway",
          type: "play",
          title: "A gentle sway",
          text: "Up to C and back down, like a swing.",
          tips: [
            { about: "hands", text: "Index on A, ring on C, middle on B." },
            { about: "move", text: "Leave your thumb over G, ready for the next part." },
          ],
          phrases: ["sway"],
          hands: "right",
        },
        {
          id: "first-tune",
          type: "play",
          title: "The first part",
          text: "The quiet notes twice, then reach up, sway and sink again.",
          tips: [{ about: "listen", text: "Play it as softly as you can." }],
          phrases: ["calm", "calm", "rise", "sway", "calm"],
          hands: "right",
        },
        {
          id: "first-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise the shaky bit, or move on.",
          choices: [
            { label: "The high part", goTo: "peak" },
            { label: "Reaching up", goTo: "rise", again: true },
            { label: "A gentle sway", goTo: "sway", again: true },
          ],
        },
      ],
    },
    {
      id: "star",
      title: "Up to the star",
      steps: [
        {
          id: "peak",
          type: "play",
          title: "The highest note",
          text: "Climb to the top, fall back, then open up to E.",
          tips: [
            { about: "hands", text: "Middle on D, pinky on F, thumb on B." },
            { about: "move", text: "Then index on C and ring finger on E." },
          ],
          phrases: ["peak"],
          hands: "right",
        },
        {
          id: "rest",
          type: "play",
          title: "Down to sleep",
          text: "Three steps down, then four more, ending on middle C.",
          tips: [
            { about: "hands", text: "Pinky, index, thumb. Then pinky again on G." },
            { about: "listen", text: "Slow down a little at the very end." },
          ],
          phrases: ["rest"],
          hands: "right",
        },
        {
          id: "tune",
          type: "play",
          title: "The whole tune",
          text: "Everything so far, right hand alone.",
          tips: [{ about: "practice", text: "Use the long notes to look for the next key." }],
          phrases: wholeTune,
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "home-chord" },
            { label: "The highest note", goTo: "peak", again: true },
            { label: "Down to sleep", goTo: "rest", again: true },
          ],
        },
      ],
    },
    {
      id: "chords",
      title: "Three warm chords",
      steps: [
        {
          id: "home-chord",
          type: "show",
          title: "The home chord",
          text: "Left hand, on the C below middle C. Press all three together.",
          tips: [{ about: "hands", text: "Pinky on C, middle on E, thumb on G." }],
          lh: ["C3", "E3", "G3"],
        },
        {
          id: "warm",
          type: "play",
          title: "The warm chord",
          text: "Keep your pinky on C and let the other two move up.",
          tips: [
            { about: "hands", text: "Pinky C, index F, thumb A." },
            { about: "practice", text: "Go there and back until it feels easy." },
          ],
          notes: { lh: `C=${HOME_CHORD}:3 | F=${WARM_CHORD}:3 | C=${HOME_CHORD}:3` },
          hands: "left",
        },
        {
          id: "pull",
          type: "play",
          title: "The chord that pulls",
          text: "Keep your thumb on G. It wants to go home, so let it.",
          tips: [
            { about: "hands", text: "Pinky B, index F, thumb G." },
            { about: "move", text: "Your pinky slides down just one key." },
          ],
          notes: { lh: `C=${HOME_CHORD}:3 | G7=${PULL_CHORD}:3 | C=${HOME_CHORD}:3` },
          hands: "left",
        },
        {
          id: "first-both",
          type: "play",
          title: "First part, both hands",
          text: "One chord for each group of notes in the tune.",
          tips: [{ about: "rhythm", text: "The chord and the first note land together." }],
          phrases: ["calm", "calm", "rise"],
          hands: "both",
        },
        {
          id: "sway-both",
          type: "play",
          title: "Sway, both hands",
          text: "The warm chord, then home.",
          tips: [{ about: "listen", text: "Keep the chords softer than the tune." }],
          phrases: ["sway", "calm"],
          hands: "both",
        },
        {
          id: "end-both",
          type: "play",
          title: "The end, both hands",
          text: "Up to the star and down to sleep.",
          tips: [{ about: "move", text: "In the second-last bar the chord changes halfway." }],
          phrases: ["peak", "rest"],
          hands: "both",
        },
        {
          id: "verse",
          type: "play",
          title: "A whole verse",
          text: "All of it, with one soft chord at a time.",
          tips: [{ about: "practice", text: "This is already lovely. Play it for someone." }],
          phrases: wholeTune,
          hands: "both",
        },
        {
          id: "verse-check",
          type: "choose",
          title: "You can play it",
          text: "Practise again, or make the left hand rock.",
          choices: [
            { label: "Make it rock", goTo: "rock-home" },
            { label: "The chord that pulls", detail: "Left hand", goTo: "pull", again: true },
            { label: "The end", detail: "Both hands", goTo: "end-both", again: true },
          ],
        },
      ],
    },
    {
      id: "cradle",
      title: "Rock the cradle",
      steps: [
        {
          id: "rock-home",
          type: "play",
          title: "One key at a time",
          text: "The home chord again, from the bottom up, twice.",
          tips: [
            { about: "hands", text: "Pinky, middle, thumb. Same keys as before." },
            { about: "rhythm", text: "Six even notes, like a cradle rocking." },
          ],
          notes: { lh: rockBar(HOME_CHORD) },
          hands: "left",
        },
        {
          id: "rock-warm",
          type: "play",
          title: "Rock the warm chord",
          text: "Same movement, with the thumb up on A.",
          tips: [{ about: "hands", text: "Pinky C, index F, thumb A." }],
          notes: { lh: rockBar(WARM_CHORD) },
          hands: "left",
        },
        {
          id: "rock-pull",
          type: "play",
          title: "Rock it home",
          text: "The chord that pulls, then one last chord held still.",
          tips: [{ about: "hands", text: "Pinky B, index F, thumb G. Then home." }],
          notes: { lh: `${rockBar(PULL_CHORD)} | C=${HOME_CHORD}:3` },
          hands: "left",
        },
        {
          id: "rock-first",
          type: "play",
          title: "First part, rocking",
          text: "The left hand never stops. The tune floats over it.",
          tips: [{ about: "rhythm", text: "The tiny note slips in just after the second one below." }],
          phrases: ["calm-rock", "calm-rock", "rise-rock"],
          hands: "both",
        },
        {
          id: "rock-end",
          type: "play",
          title: "The end, rocking",
          text: "Up to the star, down to sleep, and hold the last chord.",
          tips: [{ about: "practice", text: "Three slow times here beats ten fast ones." }],
          phrases: ["sway-rock", "calm-rock", "peak-rock", "rest-rock"],
          hands: "both",
        },
        {
          id: "all",
          type: "play",
          title: "Silent Night",
          text: "The whole verse, rocking gently from start to end.",
          tips: [{ about: "listen", text: "Softer than you think. Someone is asleep." }],
          phrases: rocking,
          hands: "both",
        },
      ],
    },
  ],
}

const HOME: Finger[] = [5, 3, 1]
const AWAY: Finger[] = [5, 2, 1]
const twice = (chord: Finger[]) => [...chord, ...chord]

const RIGHT: Record<string, Finger[]> = {
  calm: [3, 4, 3, 1],
  rise: [5, 5, 3, 4, 4, 1],
  sway: [2, 2, 4, 3, 2],
  peak: [3, 3, 5, 3, 1, 2, 4],
  rest: [5, 2, 1, 5, 4, 2, 1],
}

const FINGERS: PhraseFingers = {
  calm: { rh: RIGHT.calm, lh: [HOME] },
  rise: { rh: RIGHT.rise, lh: [AWAY, HOME] },
  sway: { rh: RIGHT.sway, lh: [AWAY] },
  peak: { rh: RIGHT.peak, lh: [AWAY, HOME] },
  rest: { rh: RIGHT.rest, lh: [HOME, AWAY, HOME] },
  "calm-rock": { rh: RIGHT.calm, lh: twice(HOME) },
  "rise-rock": { rh: RIGHT.rise, lh: [...twice(AWAY), ...twice(HOME)] },
  "sway-rock": { rh: RIGHT.sway, lh: twice(AWAY) },
  "peak-rock": { rh: RIGHT.peak, lh: [...twice(AWAY), ...twice(HOME)] },
  "rest-rock": { rh: RIGHT.rest, lh: [...HOME, ...AWAY, HOME] },
  warm: { lh: [HOME, AWAY, HOME] },
  pull: { lh: [HOME, AWAY, HOME] },
  "rock-home": { lh: twice(HOME) },
  "rock-warm": { lh: twice(AWAY) },
  "rock-pull": { lh: [...twice(AWAY), HOME] },
}

export const silentNight: Lesson = {
  ...fingeredByPhrase(compileLesson("silent-night", silentNightDraft), silentNightDraft, FINGERS),
  handPosition: { rh: { E4: 1, G4: 3, A4: 4 }, chords: { "C3 E3 G3": HOME } },
}
