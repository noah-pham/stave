import { cn } from "@/lib/utils"

export function LevelMeter({ level, className }: { level: number; className?: string }) {
  const bars = 12
  const lit = Math.round(level * bars)
  return (
    <div
      className={cn("flex h-2.5 items-stretch gap-[3px]", className)}
      role="meter"
      aria-valuenow={Math.round(level * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Microphone level"
    >
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className={cn(
            "flex-1 rounded-full bg-muted transition-colors duration-100",
            i < lit && (i < bars * 0.75 ? "bg-olive" : "bg-ochre"),
          )}
        />
      ))}
    </div>
  )
}
