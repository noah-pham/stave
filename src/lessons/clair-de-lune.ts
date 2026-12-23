import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, HandPosition, Lesson } from "./types"

export const clairDeLuneDraft: Draft = {
  title: "Clair de Lune",
  subtitle: "The famous opening",
  composer: "Claude Debussy",
  key: "D♭ major",
  time: "9/8",
  tempo: 58,
  level: "early",
  story: "Moonlight on still water. It appears high up, drifts down a little at a time, then settles.",
  scene: "night",
  source:
    "Suite bergamasque, bars 1 to 8 and the first chord of bar 9, public domain. From the 1905 Fromont edition, as typeset by the Mutopia Project. The right hand plays only the top line. Left out: one inner note held through bar 3 and the low A♭ at the end of bar 8. The last chord is an octave higher.",
  phrases: {
    moon: {
      rh: "R:1 Ab5:2 F5:1.5 | ~:0.5 Eb5:0.5 F5:0.5 Eb5:3",
      lh: "R:0.5 Db=F4+Ab4:4 | Adim7=Gb4+A4:4.5",
    },
    ripple: {
      rh: "R:0.5 Db5:0.5 Eb5:0.5 Db5:0.75 F5:1.5 Db5:0.75 | ~:0.5 C5:0.5 Db5:0.5 C5:3",
      lh: "Bbm7=F4+Ab4:4.5 | Ab7=Eb4+Gb4:4.5",
    },
    rock: {
      rh: "R:0.5 Bb4:0.5 C5:0.5 Bb4:0.5 Eb5:0.5 Bb4:0.5 Ab4:0.5 Bb4:0.5 Ab4:0.5",
      lh: "Ebm7=Db4+Eb4+Gb4:3 Ab7=C4+Eb4+Gb4:1.5",
    },
    sink: {
      rh: "R:0.5 Gb4:0.5 Ab4:0.5 Gb4:1.5 F4:1.5",
      lh: "Ebm7=Bb3+Db4+Eb4:3 F7=A3+C4+Eb4:1.5",
    },
    "rock-low": {
      rh: "R:0.5 F4:0.5 Gb4:0.5 F4:0.5 Bb4:0.5 F4:0.5 Eb4:0.5 F4:0.5 Eb4:0.5",
      lh: "Bbm7=Ab3+Bb3+Db4:3 Ebm7=Gb3+Bb3+Db4:1.5",
    },
    settle: {
      rh: "R:0.5 Db4:0.5 Eb4:0.5 Db4:1.5 C4:1.5 | R:1.5",
      lh: "Bbm7=F3+Ab3+Bb3:3 Ab7=Eb3+Gb3+Ab3:1.5 | Db=Db3+F3+Ab3:1.5",
    },
  },
  chapters: [
    {
      id: "moonrise",
      title: "The moon appears",
      steps: [
        {
          id: "place",
          type: "show",
          title: "One finger per key",
          text: "Find middle C, then the next C to its right. Put your thumb there.",
          tips: [
            { about: "hands", text: "Then index D♭, middle E♭, ring F, pinky A♭." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["C5", "Db5", "Eb5", "F5", "Ab5"],
        },
        {
          id: "moon",
          type: "play",
          title: "High and still",
          text: "Start at the top and let it float down.",
          tips: [
            { about: "hands", text: "Pinky, ring, middle, ring, middle." },
            { about: "rhythm", text: "Two long, two quick, one very long." },
          ],
          phrases: ["moon"],
          hands: "right",
        },
        {
          id: "ripple",
          type: "play",
          title: "A ripple",
          text: "Rock between two keys, reach up once, then drift lower.",
          tips: [
            { about: "hands", text: "Same place. Index on D♭, middle on E♭." },
            { about: "rhythm", text: "The high note in the middle is the long one." },
          ],
          phrases: ["ripple"],
          hands: "right",
        },
        {
          id: "first-tune",
          type: "play",
          title: "The first half",
          text: "The moon, then the ripple.",
          tips: [{ about: "listen", text: "Press slowly, so every note starts quietly." }],
          phrases: ["moon", "ripple"],
          hands: "right",
        },
        {
          id: "first-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise the shaky bit, or move on.",
          choices: [
            { label: "Add the left hand", goTo: "glow" },
            { label: "High and still", goTo: "moon", again: true },
            { label: "The ripple", goTo: "ripple", again: true },
          ],
        },
      ],
    },
    {
      id: "glow",
      title: "The glow below",
      steps: [
        {
          id: "glow",
          type: "play",
          title: "Four soft pairs",
          text: "Two keys together, held for a long time.",
          tips: [
            { about: "hands", text: "Ring finger and index, for all four pairs." },
            { about: "move", text: "One step up, back again, then one step down." },
          ],
          notes: { lh: "Db=F4+Ab4:4.5 | Adim7=Gb4+A4:4.5 | Bbm7=F4+Ab4:4.5 | Ab7=Eb4+Gb4:4.5" },
          hands: "left",
        },
        {
          id: "moon-both",
          type: "play",
          title: "The left hand starts",
          text: "Left hand first. The moon appears just after it.",
          tips: [
            { about: "move", text: "Find the left pair and the high A♭ before you play." },
            { about: "listen", text: "Keep the left hand softer than the tune." },
          ],
          phrases: ["moon"],
          hands: "both",
        },
        {
          id: "ripple-both",
          type: "play",
          title: "Ripple, both hands",
          text: "Press each pair, then play the tune over it.",
          tips: [{ about: "rhythm", text: "The left hand moves only once, halfway through." }],
          phrases: ["ripple"],
          hands: "both",
        },
        {
          id: "first-both",
          type: "play",
          title: "First half, both hands",
          text: "Four pairs below, the whole first half above.",
          tips: [{ about: "practice", text: "Look at the next pair while the long note rings." }],
          phrases: ["moon", "ripple"],
          hands: "both",
        },
        {
          id: "glow-check",
          type: "choose",
          title: "Halfway there",
          text: "Practise again, or learn the second half.",
          choices: [
            { label: "The second half", goTo: "rock" },
            { label: "Four soft pairs", detail: "Left hand", goTo: "glow", again: true },
            { label: "Ripple", detail: "Both hands", goTo: "ripple-both", again: true },
          ],
        },
      ],
    },
    {
      id: "water",
      title: "Down to the water",
      steps: [
        {
          id: "rock",
          type: "play",
          title: "It starts to rock",
          text: "Keep coming back to the same key, like a small wave.",
          tips: [
            { about: "hands", text: "Middle on B♭, ring C, pinky E♭, index A♭." },
            { about: "rhythm", text: "Eight even notes, no hurry." },
          ],
          phrases: ["rock"],
          hands: "right",
        },
        {
          id: "sink",
          type: "play",
          title: "It sinks",
          text: "Up one, back, then rest on the white key below.",
          tips: [
            { about: "hands", text: "Index on G♭, middle on A♭, thumb on F." },
            { about: "rhythm", text: "Two quick notes, then two long ones." },
          ],
          phrases: ["sink"],
          hands: "right",
        },
        {
          id: "rock-low",
          type: "play",
          title: "The same wave, lower",
          text: "Rock around F this time.",
          tips: [
            { about: "hands", text: "Middle on F, ring G♭, pinky B♭, index E♭." },
            { about: "move", text: "Swap thumb for middle finger on F before you start." },
          ],
          phrases: ["rock-low"],
          hands: "right",
        },
        {
          id: "settle",
          type: "play",
          title: "It settles",
          text: "The same sinking shape, ending on middle C.",
          tips: [
            { about: "hands", text: "Index on D♭, middle on E♭, thumb on C." },
            { about: "listen", text: "Get softer with every note." },
          ],
          phrases: ["settle"],
          hands: "right",
        },
        {
          id: "second-tune",
          type: "play",
          title: "The second half",
          text: "Rock, sink, then the same again lower.",
          tips: [{ about: "move", text: "Slide your index finger down to sink." }],
          phrases: ["rock", "sink", "rock-low", "settle"],
          hands: "right",
        },
        {
          id: "second-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "chords-one" },
            { label: "The first wave", goTo: "rock", again: true },
            { label: "The lower wave", goTo: "rock-low", again: true },
            { label: "The first half", detail: "From the start", goTo: "first-tune", again: true },
          ],
        },
      ],
    },
    {
      id: "depth",
      title: "Deep water",
      steps: [
        {
          id: "chords-one",
          type: "play",
          title: "Three keys at a time",
          text: "Hold the top two keys. Only your pinky moves.",
          tips: [
            { about: "hands", text: "Pinky D♭, middle E♭, index G♭. Then pinky to C." },
            { about: "listen", text: "All three keys should sound together." },
          ],
          notes: { lh: "Ebm7=Db4+Eb4+Gb4:3 Ab7=C4+Eb4+Gb4:1.5" },
          hands: "left",
        },
        {
          id: "chords-two",
          type: "play",
          title: "The next pair",
          text: "This time your index finger stays on E♭.",
          tips: [
            { about: "hands", text: "Pinky B♭, middle D♭, index E♭." },
            { about: "move", text: "Pinky and middle both slide down one key." },
          ],
          notes: { lh: "Ebm7=Bb3+Db4+Eb4:3 F7=A3+C4+Eb4:1.5" },
          hands: "left",
        },
        {
          id: "chords-three",
          type: "play",
          title: "Only the pinky again",
          text: "Hold the top two keys and drop your pinky.",
          tips: [{ about: "hands", text: "Pinky A♭, middle B♭, index D♭. Then pinky to G♭." }],
          notes: { lh: "Bbm7=Ab3+Bb3+Db4:3 Ebm7=Gb3+Bb3+Db4:1.5" },
          hands: "left",
        },
        {
          id: "chords-four",
          type: "play",
          title: "The way home",
          text: "Three chords, each one a little lower.",
          tips: [
            { about: "hands", text: "Pinky F, middle A♭, index B♭ to begin." },
            { about: "listen", text: "The last chord is home. Let it ring." },
          ],
          notes: { lh: "Bbm7=F3+Ab3+Bb3:3 Ab7=Eb3+Gb3+Ab3:1.5 | Db=Db3+F3+Ab3:1.5" },
          hands: "left",
        },
      ],
    },
    {
      id: "together",
      title: "Moonlight on water",
      steps: [
        {
          id: "wave-both",
          type: "play",
          title: "The first wave",
          text: "Chord first, then the tune rocks above it.",
          tips: [
            { about: "rhythm", text: "The second chord lands on the low A♭." },
            { about: "practice", text: "Play it three times slowly before you go on." },
          ],
          phrases: ["rock", "sink"],
          hands: "both",
        },
        {
          id: "low-both",
          type: "play",
          title: "The lower wave",
          text: "The same again, down to the last chord.",
          tips: [
            { about: "move", text: "Your hands sit close. Keep the left one low." },
            { about: "listen", text: "The left hand finishes alone." },
          ],
          phrases: ["rock-low", "settle"],
          hands: "both",
        },
        {
          id: "last-check",
          type: "choose",
          title: "Nearly there",
          text: "Practise again, or play it all.",
          choices: [
            { label: "Play it all", goTo: "all" },
            { label: "The way home", detail: "Left hand", goTo: "chords-four", again: true },
            { label: "The first wave", detail: "Both hands", goTo: "wave-both", again: true },
            { label: "First half", detail: "Both hands", goTo: "first-both", again: true },
          ],
        },
        {
          id: "all",
          type: "play",
          title: "Clair de Lune",
          text: "The whole opening, both hands.",
          tips: [{ about: "listen", text: "Never rush the long notes. The quiet is part of it." }],
          phrases: ["moon", "ripple", "rock", "sink", "rock-low", "settle"],
          hands: "both",
        },
      ],
    },
  ],
}

const PHRASE_FINGERS: PhraseFingers = {
  moon: { rh: [5, 4, 3, 4, 3] },
  ripple: { rh: [2, 3, 2, 4, 2, 1, 2, 1] },
  rock: { rh: [3, 4, 3, 5, 3, 2, 3, 2] },
  sink: { rh: [2, 3, 2, 1] },
  "rock-low": { rh: [3, 4, 3, 5, 3, 2, 3, 2] },
  settle: { rh: [2, 3, 2, 1] },
}

const PAIRS = ["F4 Ab4", "Gb4 A4", "Eb4 Gb4"]
const CHORDS = [
  "Db4 Eb4 Gb4",
  "C4 Eb4 Gb4",
  "Bb3 Db4 Eb4",
  "A3 C4 Eb4",
  "Ab3 Bb3 Db4",
  "Gb3 Bb3 Db4",
  "F3 Ab3 Bb3",
  "Eb3 Gb3 Ab3",
  "Db3 F3 Ab3",
]

const handPosition: HandPosition = {
  rh: { C5: 1, Db5: 2, Eb5: 3, F5: 4, Ab5: 5 },
  chords: Object.fromEntries([
    ...PAIRS.map((keys): [string, Finger[]] => [keys, [4, 2]]),
    ...CHORDS.map((keys): [string, Finger[]] => [keys, [5, 3, 2]]),
  ]),
}

export const clairDeLune: Lesson = {
  ...fingeredByPhrase(compileLesson("clair-de-lune", clairDeLuneDraft), clairDeLuneDraft, PHRASE_FINGERS),
  handPosition,
}
