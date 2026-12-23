import { useSyncExternalStore } from "react"
import { storage } from "@/lib/storage"

const OPTIONS = {
  upcoming: { key: "learn-piano:upcoming-keys", values: ["off", "on"] },
  keys: { key: "learn-piano:keys", values: ["3d", "flat"] },
  hands: { key: "learn-piano:hands", values: ["on", "off"] },
  speed: { key: "learn-piano:speed", values: ["slow", "normal"] },
  sound: { key: "learn-piano:sound-on-next", values: ["on", "off"] },
  advance: { key: "learn-piano:auto-advance", values: ["on", "off"] },
  keyboard: { key: "learn-piano:midi-keyboard", values: ["unset", "on", "off"] },
  keyboardSound: { key: "learn-piano:midi-sound", values: ["on", "off"] },
  theme: { key: "learn-piano:theme", values: ["system", "light", "dark"] },
} as const

type Options = typeof OPTIONS
export type SettingName = keyof Options
export type Settings = { [K in SettingName]: Options[K]["values"][number] }

const names = Object.keys(OPTIONS) as SettingName[]

export function readSettings(): Settings {
  return Object.fromEntries(
    names.map((name) => {
      const { key, values } = OPTIONS[name]
      const saved = storage.get(key)
      return [name, (values as readonly string[]).includes(saved ?? "") ? saved : values[0]]
    }),
  ) as Settings
}

let current = readSettings()
const listeners = new Set<() => void>()

export function setSetting<K extends SettingName>(name: K, value: Settings[K]) {
  if (current[name] === value) return
  current = { ...current, [name]: value }
  storage.set(OPTIONS[name].key, value)
  listeners.forEach((notify) => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

export const useSettings = () => useSyncExternalStore(subscribe, () => current)
