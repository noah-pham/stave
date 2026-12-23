import type { LessonSummary } from "@/lessons/library"
import { readProgress } from "@/features/player/useProgress"
import { hash, sceneFor } from "./paint"
import { Painting } from "./Painting"

export function SongCard({ song }: { song: LessonSummary }) {
  const progress = readProgress(song.id)
  const started = progress.done.length > 0 || progress.step > 0
  const step = Math.min(progress.step + 1, song.steps)
  const finished = Math.min(1, progress.done.length / song.steps)
  const cover = "absolute inset-0 size-full object-cover"

  return (
    <a
      href={`#/lesson/${song.id}`}
      className="flex h-full flex-col rounded-2xl border border-line bg-surface p-2 outline-none transition-transform duration-200 ease-(--ease-out) hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.985] motion-reduce:transform-none"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[0.875rem] bg-muted short:aspect-[3/2]">
        {song.cover ? (
          <img
            src={song.cover.src}
            srcSet={song.cover.srcSet}
            sizes="(min-width: 640px) 33vw, 100vw"
            width={song.cover.width}
            height={song.cover.height}
            alt=""
            decoding="async"
            className={cover}
          />
        ) : (
          <Painting
            seed={hash(song.id)}
            scene={sceneFor(song.id, song.scene)}
            width={640}
            height={480}
            className={cover}
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col px-2 pt-3 pb-2 lg:px-3 lg:pt-4 lg:pb-3">
        <h3 className="-mb-[0.15em] line-clamp-2 pb-[0.15em] font-serif text-[1.375rem] leading-[1.15] font-medium text-balance wrap-anywhere lg:text-[1.75rem]">
          {song.title}
        </h3>
        <p className="mt-1 truncate text-sm text-ink-muted lg:text-[0.9375rem]">{song.composer}</p>

        <div className="mt-auto pt-3 text-[0.8125rem] text-ink-muted lg:pt-5 lg:text-sm">
          {song.sharedBy && <p className="mb-1 truncate">Shared by {song.sharedBy}</p>}
          {started ? (
            <div className="flex items-center gap-3">
              <span className="shrink-0 font-medium text-foreground tabular-nums">
                Continue, step {step} of {song.steps}
              </span>
              <span aria-hidden className="h-1 min-w-4 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-olive" style={{ width: `${finished * 100}%` }} />
              </span>
            </div>
          ) : (
            <div className="flex justify-between gap-3">
              <span className="truncate">{song.level.split(" · ")[0]}</span>
              <span className="shrink-0 tabular-nums">{song.minutes} min</span>
            </div>
          )}
        </div>
      </div>
    </a>
  )
}
