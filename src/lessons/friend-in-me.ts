import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingeredByPhrase, type PhraseFingers } from "./fingered"
import type { Finger, Lesson } from "./types"

const LEFT = {
  hello: "C3+G3:4 | ~:4",
  lean: "F3+A3:2 F#3+A3:2 | G3+C4:4",
  slow: "F3+A3:2 E3+G3:2 | E3+G#3:2 A2+E3:1.5",
  stay: "R:0.5 | F3+A3:2 E3+G3:2 | E3+G#3:2 A2+E3:2",
  tumble: "F3+A3:2 E3+G3:2 | E3+G#3:2 A2+E3:1.5",
  promise: "R:0.5 | D3+F#3:2 G2+F3:2 | C3+G3:2 A2+G3:1",
  ending: "R:1 | D3+F#3:2 G2+F3:2 | C3+G3:4",
}

const wholeTune = ["hello", "lean", "slow", "stay", "tumble", "promise", "ending"]

export const friendInMeDraft: Draft = {
  title: "You've Got a Friend in Me",
  subtitle: "From Toy Story",
  composer: "Randy Newman",
  key: "C major",
  time: "4/4",
  tempo: 112,
  level: "early",
  story: "An old friend leans on the piano and hums. Relaxed, a bit wobbly, and always there.",
  scene: "toys",
  source:
    "The first verse, moved to C major. The notes match three transcriptions, and the rhythm matches two. The left hand is our own: two notes for each chord. The words are not included.",
  phrases: {
    hello: { rh: "E4:0.5 G4:1 E4:0.5 A4:1 G4:0.5 E4:0.5 | ~:4", lh: LEFT.hello },
    lean: { rh: "R:0.5 A4:0.5 C5:0.5 A4:0.5 C5:1 A4:0.5 G4:0.5 | ~:4", lh: LEFT.lean },
    slow: { rh: "R:0.5 A4:0.5 F4:0.5 G4:1 C4:1.5 | R:0.5 B4:0.5 B4:0.5 C5:1 A4:0.5 G4:0.5", lh: LEFT.slow },
    stay: { rh: "C5:0.5 | ~:0.5 A4:0.5 G4:0.5 A4:1 E4:0.5 C4:0.5 E4:0.5 | ~:0.5 E4:1 E4:2.5", lh: LEFT.stay },
    tumble: { rh: "R:0.5 A4:0.5 B4:0.5 D5:0.5 C5:0.5 G4:0.5 E4:0.5 C4:0.5 | D#4:0.5 E4:1 C4:1 A4:1", lh: LEFT.tumble },
    promise: { rh: "C5:0.5 | ~:1 A4:0.5 G4:0.5 E4:0.5 C4:1 E4:0.5 | ~:3", lh: LEFT.promise },
    ending: { rh: "C5:0.5 C5:0.5 | ~:1 A4:0.5 G4:0.5 C5:1 A4:0.5 A4:0.5 | ~:0.5 E4:3.5", lh: LEFT.ending },
  },
  chapters: [
    {
      id: "hello",
      title: "An old friend",
      steps: [
        {
          id: "place",
          type: "show",
          title: "Where your hand rests",
          text: "Put your right thumb on middle C.",
          tips: [
            { about: "hands", text: "Middle on E, ring on G, pinky on A." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["C4", "E4", "G4", "A4"],
        },
        {
          id: "hello",
          type: "play",
          title: "The hello",
          text: "Six relaxed notes, then a long wait.",
          tips: [
            { about: "hands", text: "Middle E, ring G, pinky A." },
            { about: "rhythm", text: "Short, long, short, long, then two more." },
          ],
          phrases: ["hello"],
          hands: "right",
        },
        {
          id: "lean",
          type: "play",
          title: "Leaning in",
          text: "Wait half a beat, then rock between two keys.",
          tips: [{ about: "move", text: "Slide up: thumb on G, index on A, ring on C." }],
          phrases: ["lean"],
          hands: "right",
        },
        {
          id: "slow",
          type: "play",
          title: "A bit wobbly",
          text: "Two small groups with a gap in the middle.",
          tips: [
            { about: "hands", text: "Pinky, middle, ring, thumb for the first four." },
            { about: "move", text: "In the gap, move up: middle finger on B." },
          ],
          phrases: ["slow"],
          hands: "right",
        },
        {
          id: "stay",
          type: "play",
          title: "Still here",
          text: "Start high and walk down to middle C.",
          tips: [
            { about: "hands", text: "Pinky on high C. Your thumb ends up on middle C." },
            { about: "rhythm", text: "The first note comes just before the bar." },
          ],
          phrases: ["stay"],
          hands: "right",
        },
        {
          id: "first-tune",
          type: "play",
          title: "The first half",
          text: "All four lines without stopping.",
          tips: [{ about: "listen", text: "Play it like you're humming, not performing." }],
          phrases: ["hello", "lean", "slow", "stay"],
          hands: "right",
        },
        {
          id: "first-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise a line again, or move on.",
          choices: [
            { label: "The second half", goTo: "tumble" },
            { label: "A bit wobbly", goTo: "slow", again: true },
            { label: "Still here", goTo: "stay", again: true },
          ],
        },
      ],
    },
    {
      id: "promise",
      title: "The promise",
      steps: [
        {
          id: "tumble",
          type: "play",
          title: "The tumble",
          text: "Three notes up, tumble down, then bounce back up.",
          tips: [
            { about: "hands", text: "Index, middle, pinky, then down to your thumb." },
            { about: "move", text: "Index slips onto the black key, D♯." },
          ],
          phrases: ["tumble"],
          hands: "right",
        },
        {
          id: "promise",
          type: "play",
          title: "The promise",
          text: "One high note, then four steps down and one up.",
          tips: [{ about: "hands", text: "Pinky, ring, middle, index, thumb, index." }],
          phrases: ["promise"],
          hands: "right",
        },
        {
          id: "ending",
          type: "play",
          title: "One more time",
          text: "Two high notes, down, up again, and rest on E.",
          tips: [{ about: "hands", text: "Pinky on C, ring A, middle G. Index for the E." }],
          phrases: ["ending"],
          hands: "right",
        },
        {
          id: "tune",
          type: "play",
          title: "The whole tune",
          text: "The whole verse, right hand alone.",
          tips: [{ about: "practice", text: "Slow down before the tumble, then let it roll." }],
          phrases: wholeTune,
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "hello-left" },
            { label: "The tumble", goTo: "tumble", again: true },
            { label: "One more time", goTo: "ending", again: true },
          ],
        },
      ],
    },
    {
      id: "together",
      title: "Side by side",
      steps: [
        {
          id: "hello-left",
          type: "play",
          title: "One easy pair",
          text: "Left hand on the C below middle C, and the G above it.",
          tips: [
            { about: "hands", text: "Pinky on C, thumb on G." },
            { about: "rhythm", text: "Hold for eight beats." },
          ],
          notes: { lh: LEFT.hello },
          hands: "left",
        },
        {
          id: "lean-left",
          type: "play",
          title: "The climb",
          text: "Your lower finger climbs three keys, one at a time.",
          tips: [{ about: "hands", text: "Middle on F, F♯, then G. Thumb on A, A, then C." }],
          notes: { lh: LEFT.lean },
          hands: "left",
        },
        {
          id: "hello-both",
          type: "play",
          title: "The first lines, both hands",
          text: "The hello, then leaning in.",
          tips: [{ about: "listen", text: "Keep the left hand low and soft." }],
          phrases: ["hello", "lean"],
          hands: "both",
        },
        {
          id: "slow-left",
          type: "play",
          title: "The walk down",
          text: "Two keys at a time, stepping down.",
          tips: [
            { about: "hands", text: "Middle and thumb. Pinky and thumb for the last." },
            { about: "move", text: "From E and G, only your thumb moves: up to G♯." },
          ],
          notes: { lh: LEFT.slow },
          hands: "left",
        },
        {
          id: "slow-both",
          type: "play",
          title: "The wobble, both hands",
          text: "The left hand plays on beats one and three.",
          tips: [{ about: "rhythm", text: "Left hand first. The tune comes in just after." }],
          phrases: ["slow"],
          hands: "both",
        },
        {
          id: "stay-both",
          type: "play",
          title: "Still here, both hands",
          text: "The same four pairs under the next line.",
          tips: [{ about: "practice", text: "Say one, two, three, four as you play." }],
          phrases: ["stay"],
          hands: "both",
        },
        {
          id: "half-check",
          type: "choose",
          title: "Halfway there",
          text: "Practise again, or learn the last lines.",
          choices: [
            { label: "The last lines", goTo: "tumble-both" },
            { label: "The walk down", detail: "Left hand", goTo: "slow-left", again: true },
            { label: "The first lines", detail: "Both hands", goTo: "hello-both", again: true },
          ],
        },
      ],
    },
    {
      id: "always",
      title: "Always there",
      steps: [
        {
          id: "tumble-both",
          type: "play",
          title: "The tumble, both hands",
          text: "The walk down again, under the tumble.",
          tips: [{ about: "practice", text: "Your left hand knows this. Watch the right." }],
          phrases: ["tumble"],
          hands: "both",
        },
        {
          id: "promise-left",
          type: "play",
          title: "Round the corner",
          text: "Four new pairs that lead you home and out again.",
          tips: [
            { about: "hands", text: "Middle D, thumb F♯. Then pinky and thumb." },
            { about: "move", text: "Pinky goes G, C, A. Thumb goes F, G, G." },
          ],
          notes: { lh: LEFT.promise },
          hands: "left",
        },
        {
          id: "promise-both",
          type: "play",
          title: "The promise, both hands",
          text: "The left hand starts just after the first high note.",
          tips: [{ about: "rhythm", text: "Left hand on beats one and three." }],
          phrases: ["promise"],
          hands: "both",
        },
        {
          id: "ending-both",
          type: "play",
          title: "The last line, both hands",
          text: "The same corner, but this time it stays home.",
          tips: [{ about: "listen", text: "Let the last pair ring." }],
          phrases: ["ending"],
          hands: "both",
        },
        {
          id: "last-check",
          type: "choose",
          title: "Nearly there",
          text: "Practise again, or play it all.",
          choices: [
            { label: "Play it all", goTo: "all" },
            { label: "The tumble", detail: "Both hands", goTo: "tumble-both", again: true },
            { label: "The promise", detail: "Both hands", goTo: "promise-both", again: true },
          ],
        },
        {
          id: "all",
          type: "play",
          title: "The whole verse",
          text: "Both hands, start to finish.",
          tips: [{ about: "listen", text: "Warm and easy, for someone you like." }],
          phrases: wholeTune,
          hands: "both",
        },
      ],
    },
  ],
}

const WIDE: Finger[] = [5, 1]
const CLOSE: Finger[] = [3, 1]

const LEFT_FINGERS = {
  hello: [WIDE],
  lean: [CLOSE, CLOSE, CLOSE],
  slow: [CLOSE, CLOSE, CLOSE, WIDE],
  stay: [CLOSE, CLOSE, CLOSE, WIDE],
  tumble: [CLOSE, CLOSE, CLOSE, WIDE],
  promise: [CLOSE, WIDE, WIDE, WIDE],
  ending: [CLOSE, WIDE, WIDE],
} satisfies Record<string, (Finger | Finger[])[]>

const FINGERS: PhraseFingers = {
  hello: { rh: [3, 4, 3, 5, 4, 3], lh: LEFT_FINGERS.hello },
  lean: { rh: [2, 4, 2, 4, 2, 1], lh: LEFT_FINGERS.lean },
  slow: { rh: [5, 3, 4, 1, 3, 3, 4, 2, 1], lh: LEFT_FINGERS.slow },
  stay: { rh: [5, 4, 3, 4, 2, 1, 2, 2, 2], lh: LEFT_FINGERS.stay },
  tumble: { rh: [2, 3, 5, 4, 3, 2, 1, 2, 3, 1, 4], lh: LEFT_FINGERS.tumble },
  promise: { rh: [5, 4, 3, 2, 1, 2], lh: LEFT_FINGERS.promise },
  ending: { rh: [5, 5, 4, 3, 5, 4, 4, 2], lh: LEFT_FINGERS.ending },
  ...Object.fromEntries(Object.entries(LEFT_FINGERS).map(([id, lh]) => [`${id}-left`, { lh }])),
}

export const friendInMe: Lesson = {
  ...fingeredByPhrase(compileLesson("friend-in-me", friendInMeDraft), friendInMeDraft, FINGERS),
  handPosition: { rh: { C4: 1, E4: 3, G4: 4, A4: 5 } },
}
