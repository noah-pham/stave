import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { playMidi, preloadMidis } from "@/music/audio"
import { midiName } from "@/music/notes"
import { hash, landscape, scenes } from "./paint"
import { Painting } from "./Painting"

const WIDTH = 640
const HEIGHT = 720

function Sketch({ seed }: { seed: number }) {
  const paths = useMemo(() => {
    const land = landscape(seed)
    return [land.far, land.near, land.scrub].map((line) =>
      Array.from({ length: 25 }, (_, i) => `${i ? "L" : "M"}${(i / 24) * 100} ${(line(i / 24) * 100).toFixed(2)}`).join(
        "",
      ),
    )
  }, [seed])
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full text-ink-muted/45"
    >
      {paths.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  )
}

export function EmptyCanvas({ index, midi, invite }: { index: number; midi: number; invite?: boolean }) {
  const [painted, setPainted] = useState(false)
  const [played, setPlayed] = useState(false)
  const seed = hash(`canvas-${index}`)
  const note = midiName(midi)

  return (
    <button
      type="button"
      aria-label={`Empty canvas, plays ${note}`}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return
        setPainted(true)
        void preloadMidis([midi])
      }}
      onClick={() => {
        setPainted(true)
        setPlayed(true)
        playMidi(midi)
      }}
      className="relative block size-full min-h-32 overflow-hidden rounded-2xl border border-line bg-surface outline-none transition-transform duration-150 ease-(--ease-out) focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98]"
    >
      <Sketch seed={seed} />
      {invite && (
        <span aria-hidden className="absolute inset-x-0 top-[16%] font-serif text-lg text-ink-muted lg:text-2xl">
          Your song here
        </span>
      )}
      <Painting
        seed={seed}
        scene={scenes[index % scenes.length]}
        width={WIDTH}
        height={HEIGHT}
        active={painted}
        className="absolute inset-0 size-full"
      />
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 bottom-3 font-serif text-3xl text-white transition-opacity duration-200 [text-shadow:0_1px_3px_rgb(0_0_0/0.55),0_2px_14px_rgb(0_0_0/0.6)] lg:bottom-4 lg:text-4xl",
          played ? "opacity-100" : "opacity-0",
        )}
      >
        {note}
      </span>
    </button>
  )
}
