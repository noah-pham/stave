import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, Lesson } from "./types"

const BELL = "Bb4:1 A4:0.5 Bb4:0.5 G4:1"
const HIGH_BELL = "D5:1 C5:0.5 D5:0.5 Bb4:1"
const LOW_BELL = "Bb3:1 A3:0.5 Bb3:0.5 G3:1"
const DEEP_BELL = "D3+Bb3:1 A3:0.5 Bb3:0.5 G3:1"

const together = (keys: string) => `${keys}:1 ${keys}:0.5 ${keys}:0.5 ${keys}:1`

const bell = ["bell", "bell", "bell", "bell"]
const fall = ["fall-one", "fall-two", "fall-three", "fall-four"]
const pairs = ["pairs-one", "pairs-two", "pairs-three", "pairs-four"]
const ring = ["ring-one", "ring-two", "ring-three", "ring-four"]
const high = ["high-one", "high-two", "high-three", "high-four"]
const song = ["song-one", "song-two"]
const climb = ["climb", "climb"]
const home = ["home-one", "home-two", "home-three", "home-four"]

export const carolOfTheBellsDraft: Draft = {
  title: "Carol of the Bells",
  subtitle: "The whole carol",
  composer: "Mykola Leontovych",
  key: "G minor",
  time: "3/4",
  tempo: 152,
  level: "early",
  story:
    "Four notes ring over and over. More bells join in below, the tune bursts out, and then they fade into the snow.",
  scene: "bells",
  source:
    "Leontovych's choir piece Shchedryk, public domain, once through with its last ending. Checked against two separate transcriptions. For two hands, bars 5 to 12 have the lower voices an octave down, and some inner notes are left out.",
  phrases: {
    bell: { rh: BELL },
    "fall-one": { rh: BELL, lh: "G3:3" },
    "fall-two": { rh: BELL, lh: "F3:3" },
    "fall-three": { rh: BELL, lh: "Eb3:3" },
    "fall-four": { rh: BELL, lh: "D3:3" },
    "pairs-one": { rh: BELL, lh: "Eb3+G3:3" },
    "pairs-two": { rh: BELL, lh: "D3+F3:3" },
    "pairs-three": { rh: BELL, lh: "C3+Eb3:3" },
    "pairs-four": { rh: BELL, lh: "G2+D3:3" },
    "ring-one": { rh: BELL, lh: together("Eb3+C4") },
    "ring-two": { rh: BELL, lh: together("G3+D4") },
    "ring-three": { rh: BELL, lh: together("C4+Eb4") },
    "ring-four": { rh: BELL, lh: together("G3+D4") },
    "high-one": { rh: HIGH_BELL, lh: "G3+D4:3" },
    "high-two": { rh: HIGH_BELL, lh: "G3+E4:3" },
    "high-three": { rh: HIGH_BELL, lh: "G3+F4:1 Eb4:1 D4:1" },
    "high-four": { rh: HIGH_BELL, lh: "G3+G4:0.5 F4:0.5 Eb4:1 D4:1" },
    "song-one": {
      rh: "G5:1 G5:0.5 G5:0.5 F5:0.5 Eb5:0.5 | D5:1 D5:0.5 D5:0.5 C5:0.5 Bb4:0.5",
      lh: `${LOW_BELL} | ${LOW_BELL}`,
    },
    "song-two": {
      rh: "C5:1 C5:0.5 C5:0.5 D5:0.5 C5:0.5 | G4:1 G4:0.5 G4:0.5 G4:1",
      lh: `${LOW_BELL} | ${LOW_BELL}`,
    },
    climb: {
      rh: "D4:0.5 E4:0.5 F#4:0.5 G4:0.5 A4:0.5 Bb4:0.5 | C5:0.5 D5:0.5 C5:1 Bb4:1",
      lh: `${DEEP_BELL} | ${DEEP_BELL}`,
    },
    "home-one": { rh: BELL, lh: "F3:3" },
    "home-two": { rh: BELL, lh: "Eb3:3" },
    "home-three": { rh: BELL, lh: "D3:3" },
    "home-four": { rh: BELL, lh: "C3:3" },
    goodbye: {
      rh: "D4+G4:3 | ~:3 | ~:3 | Bb4+D5:1 A4+C5:0.5 Bb4+D5:0.5 G4:1",
      lh: `${LOW_BELL} | ${LOW_BELL} | ${LOW_BELL} | G2+G3:3`,
    },
  },
  chapters: [
    {
      id: "first-bell",
      title: "The first bell",
      steps: [
        {
          id: "place",
          type: "show",
          title: "Only three keys",
          text: "Find the first G above middle C. Put your right thumb there.",
          tips: [
            { about: "hands", text: "Then index on A and middle on B♭." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["G4", "A4", "Bb4"],
        },
        {
          id: "bell",
          type: "play",
          title: "The bell",
          text: "Start high, dip down one, come back, then drop to the low one.",
          tips: [
            { about: "hands", text: "Middle, index, middle, thumb." },
            { about: "rhythm", text: "Long, quick, quick, long." },
          ],
          phrases: ["bell"],
          hands: "right",
        },
        {
          id: "ringing",
          type: "play",
          title: "Keep it ringing",
          text: "The same four notes, four times, with no gap between.",
          tips: [{ about: "rhythm", text: "Count one, two-and, three. Then straight to one." }],
          phrases: bell,
          hands: "right",
        },
        {
          id: "bell-check",
          type: "choose",
          title: "Is it ringing?",
          text: "Most of the carol is these four notes. Practise, or move on.",
          choices: [
            { label: "Add the left hand", goTo: "fall" },
            { label: "Keep it ringing", goTo: "ringing", again: true },
          ],
        },
      ],
    },
    {
      id: "more-bells",
      title: "More bells join in",
      steps: [
        {
          id: "fall",
          type: "play",
          title: "Walking down",
          text: "Four long notes, starting on the G below middle C.",
          tips: [
            { about: "hands", text: "Thumb G, index F, middle E♭, ring D." },
            { about: "rhythm", text: "Count three for each note." },
          ],
          notes: { lh: "G3:3 | F3:3 | Eb3:3 | D3:3" },
          hands: "left",
        },
        {
          id: "fall-both",
          type: "play",
          title: "Bell over long notes",
          text: "One long note below for each time the bell goes round.",
          tips: [{ about: "rhythm", text: "Both hands press on one. Then only the right moves." }],
          phrases: fall,
          hands: "both",
        },
        {
          id: "pairs",
          type: "play",
          title: "Two keys at a time",
          text: "The same walk with a lower key added. The last pair reaches lower.",
          tips: [
            { about: "hands", text: "Middle and thumb, ring and index, pinky and middle." },
            { about: "move", text: "Then jump down: pinky on G, thumb on D." },
          ],
          notes: { lh: "Eb3+G3:3 | D3+F3:3 | C3+Eb3:3 | G2+D3:3" },
          hands: "left",
        },
        {
          id: "pairs-both",
          type: "play",
          title: "Bell over pairs",
          text: "Keep the bell steady while the pairs walk down.",
          tips: [{ about: "move", text: "Look at the low pair early. Your right hand knows its way." }],
          phrases: pairs,
          hands: "both",
        },
        {
          id: "ring-low",
          type: "play",
          title: "The left hand rings",
          text: "Now each pair rings in the same rhythm as the bell.",
          tips: [
            { about: "hands", text: "Pinky and thumb, for both pairs." },
            { about: "rhythm", text: "Long, quick, quick, long." },
          ],
          notes: { lh: `${together("Eb3+C4")} | ${together("G3+D4")}` },
          hands: "left",
        },
        {
          id: "ring-high",
          type: "play",
          title: "One pair higher",
          text: "Squeeze in for the first pair, then open to the one you know.",
          tips: [{ about: "hands", text: "Index on C and thumb on E♭. Then pinky and thumb." }],
          notes: { lh: `${together("C4+Eb4")} | ${together("G3+D4")}` },
          hands: "left",
        },
        {
          id: "ring-both",
          type: "play",
          title: "Everything rings",
          text: "Both hands play the same rhythm, so press them together.",
          tips: [{ about: "listen", text: "Get a little louder each time round." }],
          phrases: ring,
          hands: "both",
        },
        {
          id: "join-check",
          type: "choose",
          title: "It's building up",
          text: "Practise a part again, or learn the big tune.",
          choices: [
            { label: "The big tune", goTo: "high" },
            { label: "Bell over pairs", detail: "Both hands", goTo: "pairs-both", again: true },
            { label: "Everything rings", detail: "Both hands", goTo: "ring-both", again: true },
          ],
        },
      ],
    },
    {
      id: "big-tune",
      title: "The big tune",
      steps: [
        {
          id: "high",
          type: "play",
          title: "A higher bell",
          text: "The same shape, a little higher up.",
          tips: [
            { about: "hands", text: "Ring, middle, ring, index." },
            { about: "move", text: "Slide up until your index finger is on B♭." },
          ],
          phrases: ["high-one"],
          hands: "right",
        },
        {
          id: "song-one",
          type: "play",
          title: "The tune bursts out",
          text: "Ring the top G three times, then tumble down.",
          tips: [
            { about: "hands", text: "Pinky G, ring F, middle E♭." },
            { about: "move", text: "Then slide back: ring D, middle C, index B♭." },
          ],
          phrases: ["song-one"],
          hands: "right",
        },
        {
          id: "song-two",
          type: "play",
          title: "And comes to rest",
          text: "One small wave, then four times on the low G.",
          tips: [
            { about: "hands", text: "Middle on C, ring on D, thumb on G." },
            { about: "listen", text: "This is the loudest part. Let it ring." },
          ],
          phrases: ["song-two"],
          hands: "right",
        },
        {
          id: "climb",
          type: "play",
          title: "The climb",
          text: "Eight quick steps up, then lean on the last two.",
          tips: [
            { about: "hands", text: "Thumb, index, middle. Then thumb again on G." },
            { about: "move", text: "Slip your thumb under your hand to reach G." },
          ],
          phrases: ["climb"],
          hands: "right",
        },
        {
          id: "tune-right",
          type: "play",
          title: "The whole middle",
          text: "High bells, the big tune, then the climb twice.",
          tips: [{ about: "practice", text: "Slow is fine. Keep every step the same length." }],
          phrases: [...high, ...song, ...climb],
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or put the left hand under it.",
          choices: [
            { label: "Add the left hand", goTo: "high-left" },
            { label: "The tune bursts out", goTo: "song-one", again: true },
            { label: "The climb", goTo: "climb", again: true },
          ],
        },
      ],
    },
    {
      id: "all-bells",
      title: "All the bells",
      steps: [
        {
          id: "high-left",
          type: "play",
          title: "One low, one moving",
          text: "Press the low G each time, while the top note wanders.",
          tips: [
            { about: "hands", text: "Pinky on G. Your thumb plays each top note." },
            { about: "move", text: "Then walk down: index, middle, ring." },
          ],
          notes: {
            lh: "G3+D4:3 | G3+E4:3 | G3+F4:1 Eb4:1 D4:1 | G3+G4:0.5 F4:0.5 Eb4:1 D4:1",
          },
          hands: "left",
        },
        {
          id: "high-both",
          type: "play",
          title: "Under the high bell",
          text: "The high bell four times, with the wandering notes below.",
          tips: [{ about: "practice", text: "Learn the last two bars slowly. They are the busy ones." }],
          phrases: high,
          hands: "both",
        },
        {
          id: "song-left",
          type: "play",
          title: "The bell moves left",
          text: "The first bell again, now in your left hand.",
          tips: [
            { about: "hands", text: "Thumb, index, thumb, middle." },
            { about: "move", text: "Your thumb is on the B♭ just below middle C." },
          ],
          notes: { lh: LOW_BELL },
          hands: "left",
        },
        {
          id: "song-both",
          type: "play",
          title: "Tune over the bell",
          text: "The left hand keeps ringing while the tune sings.",
          tips: [{ about: "rhythm", text: "The hands match until the last two quick notes." }],
          phrases: song,
          hands: "both",
        },
        {
          id: "climb-left",
          type: "play",
          title: "Add a deep note",
          text: "The same bell, with a deep D under its first note.",
          tips: [{ about: "hands", text: "Pinky on D and thumb on B♭, then carry on." }],
          notes: { lh: DEEP_BELL },
          hands: "left",
        },
        {
          id: "climb-both",
          type: "play",
          title: "Climb over the bell",
          text: "The right hand climbs while the left hand rings.",
          tips: [{ about: "practice", text: "The hands start close together. Take it very slowly." }],
          phrases: climb,
          hands: "both",
        },
        {
          id: "home-left",
          type: "play",
          title: "The long way down",
          text: "Four long notes again, starting one key lower.",
          tips: [{ about: "hands", text: "Index F, middle E♭, ring D, pinky C." }],
          notes: { lh: "F3:3 | Eb3:3 | D3:3 | C3:3" },
          hands: "left",
        },
        {
          id: "home-both",
          type: "play",
          title: "Back to the first bell",
          text: "The first bell returns above the long notes.",
          tips: [{ about: "listen", text: "Get softer with each one." }],
          phrases: home,
          hands: "both",
        },
        {
          id: "bells-check",
          type: "choose",
          title: "Nearly there",
          text: "Practise again, or learn the ending.",
          choices: [
            { label: "The ending", goTo: "last-bell" },
            { label: "Under the high bell", detail: "Both hands", goTo: "high-both", again: true },
            { label: "Tune over the bell", detail: "Both hands", goTo: "song-both", again: true },
            { label: "Climb over the bell", detail: "Both hands", goTo: "climb-both", again: true },
          ],
        },
      ],
    },
    {
      id: "fade",
      title: "Into the snow",
      steps: [
        {
          id: "last-bell",
          type: "play",
          title: "The last bell",
          text: "Hold two keys for a long time. Then one last bell, in pairs.",
          tips: [
            { about: "hands", text: "Thumb and ring hold. Then pinky and middle start." },
            { about: "rhythm", text: "Hold for nine counts, three bells long." },
          ],
          phrases: ["goodbye"],
          hands: "right",
        },
        {
          id: "deepest",
          type: "show",
          title: "The deepest bell",
          text: "Two G keys, one low and one lower, for the very end.",
          tips: [{ about: "hands", text: "Pinky on the low one, thumb on the high one." }],
          lh: ["G2", "G3"],
        },
        {
          id: "goodbye",
          type: "play",
          title: "The bells fade away",
          text: "The left hand rings alone, three times, under the held keys.",
          tips: [{ about: "listen", text: "Softer and slower, until it's gone." }],
          phrases: ["goodbye"],
          hands: "both",
        },
        {
          id: "all",
          type: "play",
          title: "Carol of the Bells",
          text: "The whole carol, both hands.",
          tips: [{ about: "listen", text: "Start very softly, so there is room to grow." }],
          phrases: [...bell, ...fall, ...pairs, ...ring, ...high, ...song, ...climb, ...home, "goodbye"],
          hands: "both",
        },
      ],
    },
  ],
}

const LEFT_BELL: Finger[] = [1, 2, 1, 3]
const OUTER: Finger[] = [5, 1]
const outerFour = [OUTER, OUTER, OUTER, OUTER]
const innerFour = outerFour.map((): Finger[] => [2, 1])
const longNotes: Finger[] = [1, 2, 3, 4]
const longPairs: Finger[][] = [[3, 1], [4, 2], [5, 3], OUTER]
const longWay: Finger[] = [2, 3, 4, 5]
const ringing = [outerFour, outerFour, innerFour, outerFour]
const wandering = [[OUTER], [OUTER], [OUTER, 2, 3], [OUTER, 2, 3, 4]] satisfies (Finger | Finger[])[][]
const deepBell = [OUTER, 2, 1, 3] satisfies (Finger | Finger[])[]

const FIRST_BELL: Finger[] = [3, 2, 3, 1]
const over = (ids: string[], rh: Finger[], lh: (Finger | Finger[])[][]): PhraseFingers =>
  Object.fromEntries(ids.map((id, i) => [id, { rh, lh: lh[i] }]))

const FINGERS: PhraseFingers = {
  bell: { rh: FIRST_BELL },
  ...over(
    fall,
    FIRST_BELL,
    longNotes.map((f) => [f]),
  ),
  ...over(
    pairs,
    FIRST_BELL,
    longPairs.map((f) => [f]),
  ),
  ...over(ring, FIRST_BELL, ringing),
  ...over(high, [4, 3, 4, 2], wandering),
  ...over(
    home,
    FIRST_BELL,
    longWay.map((f) => [f]),
  ),
  "song-one": { rh: [5, 5, 5, 4, 3, 4, 4, 4, 3, 2], lh: [...LEFT_BELL, ...LEFT_BELL] },
  "song-two": { rh: [3, 3, 3, 4, 3, 1, 1, 1, 1], lh: [...LEFT_BELL, ...LEFT_BELL] },
  climb: { rh: [1, 2, 3, 1, 2, 3, 4, 5, 4, 3], lh: [...deepBell, ...deepBell] },
  goodbye: { rh: [[1, 4], [3, 5], [2, 4], [3, 5], 1], lh: [...LEFT_BELL, ...LEFT_BELL, ...LEFT_BELL, OUTER] },
  fall: { lh: longNotes },
  pairs: { lh: longPairs },
  "ring-low": { lh: [...outerFour, ...outerFour] },
  "ring-high": { lh: [...innerFour, ...outerFour] },
  "high-left": { lh: wandering.flat() },
  "song-left": { lh: LEFT_BELL },
  "climb-left": { lh: deepBell },
  "home-left": { lh: longWay },
}

export const carolOfTheBells: Lesson = {
  ...fingeredByPhrase(compileLesson("carol-of-the-bells", carolOfTheBellsDraft), carolOfTheBellsDraft, FINGERS),
  handPosition: { rh: { G4: 1, A4: 2, Bb4: 3 }, chords: { "G2 G3": OUTER } },
}
