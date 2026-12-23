import type { ReactNode } from "react"
import { MagnifyingGlassIcon } from "@/components/icons"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { LessonSummary } from "@/lessons/library"
import { count } from "./format"

export function LessonName({ lesson, link }: { lesson: LessonSummary; link?: boolean }) {
  return (
    <>
      <p className="truncate font-medium">
        {link ? (
          <a href={`#/lesson/${lesson.id}`} target="_blank" rel="noreferrer" className="hover:underline">
            {lesson.title}
          </a>
        ) : (
          lesson.title
        )}
      </p>
      <p className="mt-0.5 truncate text-sm text-ink-muted">
        {lesson.level.split(" · ")[0]} · {count(lesson.steps, "step")} · {lesson.composer}
      </p>
    </>
  )
}

export const List = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-1 gap-3">{children}</ul>
export const Row = ({ children }: { children: ReactNode }) => (
  <li className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">{children}</li>
)
export const Problem = ({ text }: { text?: string }) => (
  <p role="alert" className="w-full text-sm text-destructive empty:hidden">
    {text}
  </p>
)

export function Note({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-ink-muted">{text}</p>
      {children}
    </div>
  )
}

type SearchableProps = {
  label: string
  query: string
  onQuery: (q: string) => void
  error?: string
  empty: string | false
  more?: () => void
  children: ReactNode
}
export function Searchable({ label, query, onQuery, error, empty, more, children }: SearchableProps) {
  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="relative">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted" />
        <Input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          aria-label={label}
          placeholder={label}
          className="h-11 rounded-xl bg-surface pl-10 text-base md:text-base"
        />
      </div>
      {error ? (
        <Note title="Can’t load the list" text={error} />
      ) : empty ? (
        <Note title="Nothing here" text={empty} />
      ) : (
        <List>{children}</List>
      )}
      {more && (
        <Button variant="outline" className="h-11 justify-self-center rounded-xl" onClick={more}>
          Show more
        </Button>
      )}
    </div>
  )
}

type ConfirmProps = { action: string; busy: boolean; title: string; text: string; onConfirm: () => void }
export function Confirm({ action, busy, title, text, onConfirm }: ConfirmProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" disabled={busy} className="h-11 rounded-xl text-ink-muted">
          {action}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 rounded-xl">Cancel</AlertDialogCancel>
          <AlertDialogAction className="h-11 rounded-xl" onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function Face({ name, avatar, className }: { name: string; avatar: string; className: string }) {
  return (
    <Avatar className={className}>
      <AvatarImage src={avatar} alt="" />
      <AvatarFallback className="text-xs">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}

export function Door({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-background px-(--gutter)">
      <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-7 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
        <p className="mt-1.5 text-ink-muted">{text}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

export const GitHubMark = () => (
  <svg viewBox="0 0 16 16" className="size-5" fill="currentColor" aria-hidden>
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
)
