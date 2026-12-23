import { useEffect } from "react"

export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let gone = false
    const request = async () => {
      if (document.hidden) return
      try {
        const granted = await navigator.wakeLock?.request("screen")
        if (gone) void granted?.release()
        else lock = granted ?? null
      } catch {}
    }
    void request()
    document.addEventListener("visibilitychange", request)
    return () => {
      gone = true
      document.removeEventListener("visibilitychange", request)
      void lock?.release()
    }
  }, [])
}
