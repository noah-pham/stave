import { useCallback, useEffect, useState } from "react"
import { SignOutIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { get } from "./api"
import { LibraryTab } from "./LibraryTab"
import { NumbersTab } from "./NumbersTab"
import { Door, Face, GitHubMark, List, Note } from "./parts"
import { PeopleTab } from "./PeopleTab"
import type { Me, WaitingLesson } from "./types"
import { WaitingRow } from "./WaitingRow"

export default function AdminPage() {
  const [me, setMe] = useState<Me | "loading" | "offline">("loading")
  useEffect(() => {
    get<Me>("/api/me").then(setMe, () => setMe("offline"))
  }, [])

  if (me === "loading") return <div className="min-h-dvh bg-background" />
  if (me === "offline")
    return (
      <Door title="Can’t reach Stave" text="Check your connection, then try again.">
        <Button className="h-11 w-full rounded-xl" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </Door>
    )
  if (!me)
    return (
      <Door title="Stave admin" text="Approve lessons and look after people.">
        <Button asChild className="h-12 w-full rounded-xl text-base">
          <a href="/auth/sign-in">
            <GitHubMark />
            Continue with GitHub
          </a>
        </Button>
      </Door>
    )
  if (!me.admin)
    return (
      <Door title="This page is for Stave’s admin" text={`You’re signed in as ${me.login}.`}>
        <Button variant="outline" className="h-11 w-full rounded-xl" onClick={signOut}>
          Sign out
        </Button>
      </Door>
    )
  return <Dashboard me={me} />
}

const signOut = () => void fetch("/auth/sign-out", { method: "POST" }).finally(() => window.location.reload())

function Dashboard({ me }: { me: NonNullable<Me> }) {
  const [waiting, setWaiting] = useState<WaitingLesson[]>()
  const [error, setError] = useState<string>()
  const load = useCallback(
    () =>
      get<WaitingLesson[]>("/api/admin/waiting").then(
        (list) => {
          setWaiting(list)
          setError(undefined)
        },
        (e: Error) => setError(e.message),
      ),
    [],
  )
  useEffect(() => {
    void load()
    const back = () => document.visibilityState === "visible" && void load()
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [load])

  return (
    <div className="min-h-dvh bg-background pt-[env(safe-area-inset-top)]">
      <div className="mx-auto max-w-3xl px-(--gutter) py-5 sm:py-10">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            <a href="#/">Stave</a> <span className="text-ink-muted">admin</span>
          </h1>
          <div className="flex items-center gap-1">
            <Face name={me.name} avatar={me.avatar} className="size-8" />
            <Button variant="ghost" size="icon" className="-mr-2.5 size-11" onClick={signOut} aria-label="Sign out">
              <SignOutIcon />
            </Button>
          </div>
        </header>

        <Tabs defaultValue="waiting" className="mt-6 gap-6 sm:mt-8">
          <TabsList className="h-11! w-full rounded-xl sm:w-fit">
            <TabsTrigger value="waiting" className="rounded-lg px-4">
              Waiting
              {!!waiting?.length && (
                <span className="rounded-full bg-olive px-1.5 text-xs font-semibold text-on-hand tabular-nums">
                  {waiting.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="library" className="rounded-lg px-4">
              Library
            </TabsTrigger>
            <TabsTrigger value="people" className="rounded-lg px-4">
              People
            </TabsTrigger>
            <TabsTrigger value="numbers" className="rounded-lg px-4">
              Numbers
            </TabsTrigger>
          </TabsList>
          <TabsContent value="waiting">
            {error ? (
              <Note title="Can’t load the list" text={error}>
                <Button variant="outline" className="mt-4 h-11 rounded-xl" onClick={load}>
                  Try again
                </Button>
              </Note>
            ) : waiting && !waiting.length ? (
              <Note title="All done" text="Lessons people want to share show up here." />
            ) : (
              <List>
                {waiting?.map((w) => (
                  <WaitingRow key={`${w.lesson.id}-${w.revision}`} {...w} onDone={load} />
                ))}
              </List>
            )}
          </TabsContent>
          <TabsContent value="library">
            <LibraryTab />
          </TabsContent>
          <TabsContent value="people">
            <PeopleTab me={me.login} />
          </TabsContent>
          <TabsContent value="numbers">
            <NumbersTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
