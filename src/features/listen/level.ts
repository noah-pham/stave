import { useSyncExternalStore } from "react"

export type Level = ReturnType<typeof createLevel>

export function createLevel() {
  let value = 0
  const listeners = new Set<() => void>()
  return {
    get: () => value,
    set(next: number) {
      if (next === value) return
      value = next
      listeners.forEach((notify) => notify())
    },
    subscribe(notify: () => void) {
      listeners.add(notify)
      return () => {
        listeners.delete(notify)
      }
    },
  }
}

export const useLevel = (level: Level) => useSyncExternalStore(level.subscribe, level.get)
