import { carolOfTheBells } from "./carol-of-the-bells"
import { clairDeLune } from "./clair-de-lune"
import { furElise } from "./fur-elise"
import { minecraftCalm } from "./minecraft-calm"
import { succession } from "./succession"
import type { Lesson } from "./types"

export const lessons: Lesson[] = [furElise, carolOfTheBells, clairDeLune, succession, minecraftCalm]

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}
