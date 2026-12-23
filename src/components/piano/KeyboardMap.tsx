import { cn } from "@/lib/utils"
import type { KeyMark } from "./Keyboard"
import { BLACKS, keyCentre, whiteIndex, WHITES, type KeyRow } from "./layout"

const KEY = 10
const HEIGHT = 34
const WIDTH = WHITES.length * KEY

export function KeyboardMap({
  rows,
  marks,
  className,
}: {
  rows: KeyRow[]
  marks?: Map<number, KeyMark>
  className?: string
}) {
  const windows = rows.map((row) => ({
    hand: row.hand,
    x: whiteIndex(row.from) * KEY,
    width: (whiteIndex(row.to) - whiteIndex(row.from) + 1) * KEY,
  }))
  return (
    <svg aria-hidden viewBox={`-2 -2 ${WIDTH + 4} ${HEIGHT + 4}`} className={cn("block w-full", className)}>
      <rect width={WIDTH} height={HEIGHT} rx={3} fill="var(--key-white)" />
      {WHITES.slice(1).map((midi, i) => (
        <rect key={midi} x={(i + 1) * KEY - 0.5} width={1} height={HEIGHT} fill="var(--key-white-edge)" />
      ))}
      {BLACKS.map((midi) => (
        <rect key={midi} x={keyCentre(midi) * KEY - 3} width={6} height={HEIGHT * 0.6} fill="var(--key-black)" />
      ))}
      <rect
        x={-2}
        y={-2}
        width={WIDTH + 4}
        height={HEIGHT + 4}
        fill="var(--key-panel)"
        opacity={0.72}
        mask="url(#map-windows)"
      />
      <mask id="map-windows">
        <rect x={-2} y={-2} width={WIDTH + 4} height={HEIGHT + 4} fill="white" />
        {windows.map((w, i) => (
          <rect key={i} x={w.x} width={w.width} height={HEIGHT} rx={3} fill="black" />
        ))}
      </mask>
      {windows.map((w, i) => (
        <rect
          key={i}
          x={w.x}
          width={w.width}
          height={HEIGHT}
          rx={3}
          fill="none"
          strokeWidth={2.5}
          stroke={w.hand ? (w.hand === "rh" ? "var(--ochre)" : "var(--olive)") : "var(--ink)"}
        />
      ))}
      {[...(marks ?? [])].map(
        ([midi, mark]) =>
          (mark.state === "now" || mark.state === "held") && (
            <circle
              key={midi}
              cx={keyCentre(midi) * KEY}
              cy={HEIGHT * 0.78}
              r={4.5}
              fill={mark.hand === "rh" ? "var(--ochre)" : "var(--olive)"}
              stroke="var(--key-white)"
              strokeWidth={1.2}
            />
          ),
      )}
    </svg>
  )
}
