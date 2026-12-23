import { carolOfTheBells } from "./carol-of-the-bells"
import { clairDeLune } from "./clair-de-lune"
import { furElise } from "./fur-elise"
import { inTheBleakMidwinter } from "./in-the-bleak-midwinter"
import { minecraftCalm } from "./minecraft-calm"
import { silentNight } from "./silent-night"
import { succession } from "./succession"
import type { Lesson } from "./types"

export const lessons: Lesson[] = [
  furElise,
  carolOfTheBells,
  silentNight,
  inTheBleakMidwinter,
  clairDeLune,
  succession,
  minecraftCalm,
]

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}
