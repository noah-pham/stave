import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react"
import { CheckCircleIcon, SidebarSimpleIcon } from "@/components/icons"
import { Dialog } from "radix-ui"
import { ScrollPane } from "@/components/ScrollPane"
import { Button } from "@/components/ui/button"
import { smartQuotes } from "@/lib/typography"
import { cn } from "@/lib/utils"
import type { Lesson } from "@/lessons/types"
import type { FlatStep } from "./engine"

const FADE =
  "ease-(--ease-out) data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:fade-in-0"
const CARD_RIM = "rounded-[22px] border border-line/70 bg-surface/50 p-1"
const CARD_TITLE = "min-w-0 flex-1 truncate text-[15px] font-semibold tracking-tight"

type MenuProps = {
  open: boolean
  onOpenChange: (open: boolean, byKeyboard?: boolean) => void
  lesson: Lesson
  steps: FlatStep[]
  current: number
  done: number[]
  onJump: (index: number) => void
}

export function StepSidebar({ open, onOpenChange, ...list }: MenuProps) {
  return (
    <>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 z-10 w-[calc(var(--steps-width)+36px)] backdrop-blur-md",
          "bg-linear-to-r from-secondary to-secondary/30 mask-r-from-50% transition-opacity ease-(--ease-out)",
          open ? "opacity-100 duration-300" : "opacity-0 duration-200",
        )}
      />
      <aside
        id="lesson-steps"
        aria-label="Lesson steps"
        inert={!open}
        className={cn(
          CARD_RIM,
          "absolute inset-y-3 left-3 z-20 w-(--steps-width)",
          "transition-[transform,opacity,visibility] ease-(--ease-drawer) motion-reduce:transform-none",
          open ? "duration-300" : "invisible -translate-x-[calc(100%+12px)] opacity-0 duration-200",
        )}
      >
        <StepCard
          {...list}
          title={<h2 className={CARD_TITLE}>{list.lesson.title}</h2>}
          onHide={(byKeyboard) => onOpenChange(false, byKeyboard)}
        />
      </aside>
    </>
  )
}

export function StepDrawer({ open, onOpenChange, ...list }: MenuProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => onOpenChange(o)}>
      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            FADE,
            "fixed inset-0 z-50 bg-linear-to-r from-paper/40 to-paper/10 mask-r-from-60% mask-r-to-120% backdrop-blur-[3px]",
          )}
        />
        <Dialog.Overlay
          className={cn(
            FADE,
            "fixed inset-y-0 left-0 z-50 w-[min(520px,120vw)] bg-linear-to-r from-paper/70 to-paper/20 mask-r-from-40% backdrop-blur-lg",
          )}
        />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            CARD_RIM,
            "fixed z-50 w-[min(300px,calc(100vw-72px))] outline-none",
            "top-[max(12px,env(safe-area-inset-top))] bottom-[max(12px,env(safe-area-inset-bottom))] left-[max(12px,env(safe-area-inset-left))]",
            "ease-(--ease-drawer) data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-left",
            "data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-left",
          )}
        >
          <StepCard
            {...list}
            touch
            title={<Dialog.Title className={CARD_TITLE}>{list.lesson.title}</Dialog.Title>}
            onHide={() => onOpenChange(false)}
            onJump={(i) => {
              list.onJump(i)
              onOpenChange(false)
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type CardProps = ListProps & { title: ReactNode; onHide: (byKeyboard: boolean) => void }

function StepCard({ title, onHide, ...list }: CardProps) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[17px] border border-line bg-surface shadow-[0_1px_2px_rgba(30,26,22,0.05),0_12px_28px_-18px_rgba(30,26,22,0.35)] dark:shadow-none">
      <div className="flex shrink-0 items-center gap-2 pt-2 pr-1 pb-1 pl-4">
        {title}
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => onHide(e.detail === 0)}
          aria-label="Hide steps"
          title="Hide steps"
          className="text-ink-muted"
        >
          <SidebarSimpleIcon />
        </Button>
      </div>
      <StepList {...list} />
    </div>
  )
}

type ListProps = Omit<MenuProps, "open" | "onOpenChange"> & {
  touch?: boolean
}

function StepList({ lesson, steps, current, done, onJump, touch }: ListProps) {
  const viewport = useRef<HTMLDivElement>(null)

  const follow = (behavior: ScrollBehavior, always: boolean) => {
    const box = viewport.current
    const row = box?.querySelector<HTMLElement>("[aria-current=step]")
    if (!box || !row) return
    const top = box.getBoundingClientRect().top
    const y = row.getBoundingClientRect().top - top
    if (!always && y > 56 && y < box.clientHeight - 96) return
    const heading = (row.closest("section") ?? row).getBoundingClientRect().top - top - 48
    const to = y - heading < box.clientHeight - 96 ? heading : y - box.clientHeight * 0.4
    box.scrollTo({ top: box.scrollTop + to, behavior })
  }
  useLayoutEffect(() => follow("instant", true), [])
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    follow(still ? "instant" : "smooth", false)
  }, [current])

  return (
    <ScrollPane viewportRef={viewport} className="flex-1" contentClassName="flex flex-col gap-5 px-2 pt-1 pb-6">
      {lesson.chapters.map((chapter, ci) => (
        <section key={chapter.id} aria-label={chapter.title} className="min-w-0">
          <h3 className="truncate px-2 pb-1 text-[13px] font-semibold text-ink">{chapter.title}</h3>
          <ul>
            {steps
              .filter((s) => s.chapterIndex === ci)
              .map((s) => {
                const isNow = s.index === current
                const isDone = done.includes(s.index)
                return (
                  <li key={s.step.id}>
                    <button
                      type="button"
                      aria-current={isNow ? "step" : undefined}
                      onClick={(e) => {
                        if (e.detail > 0) e.currentTarget.blur()
                        onJump(s.index)
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-[9px] px-2 text-left outline-none select-none",
                        "transition-[background-color,color,transform] duration-150 ease-(--ease-out) active:scale-[0.98]",
                        "focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset",
                        touch ? "h-10 text-[15px]" : "h-8 text-sm",
                        isNow ? "font-semibold text-ink" : isDone ? "text-ink-muted" : "text-ink/85",
                        isNow ? "bg-ink/[0.07]" : "hover:bg-ink/[0.04]",
                      )}
                    >
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        {isNow ? (
                          <span className="size-2 rounded-full bg-ink" />
                        ) : isDone ? (
                          <CheckCircleIcon className="size-4 text-olive-text" />
                        ) : (
                          <span className="size-1 rounded-full bg-ink/25" />
                        )}
                      </span>
                      <span className="truncate">{smartQuotes(s.step.title)}</span>
                      {isDone && <span className="sr-only">, done</span>}
                    </button>
                  </li>
                )
              })}
          </ul>
        </section>
      ))}
    </ScrollPane>
  )
}
