import { useState } from "react"
import { Button } from "@/components/ui/button"
import { LessonPlayer } from "@/features/player/LessonPlayer"
import { useLesson } from "./useLibrary"

export function LessonPage({ id, onExit }: { id: string; onExit: () => void }) {
  const [tries, setTries] = useState(0)
  const state = useLesson(id, tries)
  if (state.status === "ready") return <LessonPlayer lesson={state.lesson} onExit={onExit} />

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-(--gutter) text-center">
      {state.status === "loading" ? (
        <p role="status" className="animate-in fade-in-0 fill-mode-both delay-300 text-ink-muted">
          Opening your lesson…
        </p>
      ) : (
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {state.status === "missing" ? "This lesson isn’t here" : "Can’t reach the lesson"}
          </h1>
          <p className="mt-2 text-ink-muted">
            {state.status === "missing"
              ? "The link may be wrong, or the lesson was deleted."
              : "Check your connection, then try again."}
          </p>
          <div className="mt-5 flex justify-center gap-2">
            {state.status === "offline" && (
              <Button className="h-11 rounded-xl px-5" onClick={() => setTries((n) => n + 1)}>
                Try again
              </Button>
            )}
            <Button
              className="h-11 rounded-xl px-5"
              variant={state.status === "offline" ? "ghost" : "default"}
              onClick={onExit}
            >
              All lessons
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
