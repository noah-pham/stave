import { useState } from "react"
import { Button } from "@/components/ui/button"
import { act, usePages } from "./api"
import { count, formatDate } from "./format"
import { useAction, useSettled } from "./hooks"
import { Confirm, Face, Problem, Row, Searchable } from "./parts"
import type { PeoplePage, Person } from "./types"

const pickPeople = (p: PeoplePage) => p.people
export function PeopleTab({ me }: { me: string }) {
  const [query, setQuery] = useState("")
  const { items, error, more, reload } = usePages(
    `/api/admin/people?q=${encodeURIComponent(useSettled(query))}`,
    pickPeople,
  )
  return (
    <Searchable
      label="Search people"
      query={query}
      onQuery={setQuery}
      error={error}
      more={more}
      empty={items?.length === 0 && (query ? "Nobody matches." : "People who sign in show up here.")}
    >
      {items?.map((p) => (
        <PersonRow key={p.id} person={p} isMe={p.login === me} onDone={reload} />
      ))}
    </Searchable>
  )
}

function PersonRow({ person: p, isMe, onDone }: { person: Person; isMe: boolean; onDone: () => Promise<unknown> }) {
  const { busy, error, run } = useAction(onDone)
  const block = (blocked: boolean) => run(() => act("block", { id: p.id, blocked }))
  return (
    <Row>
      <Face name={p.name} avatar={p.avatar} className={p.blocked ? "size-10 opacity-40 grayscale" : "size-10"} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{p.name}</p>
        <p className="truncate text-sm text-ink-muted">
          <a href={`https://github.com/${p.login}`} target="_blank" rel="noreferrer" className="hover:underline">
            @{p.login}
          </a>
        </p>
        <p className="truncate text-sm text-ink-muted">
          {p.blocked && "Blocked · "}
          {count(p.lessons, "lesson")}, {p.shared} shared · {formatDate(p.joinedAt)}
        </p>
      </div>
      {isMe ? (
        <span className="px-4 text-sm text-ink-muted">You</span>
      ) : p.blocked ? (
        <Button variant="outline" className="h-11 rounded-xl" disabled={busy} onClick={() => block(false)}>
          Unblock
        </Button>
      ) : (
        <Confirm
          action="Block"
          busy={busy}
          title={`Block ${p.name}?`}
          text="They can’t sign in or make lessons, and all their lessons disappear. Unblocking brings everything back."
          onConfirm={() => block(true)}
        />
      )}
      <Problem text={error} />
    </Row>
  )
}
