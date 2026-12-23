import { useCallback, useEffect, useRef, type ReactNode, type RefObject, type UIEvent } from "react"
import { ScrollArea } from "radix-ui"
import { cn } from "@/lib/utils"

type Props = {
  children: ReactNode
  className?: string
  contentClassName?: string
  viewportRef?: RefObject<HTMLDivElement | null>
}

const FADE = 44

export function ScrollPane({ children, className, contentClassName, viewportRef }: Props) {
  const ownRef = useRef<HTMLDivElement>(null)
  const ref = viewportRef ?? ownRef
  const rootRef = useRef<HTMLDivElement>(null)

  const measure = useCallback((el: HTMLElement) => {
    const above = Math.min(FADE, Math.max(0, el.scrollTop))
    const below = Math.min(FADE, Math.max(0, el.scrollHeight - el.clientHeight - el.scrollTop))
    el.style.setProperty("--fade-top", `${above}px`)
    el.style.setProperty("--fade-bottom", `${below}px`)
    const [top, bottom] = rootRef.current?.querySelectorAll<HTMLElement>("[data-edge]") ?? []
    if (top) top.style.opacity = String(above / FADE)
    if (bottom) bottom.style.opacity = String(below / FADE)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => measure(el))
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => ro.disconnect()
  }, [measure, ref])

  return (
    <ScrollArea.Root ref={rootRef} type="hover" className={cn("relative min-h-0 overflow-hidden", className)}>
      <ScrollArea.Viewport
        ref={ref}
        onScroll={(e: UIEvent<HTMLDivElement>) => measure(e.currentTarget)}
        className="scroll-fade size-full overscroll-contain outline-none [&>div]:block!"
      >
        <div className={contentClassName}>{children}</div>
      </ScrollArea.Viewport>
      <EdgeBlur side="top" />
      <EdgeBlur side="bottom" />
      <ScrollArea.Scrollbar
        orientation="vertical"
        className="group/bar flex w-3 touch-none p-1 transition-[padding] duration-150 ease-(--ease-out) select-none hover:p-[3px] data-[state=hidden]:animate-out data-[state=hidden]:fade-out-0 data-[state=visible]:animate-in data-[state=visible]:fade-in-0"
      >
        <ScrollArea.Thumb className="relative flex-1 rounded-full bg-scroll-thumb transition-colors duration-150 group-hover/bar:bg-scroll-thumb-hover" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  )
}

function EdgeBlur({ side }: { side: "top" | "bottom" }) {
  const to = side === "top" ? "to top" : "to bottom"
  return (
    <div
      data-edge={side}
      aria-hidden
      style={{ height: FADE, opacity: 0 }}
      className={cn("pointer-events-none absolute inset-x-0", side === "top" ? "top-0" : "bottom-0")}
    >
      {[
        { blur: 0.75, from: 0 },
        { blur: 1.5, from: 30 },
        { blur: 3, from: 60 },
      ].map(({ blur, from }) => {
        const mask = `linear-gradient(${to}, transparent ${from}%, black ${from + 40}%)`
        const filter = `blur(${blur}px)`
        return (
          <div
            key={blur}
            className="absolute inset-0"
            style={{ backdropFilter: filter, WebkitBackdropFilter: filter, maskImage: mask, WebkitMaskImage: mask }}
          />
        )
      })}
    </div>
  )
}
