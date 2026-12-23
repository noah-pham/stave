import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, Lesson } from "./types"

const OPEN_LEFT = "F3+C4:4 | D3+A3:4"
const STILL_LEFT = "Bb2+G3:3 A2+F3:1 | G2+F3:2 C3+E3:2"
const HOME_LEFT = "Bb2+F3:2 C3+Bb3:2 | F3+A3:4"
const HIGH_LEFT = "D3+Bb3:3 C3+A3:1 | Bb2+Bb3:2 D3+A3:2"
const FALL_LEFT = "A2+F3:1 A2+E3:1 Bb2+Bb3:1 Bb2+A3:1 | C3+G3:4"

const wholeTune = ["open", "still", "open", "home", "high", "fall", "open", "home"]

export const inTheBleakMidwinterDraft: Draft = {
  title: "In the Bleak Midwinter",
  subtitle: "One whole verse",
  composer: "Gustav Holst",
  key: "F major",
  time: "4/4",
  tempo: 76,
  level: "early",
  story:
    "A candle in the window and deep snow outside. The tune barely moves, climbs once, then comes back to the warm room.",
  scene: "candle",
  source:
    "Holst's tune Cranham, 1906, public domain, all 16 bars of the first verse. Checked against three transcriptions of the hymn. The left hand takes two notes from the lower voices for each chord, two of them an octave down, without the passing notes.",
  phrases: {
    open: { rh: "A4:1.5 Bb4:0.5 C5:1 A4:1 | G4:2 F4:1 R:1", lh: OPEN_LEFT },
    still: { rh: "G4:1.5 A4:0.5 G4:1 D4:1 | G4:3 R:1", lh: STILL_LEFT },
    home: { rh: "G4:1 A4:1 G4:1.5 F4:0.5 | F4:3 R:1", lh: HOME_LEFT },
    high: { rh: "Bb4:1.5 A4:0.5 Bb4:1 C5:1 | D5:1 D5:1 A4:1 R:1", lh: HIGH_LEFT },
    fall: { rh: "C5:1 A4:1 G4:1 F4:1 | E4:3 R:1", lh: FALL_LEFT },
  },
  chapters: [
    {
      id: "window",
      title: "At the window",
      steps: [
        {
          id: "place",
          type: "show",
          title: "Five keys in a row",
          text: "Find the F just above middle C and put your right thumb there.",
          tips: [
            { about: "hands", text: "One finger per key: G, A, B♭, then C." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["F4", "G4", "A4", "Bb4", "C5"],
        },
        {
          id: "open",
          type: "play",
          title: "The opening line",
          text: "Up two keys, back again, then two quiet steps down.",
          tips: [
            { about: "hands", text: "Middle, ring, pinky, middle. Index, thumb." },
            { about: "rhythm", text: "Lean on the first note. The second is short." },
          ],
          phrases: ["open"],
          hands: "right",
        },
        {
          id: "still",
          type: "play",
          title: "Everything is still",
          text: "It hardly moves. One low note, then it waits.",
          tips: [
            { about: "hands", text: "Index on G, middle on A." },
            { about: "move", text: "Stretch your thumb down to D, then come back." },
          ],
          phrases: ["still"],
          hands: "right",
        },
        {
          id: "home",
          type: "play",
          title: "Coming home",
          text: "A small turn that lands softly on F.",
          tips: [
            { about: "hands", text: "Index, middle, index, thumb, thumb." },
            { about: "rhythm", text: "The first F is short. Hold the second one." },
          ],
          phrases: ["home"],
          hands: "right",
        },
        {
          id: "first-tune",
          type: "play",
          title: "The first half",
          text: "Opening line, stillness, opening line, home.",
          tips: [{ about: "listen", text: "Leave the gaps empty. The silence is the snow." }],
          phrases: ["open", "still", "open", "home"],
          hands: "right",
        },
        {
          id: "first-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise a line again, or move on.",
          choices: [
            { label: "The climb", goTo: "high" },
            { label: "Everything is still", goTo: "still", again: true },
            { label: "Coming home", goTo: "home", again: true },
          ],
        },
      ],
    },
    {
      id: "climb",
      title: "Out in the cold",
      steps: [
        {
          id: "high",
          type: "play",
          title: "The climb",
          text: "The only time it reaches up. Let it grow a little.",
          tips: [
            { about: "move", text: "Slide up first: thumb on A, index on B♭." },
            { about: "hands", text: "Middle on C and ring on D. Thumb on the last A." },
          ],
          phrases: ["high"],
          hands: "right",
        },
        {
          id: "fall",
          type: "play",
          title: "The fall",
          text: "Five notes down, and wait on the last one.",
          tips: [
            { about: "hands", text: "Pinky, ring, middle, index, thumb." },
            { about: "listen", text: "The last note feels unfinished. That's right." },
          ],
          phrases: ["fall"],
          hands: "right",
        },
        {
          id: "tune",
          type: "play",
          title: "The whole tune",
          text: "All of it, right hand alone.",
          tips: [{ about: "practice", text: "Breathe in at every gap, as if you were singing." }],
          phrases: wholeTune,
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "open-left" },
            { label: "The climb", goTo: "high", again: true },
            { label: "The fall", goTo: "fall", again: true },
          ],
        },
      ],
    },
    {
      id: "fire",
      title: "Light the fire",
      steps: [
        {
          id: "open-left",
          type: "play",
          title: "Two wide pairs",
          text: "Left hand, starting on the F below middle C. Hold each pair.",
          tips: [
            { about: "hands", text: "Pinky F, thumb C. Then pinky D, thumb A." },
            { about: "rhythm", text: "Count four for each pair." },
          ],
          notes: { lh: OPEN_LEFT },
          hands: "left",
        },
        {
          id: "still-left",
          type: "play",
          title: "Pairs that sink",
          text: "Step down twice, then squeeze in for the last pair.",
          tips: [
            { about: "hands", text: "Pinky and thumb, three times." },
            { about: "move", text: "Then middle finger on C and thumb on E." },
          ],
          notes: { lh: STILL_LEFT },
          hands: "left",
        },
        {
          id: "home-left",
          type: "play",
          title: "Pairs that come home",
          text: "Wide, wider, then close together.",
          tips: [
            { about: "hands", text: "Pinky and thumb on B♭ and F, then on C and B♭." },
            { about: "move", text: "Then middle finger on F and thumb on A." },
          ],
          notes: { lh: HOME_LEFT },
          hands: "left",
        },
        {
          id: "first-both",
          type: "play",
          title: "First lines, both hands",
          text: "The opening line, then the stillness.",
          tips: [{ about: "listen", text: "Press both left keys gently, at the same moment." }],
          phrases: ["open", "still"],
          hands: "both",
        },
        {
          id: "home-both",
          type: "play",
          title: "Home, both hands",
          text: "The opening line again, then home.",
          tips: [{ about: "practice", text: "Find the next left pair while the tune rests." }],
          phrases: ["open", "home"],
          hands: "both",
        },
        {
          id: "both-check",
          type: "choose",
          title: "Halfway there",
          text: "Practise again, or learn the last two lines.",
          choices: [
            { label: "The last two lines", goTo: "high-left" },
            { label: "Pairs that sink", detail: "Left hand", goTo: "still-left", again: true },
            { label: "Home", detail: "Both hands", goTo: "home-both", again: true },
          ],
        },
      ],
    },
    {
      id: "warm",
      title: "The warm room",
      steps: [
        {
          id: "high-left",
          type: "play",
          title: "Under the climb",
          text: "Your pinky steps down while the tune goes up.",
          tips: [
            { about: "hands", text: "Pinky and thumb for every pair." },
            { about: "move", text: "The third pair is widest: two B♭ keys." },
          ],
          notes: { lh: HIGH_LEFT },
          hands: "left",
        },
        {
          id: "fall-left",
          type: "play",
          title: "Under the fall",
          text: "One pair on every beat, then a long one.",
          tips: [
            { about: "hands", text: "Pinky on A twice, on B♭ twice, then on C." },
            { about: "move", text: "Your thumb plays F and E, then B♭, A and G." },
          ],
          notes: { lh: FALL_LEFT },
          hands: "left",
        },
        {
          id: "high-both",
          type: "play",
          title: "The climb, both hands",
          text: "The hands move apart, then back together.",
          tips: [{ about: "listen", text: "This is the loudest moment, but still gentle." }],
          phrases: ["high"],
          hands: "both",
        },
        {
          id: "fall-both",
          type: "play",
          title: "The fall, both hands",
          text: "Four slow beats, both hands together, then wait.",
          tips: [{ about: "practice", text: "Stop on each beat until both hands are sure." }],
          phrases: ["fall"],
          hands: "both",
        },
        {
          id: "last-check",
          type: "choose",
          title: "Nearly there",
          text: "Practise again, or play it all.",
          choices: [
            { label: "Play it all", goTo: "all" },
            { label: "The climb", detail: "Both hands", goTo: "high-both", again: true },
            { label: "The fall", detail: "Both hands", goTo: "fall-both", again: true },
          ],
        },
        {
          id: "all",
          type: "play",
          title: "In the Bleak Midwinter",
          text: "The whole verse, both hands.",
          tips: [{ about: "listen", text: "Quiet, plain and slow. It needs nothing more." }],
          phrases: wholeTune,
          hands: "both",
        },
      ],
    },
  ],
}

const WIDE: Finger[] = [5, 1]
const CLOSE: Finger[] = [3, 1]

const LEFT = {
  open: [WIDE, WIDE],
  still: [WIDE, WIDE, WIDE, CLOSE],
  home: [WIDE, WIDE, CLOSE],
  high: [WIDE, WIDE, WIDE, WIDE],
  fall: [WIDE, WIDE, WIDE, WIDE, WIDE],
}

const FINGERS: PhraseFingers = {
  open: { rh: [3, 4, 5, 3, 2, 1], lh: LEFT.open },
  still: { rh: [2, 3, 2, 1, 2], lh: LEFT.still },
  home: { rh: [2, 3, 2, 1, 1], lh: LEFT.home },
  high: { rh: [2, 1, 2, 3, 4, 4, 1], lh: LEFT.high },
  fall: { rh: [5, 4, 3, 2, 1], lh: LEFT.fall },
  ...Object.fromEntries(Object.entries(LEFT).map(([id, lh]) => [`${id}-left`, { lh }])),
}

export const inTheBleakMidwinter: Lesson = {
  ...fingeredByPhrase(
    compileLesson("in-the-bleak-midwinter", inTheBleakMidwinterDraft),
    inTheBleakMidwinterDraft,
    FINGERS,
  ),
  handPosition: { rh: { F4: 1, G4: 2, A4: 3, Bb4: 4, C5: 5 } },
}
