import { ArrowsHorizontalIcon, EarIcon, HandIcon, MetronomeIcon, RepeatIcon } from "@/components/icons"
import type { Tip } from "@/lessons/types"
import { cn } from "@/lib/utils"
import { RichText } from "./RichText"

const ABOUT: Record<Tip["about"], { label: string; Icon: typeof HandIcon }> = {
  hands: { label: "Hands", Icon: HandIcon },
  move: { label: "Moving", Icon: ArrowsHorizontalIcon },
  rhythm: { label: "Rhythm", Icon: MetronomeIcon },
  listen: { label: "Listen", Icon: EarIcon },
  practice: { label: "Practice", Icon: RepeatIcon },
}

export function TipBanners({ tips }: { tips: Tip[] }) {
  return (
    <ul
      aria-label="Tips"
      className="flex max-h-full items-stretch gap-2 short:drop-overflow short:gap-1 short:items-start short:before:-mb-[5px]! upright:drop-overflow upright:gap-2 upright:items-start roomy:gap-3"
    >
      {tips.map((tip, i) => {
        const { label, Icon } = ABOUT[tip.about]
        return (
          <li
            key={i}
            className={cn(
              "flex max-w-[42ch] min-w-0 flex-initial flex-row-reverse items-center justify-end gap-2.5 rounded-[15px] border border-tip-border bg-tip-fill py-[3px] pr-3 pl-[3px]",
              "shadow-[inset_0_0_0_1px_var(--tip-sheen),inset_0_-7px_7px_-6px_var(--tip-shade)] short:gap-2",
              "short:max-w-full short:flex-none squat:not-first:hidden upright:max-w-full upright:flex-none",
              "roomy:max-w-[340px] roomy:flex-1 roomy:flex-col roomy:items-start roomy:justify-between roomy:gap-2 roomy:rounded-[14px] roomy:px-3 roomy:py-2.5",
            )}
          >
            <p className="min-w-0 py-0.5 text-[13px] squat:py-0 roomy:py-0 leading-[1.35] short:text-[12.5px] short:leading-[1.3] font-semibold tracking-[-0.005em] text-pretty text-tip-ink roomy:text-[15px] roomy:leading-[1.35]">
              <RichText text={tip.text} />
            </p>
            <span className="inline-flex h-[22px] shrink-0 items-center gap-1 upright:min-w-21 upright:justify-center rounded-full border border-tip-pill-rim bg-tip-pill px-2 text-xs leading-none font-semibold text-white roomy:h-6 roomy:text-[13px]">
              <Icon className="size-3 roomy:size-3.5" aria-hidden />
              {label}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
