import { compileLesson } from "./authoring/compile"
import type { Draft } from "./authoring/schema"
import { fingered } from "./fingered"
import type { Finger, Lesson } from "./types"

export const furEliseDraft: Draft = {
  title: "Für Elise",
  subtitle: "The famous opening",
  composer: "Ludwig van Beethoven",
  key: "A minor",
  time: "3/8",
  tempo: 60,
  level: "beginner",
  story: "A thought you can't let go of. It flickers, sinks and climbs, then finally comes to rest.",
  scene: "dusk",
  source: "Bagatelle No. 25 (WoO 59), bars 1 to 8, public domain. Notes as written, without the repeat and the pedal.",
  phrases: {
    flicker: { rh: "E5:0.25 D#5:0.25 | E5:0.25 D#5:0.25 E5:0.25 B4:0.25 D5:0.25 C5:0.25" },
    climb: { rh: "A4:0.5 R:0.25 C4:0.25 E4:0.25 A4:0.25", lh: "Am=A2:0.25 E3:0.25 A3:0.25 R:0.75" },
    higher: { rh: "B4:0.5 R:0.25 E4:0.25 G#4:0.25 B4:0.25", lh: "E=E2:0.25 E3:0.25 G#3:0.25 R:0.75" },
    turn: { rh: "C5:0.5 R:0.25 E4:0.25", lh: "Am=A2:0.25 E3:0.25 A3:0.25 R:0.25" },
    rest: {
      rh: "B4:0.5 R:0.25 E4:0.25 C5:0.25 B4:0.25 | A4:1",
      lh: "E=E2:0.25 E3:0.25 G#3:0.25 R:0.75 | Am=A2:0.25 E3:0.25 A3:0.5",
    },
  },
  chapters: [
    {
      id: "settle",
      title: "Before you start",
      steps: [
        {
          id: "sit",
          type: "show",
          title: "Find middle C",
          text: "It's the C nearest the middle, just left of two black keys.",
          tips: [
            { about: "hands", text: "Sit facing it, forearms level with the keys." },
            { about: "listen", text: "No sound on iPhone? Turn off silent mode." },
          ],
          rh: ["C4"],
        },
        {
          id: "two-keys",
          type: "show",
          title: "Two keys, side by side",
          text: "Pinky on E, ring finger on the black key just left of it.",
          tips: [
            { about: "move", text: "From middle C, count 9 white keys up to reach E." },
            { about: "hands", text: "Curve your fingers, as if holding a small ball." },
          ],
          rh: ["D#5", "E5"],
        },
      ],
    },
    {
      id: "thought",
      title: "The thought",
      steps: [
        {
          id: "flicker",
          type: "play",
          title: "It flickers",
          text: "Rock between two keys, then let it fall.",
          tips: [
            { about: "hands", text: "Pinky E, ring D♯. Then index B, ring D, middle C." },
            { about: "rhythm", text: "Every note the same length, soft and even." },
          ],
          phrases: ["flicker"],
          hands: "right",
        },
        {
          id: "climb",
          type: "play",
          title: "It sinks, then climbs",
          text: "Land on A and wait, then climb three keys.",
          tips: [
            { about: "hands", text: "Thumb on A. Then thumb C, index E, ring A." },
            { about: "move", text: "Use the wait to slide your thumb down to C." },
          ],
          phrases: ["climb"],
          hands: "right",
        },
        {
          id: "higher",
          type: "play",
          title: "It climbs higher",
          text: "The same shape, one step up.",
          tips: [
            { about: "hands", text: "Pinky on B. Then thumb E, index G♯, ring B." },
            { about: "rhythm", text: "Long, wait, then three even notes." },
          ],
          phrases: ["higher"],
          hands: "right",
        },
        {
          id: "join-first",
          type: "play",
          title: "The first half",
          text: "Flicker, climb, climb higher.",
          tips: [{ about: "practice", text: "Slow enough that no note surprises you." }],
          phrases: ["flicker", "climb", "higher"],
          hands: "right",
        },
        {
          id: "thought-check",
          type: "choose",
          title: "How did that feel?",
          text: "Practise the shaky bit, or move on.",
          choices: [
            { label: "Bring it home", goTo: "turn" },
            { label: "The flicker", goTo: "flicker", again: true },
            { label: "The two climbs", goTo: "climb", again: true },
          ],
        },
      ],
    },
    {
      id: "rest",
      title: "It comes to rest",
      steps: [
        {
          id: "turn",
          type: "play",
          title: "The way back",
          text: "Touch C, then low E. The flicker starts again.",
          tips: [
            { about: "hands", text: "Pinky on C, thumb on the low E." },
            { about: "move", text: "Next comes the high E: open your hand wide." },
          ],
          phrases: ["turn"],
          hands: "right",
        },
        {
          id: "rest",
          type: "play",
          title: "The last fall",
          text: "This time it steps down and stops on A.",
          tips: [
            { about: "hands", text: "Pinky on B, thumb on E. Then middle, index, thumb." },
            { about: "listen", text: "Let the last note fade. The thought is over." },
          ],
          phrases: ["rest"],
          hands: "right",
        },
        {
          id: "tune",
          type: "play",
          title: "The whole tune",
          text: "Flicker, climb, higher, then again and home.",
          tips: [{ about: "listen", text: "Keep it quiet, like something you half remember." }],
          phrases: ["flicker", "climb", "higher", "turn", "flicker", "climb", "rest"],
          hands: "right",
        },
        {
          id: "tune-check",
          type: "choose",
          title: "The tune is yours",
          text: "Practise again, or add the left hand.",
          choices: [
            { label: "Add the left hand", goTo: "low-a" },
            { label: "The way back", goTo: "turn", again: true },
            { label: "The last fall", goTo: "rest", again: true },
            { label: "The flicker", goTo: "flicker", again: true },
          ],
        },
      ],
    },
    {
      id: "answer",
      title: "The left hand answers",
      steps: [
        {
          id: "low-a",
          type: "play",
          title: "The first answer",
          text: "Three notes, rolling up.",
          tips: [
            { about: "hands", text: "Pinky on the low A, index on E, thumb on A." },
            { about: "rhythm", text: "Quick and light, then wait." },
          ],
          notes: { lh: "Am=A2:0.25 E3:0.25 A3:0.25 R:0.75" },
          hands: "left",
        },
        {
          id: "low-e",
          type: "play",
          title: "The wide answer",
          text: "The same roll, starting lower.",
          tips: [
            { about: "hands", text: "Pinky on low E, index on E, thumb on G♯." },
            { about: "move", text: "Don't stretch. Let go of the low key and slide up." },
          ],
          notes: { lh: "E=E2:0.25 E3:0.25 G#3:0.25 R:0.75" },
          hands: "left",
        },
        {
          id: "switch",
          type: "play",
          title: "Back and forth",
          text: "First answer, wide answer, first answer.",
          tips: [{ about: "move", text: "While you wait, look at the next low key." }],
          notes: {
            lh: "Am=A2:0.25 E3:0.25 A3:0.25 R:0.75 | E=E2:0.25 E3:0.25 G#3:0.25 R:0.75 | Am=A2:0.25 E3:0.25 A3:0.25 R:0.75",
          },
          hands: "left",
        },
      ],
    },
    {
      id: "together",
      title: "Both hands",
      steps: [
        {
          id: "climb-both",
          type: "play",
          title: "One passes to the other",
          text: "Start together. Left rolls up, then right carries on.",
          tips: [
            { about: "rhythm", text: "Six even notes, handed from left to right." },
            { about: "practice", text: "Only the very first note is played by both hands." },
          ],
          phrases: ["climb"],
          hands: "both",
        },
        {
          id: "higher-both",
          type: "play",
          title: "The wide one",
          text: "The same handover, starting on low E.",
          tips: [{ about: "move", text: "Find both starting keys before you play." }],
          phrases: ["higher"],
          hands: "both",
        },
        {
          id: "first-both",
          type: "play",
          title: "First half, both hands",
          text: "The flicker alone, then the left hand joins.",
          tips: [{ about: "move", text: "During the flicker, get your left pinky ready on A." }],
          phrases: ["flicker", "climb", "higher"],
          hands: "both",
        },
        {
          id: "rest-both",
          type: "play",
          title: "Home, both hands",
          text: "The wide answer, then both hands settle on A.",
          tips: [{ about: "listen", text: "Get softer as you go down." }],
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
            { label: "The wide one", detail: "Both hands", goTo: "higher-both", again: true },
            { label: "First half", detail: "Both hands", goTo: "first-both", again: true },
            { label: "The last fall", detail: "Right hand", goTo: "rest", again: true },
          ],
        },
        {
          id: "all",
          type: "play",
          title: "Für Elise",
          text: "The whole opening, both hands.",
          tips: [{ about: "listen", text: "Let each note lean into the next." }],
          phrases: ["flicker", "climb", "higher", "turn", "flicker", "climb", "rest"],
          hands: "both",
        },
      ],
    },
  ],
}

const PHRASE_FINGERS: Record<string, Finger[]> = {
  flicker: [5, 4, 5, 4, 5, 2, 4, 3],
  climb: [1, 1, 2, 4],
  higher: [5, 1, 2, 4],
  turn: [5, 1],
  rest: [5, 1, 3, 2, 1],
}

function withFingers(lesson: Lesson): Lesson {
  const phrases = new Map(
    furEliseDraft.chapters.flatMap((c) => c.steps.map((s) => [s.id, "phrases" in s ? (s.phrases ?? []) : []] as const)),
  )
  return {
    ...lesson,
    handPosition: {
      rh: { E5: 5, "D#5": 4 },
      lh: { A2: 5, E2: 5, E3: 2, A3: 1, "G#3": 1 },
    },
    chapters: lesson.chapters.map((chapter) => ({
      ...chapter,
      steps: chapter.steps.map((step) => {
        const fingers = (phrases.get(step.id) ?? []).flatMap((name) => PHRASE_FINGERS[name])
        return step.sequence && fingers.length ? { ...step, sequence: fingered(fingers, step.sequence) } : step
      }),
    })),
  }
}

export const furElise = withFingers(compileLesson("fur-elise", furEliseDraft))
