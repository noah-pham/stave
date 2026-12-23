import { useMemo, useRef, useState } from "react"
import { GithubLogoIcon, MagnifyingGlassIcon, MoonIcon, SunIcon, XCircleIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { AgentCard } from "@/features/library/AgentCard"
import { levelOf, levels, useLibrary } from "@/features/library/useLibrary"
import { readProgress } from "@/features/player/useProgress"
import type { Level } from "@/lessons/authoring/schema"
import { EmptyCanvas } from "./EmptyCanvas"
import { Painting } from "./Painting"
import { SongCard } from "./SongCard"

type Props = {
  dark: boolean
  onToggleDark: () => void
}

const PLACES = 9
const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74]

const heroByDay = { seed: 23757, scene: "summer" } as const
const heroByNight = { seed: 63352, scene: "dusk" } as const

export function Home({ dark, onToggleDark }: Props) {
  const [q, setQ] = useState("")
  const [level, setLevel] = useState<Level | "">("")
  const { lessons, loadMore, settled, offline } = useLibrary({ q, level })
  const searching = q.trim() !== "" || level !== ""
  const shareSection = useRef<HTMLElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)

  const songs = useMemo(() => {
    if (searching) return lessons
    const played = new Map(lessons.map((l) => [l.id, readProgress(l.id).updatedAt]))
    return [...lessons].sort((a, b) => played.get(b.id)! - played.get(a.id)!)
  }, [lessons, searching])

  const emptyPlaces = searching || loadMore ? 0 : Math.max(0, PLACES - songs.length)
  const manyLevels = level !== "" || new Set(lessons.map(levelOf)).size > 1

  const clear = () => {
    setQ("")
    setLevel("")
    searchInput.current?.focus()
  }

  return (
    <div className="min-h-dvh bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <div className="mx-auto max-w-[1180px] px-(--gutter) pb-8 lg:pb-12">
        <header className="flex h-14 items-center justify-between lg:h-20">
          <div className="flex items-center gap-2">
            <img src="/icons/mark-96.png" alt="" width={96} height={96} className="size-7" />
            <span className="font-serif text-[1.75rem] leading-none font-medium tracking-[-0.01em]">Stave</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              className="h-11 rounded-xl"
              onClick={() => {
                shareSection.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                shareSection.current?.focus({ preventScroll: true })
              }}
            >
              Share a song
            </Button>
            <Button asChild variant="ghost" className="h-11 rounded-xl max-sm:w-11 max-sm:px-0">
              <a href="https://github.com/noah-pham/stave" target="_blank" rel="noreferrer">
                <GithubLogoIcon />
                <span className="max-sm:sr-only">GitHub</span>
              </a>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="-mr-3.5 size-11 rounded-xl"
              onClick={onToggleDark}
              aria-label={dark ? "Use light mode" : "Use dark mode"}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </Button>
          </div>
        </header>

        <main>
          <section className="relative flex h-64 overflow-hidden rounded-3xl bg-[#2e74cd] text-white lg:h-[23rem] dark:bg-[#33508f] short:h-36">
            <Painting
              {...(dark ? heroByNight : heroByDay)}
              width={1440}
              height={440}
              grain={1.6}
              duration={1200}
              className="absolute inset-0 size-full object-[35%_100%] short:object-[50%_50%]"
            />
            <div className="relative px-6 pt-7 sm:px-10 lg:px-18 lg:pt-11 short:pt-6">
              <h1 className="max-w-[13ch] font-serif text-[clamp(2.25rem,5.2vw,4.25rem)] leading-[1.02] font-medium tracking-[-0.015em] text-balance short:max-w-none short:text-[2rem]">
                Learn a song, then pass it on.
              </h1>
              <p className="mt-3 max-w-[34ch] text-[0.9375rem] leading-normal text-pretty lg:mt-4 lg:text-lg short:mt-1 short:max-w-none short:text-sm">
                Step-by-step piano lessons, shared by the people learning them.
              </p>
            </div>
          </section>

          <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mt-10 lg:mb-6 short:mt-4 short:mb-3">
            <h2 className="font-serif text-2xl font-medium lg:text-[2rem]">Songs</h2>
            <div role="search" className="flex min-w-0 flex-1 justify-end gap-2">
              {manyLevels && (
                <NativeSelect
                  aria-label="Level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as Level | "")}
                  className="h-11 rounded-xl bg-surface text-base shadow-none sm:text-sm"
                >
                  <NativeSelectOption value="">Any level</NativeSelectOption>
                  {levels.map((l) => (
                    <NativeSelectOption key={l.id} value={l.id}>
                      {l.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
              <div className="relative w-full max-w-72">
                <MagnifyingGlassIcon
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
                />
                <input
                  ref={searchInput}
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  aria-label="Search songs, composers or people"
                  placeholder="Search songs"
                  value={q}
                  maxLength={80}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && setQ("")}
                  className="h-11 w-full rounded-xl border border-line bg-surface pr-10 pl-10 text-base outline-none placeholder:text-ink-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 sm:text-sm"
                />
                {q && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={clear}
                    className="absolute top-0 right-0 grid size-11 place-items-center rounded-xl text-ink-muted outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <XCircleIcon className="size-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <p role="status" className="sr-only">
            {searching && settled ? `${songs.length} ${songs.length === 1 ? "song" : "songs"} found` : ""}
          </p>

          {songs.length > 0 || !searching ? (
            <ul className="grid grid-cols-2 gap-3 sm:auto-rows-fr sm:grid-cols-3 lg:gap-5">
              {songs.map((song) => (
                <li key={song.id} className="col-span-2 min-w-0 sm:col-span-1">
                  <SongCard song={song} />
                </li>
              ))}
              {Array.from({ length: emptyPlaces }, (_, i) => (
                <li key={`empty-${songs.length + i}`} className="min-w-0">
                  <EmptyCanvas index={songs.length + i} midi={SCALE[i]} invite={i === 0} />
                </li>
              ))}
            </ul>
          ) : (
            settled && (
              <div className="rounded-2xl border border-line px-6 py-12 text-center">
                <p className="font-serif text-2xl font-medium text-balance wrap-anywhere">
                  {offline
                    ? "Can’t reach the library"
                    : q.trim()
                      ? `No “${q.trim()}” yet`
                      : "No songs at this level yet"}
                </p>
                <p className="mt-1.5 text-ink-muted">
                  {offline ? "Check your connection, then search again." : "You could be the one who shares it."}
                </p>
                <Button variant="outline" className="mt-5 h-11 rounded-xl" onClick={clear}>
                  Show all songs
                </Button>
              </div>
            )
          )}

          {loadMore && (
            <div className="mt-6 text-center">
              {offline && <p className="mb-3 text-sm text-ink-muted">Couldn’t load more. Check your connection.</p>}
              <Button variant="outline" className="h-11 rounded-xl px-6" onClick={loadMore}>
                {offline ? "Try again" : "Show more songs"}
              </Button>
            </div>
          )}

          <section ref={shareSection} tabIndex={-1} aria-label="Share a song" className="mt-10 outline-none lg:mt-16">
            <AgentCard />
          </section>
        </main>

        <footer className="mt-12 text-center font-serif text-lg text-ink-muted lg:mt-20 lg:text-xl">
          Stave by Noah Pham
        </footer>
      </div>
    </div>
  )
}
