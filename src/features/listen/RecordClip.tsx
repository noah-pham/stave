import { useEffect, useRef, useState } from "react"
import { DownloadSimpleIcon, RecordIcon } from "@/components/icons"
import { MicInput } from "@/listen/mic"

const SECONDS = 20

function toWav(chunks: Float32Array[], rate: number): Blob {
  const n = chunks.reduce((a, c) => a + c.length, 0)
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  str(0, "RIFF")
  v.setUint32(4, 36 + n * 2, true)
  str(8, "WAVEfmt ")
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, "data")
  v.setUint32(40, n * 2, true)
  let o = 44
  for (const c of chunks)
    for (let i = 0; i < c.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 0x7fff, true)
  return new Blob([buf], { type: "audio/wav" })
}

export function RecordClip() {
  const [left, setLeft] = useState<number | null>(null)
  const mic = useRef<MicInput | null>(null)
  useEffect(() => () => mic.current?.stop(), [])

  const record = async () => {
    const chunks: Float32Array[] = []
    const m = new MicInput((c) => chunks.push(new Float32Array(c)))
    mic.current = m
    const rate = await m.start()
    setLeft(SECONDS)
    for (let s = SECONDS; s > 0; s--) {
      await new Promise((r) => window.setTimeout(r, 1000))
      setLeft(s - 1)
    }
    m.stop()
    mic.current = null
    setLeft(null)
    const url = URL.createObjectURL(toWav(chunks, rate))
    const a = document.createElement("a")
    a.href = url
    a.download = `stave-piano-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.wav`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  return (
    <button
      type="button"
      disabled={left !== null}
      onClick={() => void record()}
      className="mt-2 inline-flex items-center gap-1.5 self-start text-sm text-cobalt underline-offset-4 hover:underline disabled:text-ink-muted disabled:no-underline"
    >
      {left === null ? (
        <DownloadSimpleIcon className="size-3.5" />
      ) : (
        <RecordIcon className="size-3.5 text-destructive animate-pulse" />
      )}
      {left === null
        ? "Save a 20-second recording (helps tune listening to your piano)"
        : `Recording… play a few notes and chords (${left})`}
    </button>
  )
}
