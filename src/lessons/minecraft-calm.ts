import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import type { Lesson } from "./types"

export const minecraftCalmDraft: Draft = {
  title: "Minecraft Calm",
  subtitle: "The opening theme",
  composer: "C418",
  key: "B major",
  time: "4/4",
  tempo: 64,
  level: "beginner",
  story: "Lanterns over still water. A few soft notes, a long wait, then the same notes again.",
  scene: "night",
  source:
    "Bars 1 to 4 of the arrangement by SCAMPER. The low A♯ in part 1 moves to the left hand, as in the Amosdoll Music video.",
  phrases: {
    first: {
      rh: "F#4+A#4:2 G#4:1 D#4:1 | ~:1 F#4:3",
      lh: "C#3:3 F#3:1 | ~:1 A#3:3",
    },
    second: {
      rh: "F#4+A#4:2 G#4:1 D#4:1 | ~:1 C#4:3",
      lh: "C#3:3 F#3:1 | ~:4",
    },
  },
  chapters: [
    {
      id: "settle",
      title: "Before you start",
      steps: [
        {
          id: "black-keys",
          type: "show",
          title: "Only black keys",
          text: "Find middle C, then the five black keys just right of it.",
          tips: [
            { about: "hands", text: "Right hand: one finger on each, thumb on C♯." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["C#4", "D#4", "F#4", "G#4", "A#4"],
        },
        {
          id: "count",
          type: "play",
          title: "Count to eight",
          text: "Middle finger on F♯. Press on 1, 3, 4 and 6.",
          tips: [
            { about: "rhythm", text: "Hold for 2 counts, then 1, then 2, then 3." },
            { about: "practice", text: "Count out loud. The whole song uses this rhythm." },
          ],
          notes: { rh: "F#4:2 F#4:1 F#4:1 | ~:1 F#4:3" },
          hands: "right",
        },
      ],
    },
    {
      id: "part-one",
      title: "Part 1",
      steps: [
        {
          id: "first-right",
          type: "play",
          title: "The tune",
          text: "Two keys together, then three single notes.",
          tips: [
            { about: "hands", text: "Middle and pinky together. Then ring, index, middle." },
            { about: "rhythm", text: "Same count: press on 1, 3, 4 and 6." },
          ],
          phrases: ["first"],
          hands: "right",
        },
        {
          id: "first-left",
          type: "play",
          title: "Three low notes",
          text: "The left hand climbs slowly underneath.",
          tips: [
            { about: "hands", text: "Pinky on C♯, index on F♯, thumb on A♯." },
            { about: "rhythm", text: "Press on 1, 4 and 6." },
          ],
          phrases: ["first"],
          hands: "left",
        },
        {
          id: "first-both",
          type: "play",
          title: "Part 1, both hands",
          text: "Together on 1, 4 and 6. Right hand alone on 3.",
          tips: [
            { about: "rhythm", text: "Hold through 4 and 5. Don't rush to the last note." },
            { about: "listen", text: "Soft and slow. Let the last notes ring." },
          ],
          phrases: ["first"],
          hands: "both",
        },
        {
          id: "first-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise the shaky bit, or move on.",
          choices: [
            { label: "On to part 2", goTo: "second-right" },
            { label: "The count", goTo: "count", again: true },
            { label: "The tune", detail: "Right hand", goTo: "first-right", again: true },
            { label: "Part 1", detail: "Both hands", goTo: "first-both", again: true },
          ],
        },
      ],
    },
    {
      id: "part-two",
      title: "Part 2",
      steps: [
        {
          id: "second-right",
          type: "play",
          title: "One new note",
          text: "The same tune, but the last note drops to C♯.",
          tips: [
            { about: "hands", text: "Your thumb plays the last note. The hand stays still." },
            { about: "rhythm", text: "The count doesn't change: 1, 3, 4 and 6." },
          ],
          phrases: ["second"],
          hands: "right",
        },
        {
          id: "second-left",
          type: "play",
          title: "Two low notes",
          text: "Play the first two, and hold the second to the end.",
          tips: [
            { about: "hands", text: "Pinky on C♯, index on F♯. Your thumb rests." },
            { about: "rhythm", text: "Press on 1 and 4, then hold until 8." },
          ],
          phrases: ["second"],
          hands: "left",
        },
        {
          id: "second-both",
          type: "play",
          title: "Part 2, both hands",
          text: "Press together on 1 and 4. The right hand ends alone.",
          tips: [{ about: "listen", text: "The last note sinks. Play it softest." }],
          phrases: ["second"],
          hands: "both",
        },
        {
          id: "second-check",
          type: "choose",
          title: "Both parts done",
          text: "Practise again, or join them.",
          choices: [
            { label: "Join the parts", goTo: "whole" },
            { label: "Part 2", detail: "Both hands", goTo: "second-both", again: true },
            { label: "Part 1", detail: "Both hands", goTo: "first-both", again: true },
            { label: "Low notes", detail: "Part 1, left hand", goTo: "first-left", again: true },
          ],
        },
      ],
    },
    {
      id: "back-to-back",
      title: "Back to back",
      steps: [
        {
          id: "whole",
          type: "play",
          title: "Both parts",
          text: "Part 1, then part 2, without stopping.",
          tips: [
            { about: "rhythm", text: "After 8, go straight back to 1." },
            { about: "move", text: "Your hands never leave their places." },
          ],
          phrases: ["first", "second"],
          hands: "both",
        },
        {
          id: "loop",
          type: "play",
          title: "Let it drift",
          text: "Twice through, as quietly as you can.",
          tips: [{ about: "listen", text: "Don't rush the long notes. The waiting is the calm." }],
          phrases: ["first", "second", "first", "second"],
          hands: "both",
        },
      ],
    },
  ],
}

export const minecraftCalm: Lesson = {
  ...compileLesson("minecraft-calm", minecraftCalmDraft),
  cover: {
    src: "/lessons/minecraft-calm-640.webp",
    srcSet: "/lessons/minecraft-calm-640.webp 640w, /lessons/minecraft-calm-1200.webp 1200w",
    width: 1200,
    height: 675,
  },
  handPosition: {
    rh: { "C#4": 1, "D#4": 2, "F#4": 3, "G#4": 4, "A#4": 5 },
    lh: { "C#3": 5, "F#3": 2, "A#3": 1 },
  },
}
