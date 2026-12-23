import { useEffect, useState } from "react"

export function useAction(onDone: () => Promise<unknown>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(undefined)
    try {
      await action()
      await onDone()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }
  return { busy, error, run }
}

export function useSettled(value: string) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [value])
  return settled
}
