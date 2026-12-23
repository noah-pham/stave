import { carolOfTheBells } from "./carol-of-the-bells"
import { clairDeLune } from "./clair-de-lune"
import { featherTheme } from "./feather-theme"
import { friendInMe } from "./friend-in-me"
import { furElise } from "./fur-elise"
import { inTheBleakMidwinter } from "./in-the-bleak-midwinter"
import { merryChristmasMrLawrence } from "./merry-christmas-mr-lawrence"
import { minecraftCalm } from "./minecraft-calm"
import { silentNight } from "./silent-night"
import { succession } from "./succession"
import { summerKikujiro } from "./summer-kikujiro"
import type { Lesson } from "./types"

export const lessons: Lesson[] = [
  furElise,
  carolOfTheBells,
  silentNight,
  inTheBleakMidwinter,
  clairDeLune,
  merryChristmasMrLawrence,
  summerKikujiro,
  featherTheme,
  friendInMe,
  succession,
  minecraftCalm,
]

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((l) => l.id === id)
}
