import { ArrowCounterClockwiseBoldIcon, ArrowRightBoldIcon } from "@/components/icons"
import { cn } from "@/lib/utils"
import { smartQuotes } from "@/lib/typography"
import type { Choice } from "@/lessons/types"

export function ChoiceCards({ choices, onPick }: { choices: Choice[]; onPick: (choice: Choice) => void }) {
  const ordered = [...choices.filter((c) => !c.again), ...choices.filter((c) => c.again)]
  return (
    <div className="-mx-1 flex items-stretch gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden roomy:flex-wrap roomy:gap-3">
      {ordered.map((c) => {
        const Icon = c.again ? ArrowCounterClockwiseBoldIcon : ArrowRightBoldIcon
        return (
          <button
            key={c.label}
            type="button"
            onClick={() => onPick(c)}
            className={cn(
              "group flex min-w-36 shrink-0 flex-col items-start justify-between gap-2.5 rounded-[14px] border px-3 py-2.5 text-left",
              "transition-[transform,filter] duration-150 ease-(--ease-out) hover:brightness-[0.98] active:scale-[0.97] dark:hover:brightness-110",
              "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 roomy:min-w-44 roomy:gap-3 roomy:px-3.5 roomy:py-3",
              c.again
                ? "border-again-border bg-again-fill text-ink shadow-[inset_0_0_0_1px_var(--again-sheen),inset_0_-7px_7px_-6px_var(--again-shade)]"
                : "border-go-border bg-go-fill text-go-ink shadow-[inset_0_0_0_1px_var(--go-sheen),inset_0_-7px_7px_-6px_var(--go-shade)]",
            )}
          >
            <span className="text-[15px] leading-tight font-semibold tracking-[-0.01em] roomy:text-[17px]">
              {smartQuotes(c.label)}
            </span>
            <span className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full border px-2 text-xs leading-none font-semibold text-white roomy:h-6 roomy:text-[13px]",
                  c.again ? "border-again-pill-rim bg-again-pill" : "border-go-pill-rim bg-go-pill",
                )}
              >
                <Icon
                  className={cn(
                    "size-3 transition-transform duration-150 ease-(--ease-out) roomy:size-3.5",
                    c.again ? "group-hover:-rotate-45" : "group-hover:translate-x-0.5",
                  )}
                  aria-hidden
                />
                {c.again ? "Again" : "Next"}
              </span>
              {c.detail && (
                <span className="text-xs leading-none whitespace-nowrap text-ink-muted">{smartQuotes(c.detail)}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
