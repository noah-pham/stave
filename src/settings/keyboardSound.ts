import { setSoundOn, wakeAudio } from "@/music/session"
import { setSetting, type Settings } from "./settings"

export const keyboardSounds = ({ sound, keyboardSound }: Settings) => sound === "on" && keyboardSound === "on"

export function setKeyboardSounds(on: boolean) {
  setSetting("keyboardSound", on ? "on" : "off")
  if (!on) return
  setSoundOn(true)
  setSetting("sound", "on")
  wakeAudio()
}
