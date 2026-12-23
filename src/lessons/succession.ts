import { fingered } from "./fingered"
import type { Lesson, Moment } from "./types"

const Cm = ["C3", "Eb3", "G3"]
const Ab = ["Ab2", "C3", "Eb3"]
const Fm6 = ["F2", "Ab2", "C3", "D3"]
const G = ["G2", "B2", "D3"]
const G1 = ["B2", "D3", "G3"]

const rh = (note: string, beats = 0.25, hint?: string): Moment => ({ rh: [note], beats, hint })

const part1a: Moment[] = fingered(
  [3, 2, 3, 4, 3],
  [rh("C5", 1.25, "start"), rh("B4", 0.125, "quick"), rh("C5", 0.125), rh("D5"), rh("C5")],
)
const part1b: Moment[] = fingered(
  [4, 3, 1, 2, 3, 2],
  [rh("Bb4"), rh("Ab4"), rh("F#4"), rh("G4"), rh("Ab4"), rh("G4", 0.75)],
)
const part2a: Moment[] = fingered(
  [5, 4, 3, 2, 1, 3, 1],
  [rh("G5", 0.25, "jump up"), rh("F5"), rh("Eb5"), rh("Db5"), rh("D5"), rh("Eb5"), rh("D5")],
)
const part2b: Moment[] = fingered(
  [5, 4, 3, 2, 1, 3, 2, 1],
  [rh("D6", 0.25, "jump up"), rh("C6"), rh("B5"), rh("Ab5"), rh("G5"), rh("F5"), rh("Eb5"), rh("D5", 0.75)],
)

function withChord(moments: Moment[], lh: string[], chord: string): Moment[] {
  return moments.map((m, i) => (i === 0 ? { ...m, lh, chord } : m))
}
function octaveUp(moments: Moment[]): Moment[] {
  return moments.map((m) => ({
    ...m,
    rh: m.rh?.map((n) => n.replace(/(-?\d)$/, (o) => String(Number(o) + 1))),
  }))
}
const chordHits = (pairs: [string[], string][], beats = 2): Moment[] =>
  pairs.map(([lh, chord]) => ({ lh, chord, beats }))

const part1Together: Moment[] = [
  ...withChord(part1a.slice(0, 3), Cm, "Cm"),
  ...withChord(part1a.slice(3), Ab, "A♭"),
  ...part1b,
]
const part2Together: Moment[] = [...withChord(part2a, Fm6, "Fm6"), ...withChord(part2b, G, "G")]

export const succession: Lesson = {
  id: "succession",
  title: "Succession",
  subtitle: "Main Title Theme",
  composer: "Nicholas Britell",
  key: "C minor",
  tempo: 70,
  cover: {
    src: "/lessons/succession-640.webp",
    srcSet: "/lessons/succession-640.webp 640w, /lessons/succession-1200.webp 1200w",
    width: 1200,
    height: 675,
  },
  level: "First lesson · no experience needed",
  minutes: 25,
  method: "Right hand an octave lower, melody in two small parts, left hand as block chords, then hands together.",
  handPosition: {
    chords: Object.fromEntries([
      [Cm.join(" "), [5, 3, 1]],
      [Ab.join(" "), [5, 3, 1]],
      [Fm6.join(" "), [5, 4, 3, 1]],
      [G.join(" "), [5, 3, 1]],
      [G1.join(" "), [5, 3, 1]],
    ]),
  },
  chapters: [
    {
      id: "start",
      title: "Before we start",
      steps: [
        {
          id: "welcome",
          kind: "explain",
          title: "One step at a time",
          body: "Tap any key to hear it. No sound on iPhone? Turn off silent mode.",
          tips: [
            { about: "hands", text: "Sit facing middle C, forearms level with the keys." },
            { about: "listen", text: "Stand your phone sideways on the music stand." },
          ],
          range: ["C3", "C6"],
        },
        {
          id: "middle-c",
          kind: "explain",
          title: "Find middle C",
          body: "The white key just left of 2 black keys is a C. The one nearest the middle is middle C.",
          tips: [{ about: "hands", text: "Look for the pairs of black keys. Every C sits just left of a pair." }],
          focus: { rh: ["C4"] },
          focusLabels: { C4: "C" },
          range: ["C3", "C6"],
        },
        {
          id: "home-c",
          kind: "explain",
          title: "Our starting note",
          body: "Count 7 white keys up from middle C. This C starts the tune.",
          tips: [{ about: "hands", text: "Curve your fingers like you're holding a small ball. Play with the tips." }],
          focus: { rh: ["C5"] },
          range: ["C3", "C6"],
        },
        {
          id: "black-keys",
          kind: "explain",
          title: "Black keys",
          body: "Flat ♭ is the black key just left of a note. Sharp ♯ is just right.",
          tips: [{ about: "hands", text: "Black keys sit further back, so reach in a little for them." }],
          focus: { rh: ["Eb4", "F#4", "Ab4", "Bb4"] },
          range: ["C4", "C5"],
        },
        {
          id: "octave-lower",
          kind: "explain",
          title: "Start an octave lower",
          body: "It's easier to reach. We move it up at the end.",
          tips: [{ about: "move", text: "Your fingers stay the same. The whole hand just slides 7 white keys." }],
          focus: { rh: ["C5", "C6"] },
          focusLabels: { C5: "we play", C6: "original" },
          range: ["C4", "D6"],
        },
      ],
    },
    {
      id: "p1-rh",
      title: "Part 1 · Right hand",
      steps: [
        {
          id: "p1a",
          kind: "sequence",
          title: "The hook",
          body: "Play the lit key, then tap Next.",
          tips: [
            { about: "hands", text: "Index on B, middle on C, ring on D. Your hand doesn't move." },
            { about: "rhythm", text: "Hold the first C long. B C is a quick flick, then D C even." },
          ],
          sequence: part1a,
        },
        {
          id: "p1b",
          kind: "sequence",
          title: "Walk down",
          body: "The tune steps down and lands on G.",
          tips: [
            { about: "hands", text: "Thumb on F♯, index on G, middle on A♭, ring on B♭." },
            { about: "rhythm", text: "Even steps, like walking. Let the last G ring." },
          ],
          sequence: part1b,
        },
        {
          id: "p1-rh-join",
          kind: "sequence",
          title: "All of part 1",
          body: "The hook, then the walk down. Any speed is fine.",
          tips: [
            { about: "move", text: "After the hook, slide your hand a little left." },
            { about: "rhythm", text: "Slow and even beats fast and messy." },
          ],
          sequence: [...part1a, ...part1b],
        },
        {
          id: "p1-rh-check",
          kind: "choose",
          title: "How did that feel?",
          body: "Practise the shaky bit, or move on.",
          tips: [{ about: "practice", text: "Three slow tries at the hard bit beat one run of everything." }],
          choices: [
            { label: "Add the left hand", goTo: "chord-intro" },
            { label: "The hook", detail: "C · B C D C", goTo: "p1a", again: true },
            { label: "The walk down", detail: "B♭ A♭ F♯ G A♭ G", goTo: "p1b", again: true },
          ],
        },
      ],
    },
    {
      id: "p1-lh",
      title: "Part 1 · Left hand",
      steps: [
        {
          id: "chord-intro",
          kind: "explain",
          title: "Block chords",
          body: "A few keys pressed together and held, with your left hand.",
          tips: [{ about: "hands", text: "Press all the keys at the same moment, like one note." }],
          focus: { lh: Cm },
          range: ["F2", "C4"],
        },
        {
          id: "chord-cm",
          kind: "explain",
          title: "C minor",
          body: "Pinky on C, middle finger on E♭, thumb on G.",
          tips: [
            { about: "hands", text: "Keep your fingers curved and press from the wrist." },
            { about: "listen", text: "Dark and serious. That's the mood of the show." },
          ],
          focus: { lh: Cm },
          range: ["F2", "C4"],
        },
        {
          id: "chord-ab",
          kind: "explain",
          title: "A♭ major",
          body: "Pinky on A♭, middle finger on C, thumb on E♭.",
          tips: [{ about: "move", text: "Same hand shape as C minor, just slid down a little." }],
          focus: { lh: Ab },
          range: ["F2", "C4"],
        },
        {
          id: "p1-lh-drill",
          kind: "sequence",
          title: "Switch chords",
          body: "Press, hold, switch, until you can do it without looking.",
          tips: [
            { about: "move", text: "Keep the shape and slide. Don't lift your fingers high." },
            { about: "rhythm", text: "Count 1, 2 on each chord, then switch." },
          ],
          sequence: chordHits([
            [Cm, "Cm"],
            [Ab, "A♭"],
            [Cm, "Cm"],
            [Ab, "A♭"],
          ]),
        },
      ],
    },
    {
      id: "p1-hands",
      title: "Part 1 · Hands together",
      steps: [
        {
          id: "p1-together-intro",
          kind: "explain",
          title: "Hands together",
          body: "Left hand holds the chord. Right hand plays the tune.",
          tips: [{ about: "hands", text: "The left hand presses the chord, then just holds it." }],
          focus: { rh: ["C5"], lh: Cm },
        },
        {
          id: "p1-together",
          kind: "sequence",
          title: "Part 1, both hands",
          body: "Change to A♭ right on the D.",
          tips: [
            { about: "rhythm", text: "Both hands go down together, then the left hand holds." },
            { about: "practice", text: "Too hard? Play just the lowest note of each chord." },
          ],
          sequence: part1Together,
        },
        {
          id: "p1-together-check",
          kind: "choose",
          title: "Part 1 done!",
          body: "Practise again, or move on.",
          tips: [{ about: "practice", text: "Ten minutes a day beats an hour once a week." }],
          choices: [
            { label: "On to part 2", goTo: "p2-leap" },
            { label: "Both hands", detail: "Part 1", goTo: "p1-together", again: true },
            { label: "Chord switch", detail: "Cm → A♭", goTo: "p1-lh-drill", again: true },
          ],
        },
      ],
    },
    {
      id: "p2-rh",
      title: "Part 2 · Right hand",
      steps: [
        {
          id: "p2-leap",
          kind: "sequence",
          title: "The jump",
          body: "Part 2 starts on the G one octave up.",
          tips: [{ about: "move", text: "Look at the G before you jump. Eyes first, then hand." }],
          sequence: [rh("G4", 0.5, "end of part 1"), rh("G5", 0.5, "part 2")],
        },
        {
          id: "p2a",
          kind: "sequence",
          title: "The wiggle",
          body: "Walk down, then wiggle around D.",
          tips: [
            { about: "hands", text: "Pinky on G, ring on F, middle on E♭, index on D♭, thumb on D." },
            { about: "rhythm", text: "Every note the same length." },
          ],
          sequence: part2a,
        },
        {
          id: "p2b",
          kind: "sequence",
          title: "The high run",
          body: "Jump to the high D, then walk down.",
          tips: [
            { about: "hands", text: "Pinky on the high D, then walk down to your thumb on G." },
            { about: "move", text: "Then cross your middle finger over the thumb to F." },
          ],
          sequence: part2b,
        },
        {
          id: "p2-rh-join",
          kind: "sequence",
          title: "All of part 2",
          body: "The wiggle, then the high run. Go slowly.",
          tips: [
            { about: "move", text: "After the wiggle, jump your pinky up to the high D." },
            { about: "rhythm", text: "Let the last D ring a bit longer." },
          ],
          sequence: [...part2a, ...part2b],
        },
        {
          id: "p2-rh-check",
          kind: "choose",
          title: "How did that feel?",
          body: "Part 2 takes more practice. That's normal.",
          tips: [{ about: "practice", text: "The jump to the high D is the tricky bit. Practise just that." }],
          choices: [
            { label: "Add the left hand", goTo: "chord-fm6" },
            { label: "The wiggle", detail: "G F E♭ D♭ D E♭ D", goTo: "p2a", again: true },
            { label: "The high run", detail: "D C B A♭ G F E♭ D", goTo: "p2b", again: true },
          ],
        },
      ],
    },
    {
      id: "p2-lh",
      title: "Part 2 · Left hand",
      steps: [
        {
          id: "chord-fm6",
          kind: "explain",
          title: "F minor 6",
          body: "Pinky on F, ring finger on A♭, middle on C, thumb on D.",
          tips: [{ about: "hands", text: "Four fingers this time, so spread your hand a little." }],
          focus: { lh: Fm6 },
          range: ["E2", "C4"],
        },
        {
          id: "chord-g",
          kind: "explain",
          title: "G major",
          body: "Pinky on G, middle finger on B, thumb on D.",
          tips: [{ about: "move", text: "Your thumb stays on D. Pinky slides up to G, middle finger down to B." }],
          focus: { lh: G },
          range: ["E2", "C4"],
        },
        {
          id: "chord-g-alt",
          kind: "explain",
          title: "Optional: G, higher",
          body: "B, D, G is the same chord. Use whichever you like.",
          tips: [{ about: "hands", text: "Pinky on B, middle finger on D, thumb on G." }],
          focus: { lh: G1 },
          range: ["E2", "C4"],
        },
        {
          id: "p2-lh-drill",
          kind: "sequence",
          title: "Switch chords",
          body: "Press, hold, switch: F minor 6, then G.",
          tips: [
            { about: "move", text: "Your thumb can stay on D the whole time." },
            { about: "rhythm", text: "Count 1, 2 on each chord, then switch." },
          ],
          sequence: chordHits([
            [Fm6, "Fm6"],
            [G, "G"],
            [Fm6, "Fm6"],
            [G, "G"],
          ]),
        },
      ],
    },
    {
      id: "p2-hands",
      title: "Part 2 · Hands together",
      steps: [
        {
          id: "p2-together",
          kind: "sequence",
          title: "Part 2, both hands",
          body: "Change to G right on the high D.",
          tips: [{ about: "hands", text: "Hold F minor 6 through the whole wiggle." }],
          sequence: part2Together,
        },
        {
          id: "p2-together-check",
          kind: "choose",
          title: "Part 2 done!",
          body: "Practise again, or move on.",
          choices: [
            { label: "Play the whole theme", goTo: "full" },
            { label: "Both hands", detail: "Part 2", goTo: "p2-together", again: true },
            { label: "Chord switch", detail: "Fm6 → G", goTo: "p2-lh-drill", again: true },
          ],
        },
      ],
    },
    {
      id: "full-piece",
      title: "The whole theme",
      steps: [
        {
          id: "full",
          kind: "sequence",
          title: "Play it all",
          body: "Part 1, then part 2. At the end, go again.",
          tips: [
            { about: "move", text: "Between parts, look at the high G, then jump." },
            { about: "rhythm", text: "Keep a steady pace, even if it's slow." },
          ],
          sequence: [...part1Together, ...part2Together],
        },
        {
          id: "weak-part",
          kind: "choose",
          title: "Practise the weak part",
          body: "Pick the bit that isn't solid yet.",
          tips: [{ about: "practice", text: "Play the weak bit 3 times slowly, then once inside the whole piece." }],
          choices: [
            { label: "The hook", detail: "Part 1, right hand", goTo: "p1a", again: true },
            { label: "Part 1, both hands", detail: "Cm → A♭", goTo: "p1-together", again: true },
            { label: "The high run", detail: "Part 2, right hand", goTo: "p2-rh-join", again: true },
            { label: "Part 2, both hands", detail: "Fm6 → G", goTo: "p2-together", again: true },
            { label: "All good, level up", goTo: "octave-up" },
          ],
        },
      ],
    },
    {
      id: "level-up",
      title: "Level up",
      steps: [
        {
          id: "octave-up",
          kind: "sequence",
          title: "One octave higher",
          body: "Same tune and fingers, like the recording.",
          tips: [{ about: "move", text: "Slide your right hand 7 white keys up. Same fingers." }],
          sequence: octaveUp([...part1Together, ...part2Together]),
        },
        {
          id: "bass-octaves",
          kind: "explain",
          title: "Bonus: deep bass",
          body: "Left hand plays the chord's note twice, an octave apart.",
          tips: [{ about: "hands", text: "Thumb and pinky stretch an octave: 8 white keys end to end." }],
          focus: { lh: ["C2", "C3"] },
          range: ["F1", "C4"],
        },
        {
          id: "done",
          kind: "explain",
          title: "You can play it!",
          body: "Next time, play it twice, then along with the recording.",
          tips: [{ about: "practice", text: "Tomorrow, start with the part that felt weakest." }],
          focus: { rh: ["C5"], lh: Cm },
        },
      ],
    },
  ],
}
