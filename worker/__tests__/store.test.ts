import { DatabaseSync, type SQLInputValue } from "node:sqlite"
import { beforeEach, describe, expect, it } from "vitest"
import { example } from "@/lessons/authoring/example"
import type { Env } from "../env"
import { DAILY_VISITS, mayEnter, network } from "../visits"
import { open } from "../db"
import { summarize } from "@/lessons/library"
import { cleanName } from "../github"
import { People } from "../people"
import { LESSONS_PER_PERSON, LessonStore, toLesson, toPage, WAITING_PER_PERSON } from "../store"

function d1(): D1Database {
  const sqlite = new DatabaseSync(":memory:")
  const prepare = (sql: string, values: SQLInputValue[] = []) => {
    const all = async () => {
      const results = sqlite.prepare(sql).all(...values)
      return { results, meta: { changes: Number(sqlite.prepare("SELECT changes() AS n").get()!.n) } }
    }
    const run = async () => ({ results: [], meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } })
    return {
      bind: (...v: SQLInputValue[]) => prepare(sql, v),
      all,
      run,
      first: async () => (await all()).results[0] ?? null,
    }
  }
  const batch = async (statements: ReturnType<typeof prepare>[]) => {
    const done = []
    for (const s of statements) done.push(await s.run())
    return done
  }
  return { prepare, batch } as unknown as D1Database
}

let store: LessonStore
let people: People
beforeEach(async () => {
  const db = d1()
  await open(db)
  for (const name of ["ada", "bob"])
    await db
      .prepare("INSERT INTO people (id, login, name, avatar, joined_at, seen_at) VALUES (?, ?, ?, '', '', '')")
      .bind(name, name, name)
      .run()
  store = new LessonStore(db)
  people = new People(db)
})
const make = async (user = "ada") => (await store.create(user, example))!
const library = async () => (await store.library({ limit: 50 })).lessons.map((l) => l.id)
const queue = async () => (await store.waiting(50)).map((l) => l.id)

describe("sharing a lesson", () => {
  it("reaches the library only after a yes", async () => {
    const id = await make()
    expect(await store.approve(id, 1)).toBe(false)
    expect(await store.ask(id, "ada")).toBe(true)
    expect(await queue()).toEqual([id])
    expect(await library()).toEqual([])
    expect(await store.approve(id, 1)).toBe(true)
    expect(await library()).toEqual([id])
    expect(await queue()).toEqual([])
  })

  it("does not approve a version the admin never saw", async () => {
    const id = await make()
    await store.ask(id, "ada")
    expect(await store.save(id, 1, { ...example, title: "Changed" }, false)).toBe(true)
    expect(await store.approve(id, 1)).toBe(false)
    expect(await store.decline(id, 1, "old")).toBe(false)
    expect(await library()).toEqual([])
    expect(await store.approve(id, 2)).toBe(true)
  })

  it("takes a changed lesson out until it is approved again", async () => {
    const id = await make()
    await store.ask(id, "ada")
    await store.approve(id, 1)
    expect(await store.save(id, 7, example, false)).toBe(false)
    expect(await library()).toEqual([id])
    expect(await queue()).toEqual([])
    await store.save(id, 1, example, false)
    expect(await library()).toEqual([])
    expect(await queue()).toEqual([id])
  })

  it("keeps a admin's own lesson in the library when they change it", async () => {
    const id = await make()
    await store.publish(id)
    await store.save(id, 1, example, true)
    expect(await library()).toEqual([id])
  })

  it("keeps a private lesson private when it changes", async () => {
    const id = await make()
    await store.save(id, 1, example, false)
    expect(await queue()).toEqual([])
  })

  it("tells the owner why it was declined, and lets them ask again", async () => {
    const id = await make()
    await store.ask(id, "ada")
    expect(await store.decline(id, 1, "Wrong notes in bar 3")).toBe(true)
    expect(await store.get(id)).toMatchObject({ declined: "Wrong notes in bar 3", askedAt: null, publishedAt: null })
    expect(await store.approve(id, 1)).toBe(false)
    expect(await store.ask(id, "ada")).toBe(true)
    expect(await store.get(id)).toMatchObject({ declined: null })
    expect(await queue()).toEqual([id])
  })

  it("can be taken back", async () => {
    const id = await make()
    await store.ask(id, "ada")
    await store.unpublish(id)
    expect(await queue()).toEqual([])
    await store.ask(id, "ada")
    await store.remove(id)
    expect(await queue()).toEqual([])
  })
})

describe("limits", () => {
  it("stops one person flooding the queue, without blocking others", async () => {
    const ids = []
    for (let i = 0; i <= WAITING_PER_PERSON; i++) ids.push(await make())
    for (const id of ids.slice(0, WAITING_PER_PERSON)) expect(await store.ask(id, "ada")).toBe(true)
    expect(await store.ask(ids[WAITING_PER_PERSON], "ada")).toBe(false)
    expect(await store.ask(ids[0], "ada")).toBe(true)
    expect(await store.ask(await make("bob"), "bob")).toBe(true)
    await store.approve(ids[0], 1)
    expect(await store.ask(ids[WAITING_PER_PERSON], "ada")).toBe(true)
  })

  it("caps the lessons one account can keep", async () => {
    for (let i = 0; i < LESSONS_PER_PERSON; i++) expect(await make()).toBeTruthy()
    expect(await store.create("ada", example)).toBeNull()
  })
})

it("a library card matches its lesson", async () => {
  const id = await make()
  await store.publish(id)
  const page = await store.library({ limit: 1 })
  expect(toPage(page).lessons).toEqual([summarize(toLesson(page.lessons[0]))])
})

describe("people", () => {
  const profile = { id: "gh1", login: "cleo", name: "Cleo", avatar: "", createdAt: "2020-01-01T00:00:00Z" }

  it("lets a person in and keeps their profile fresh", async () => {
    expect(await people.welcome(profile)).toBe("ok")
    expect(await people.welcome({ ...profile, login: "cleo2" })).toBe("ok")
    expect(await people.get("gh1")).toMatchObject({ login: "cleo2", blocked: false, lessons: 0 })
    expect((await people.list("", 0, 2)).next).toBe(2)
    expect((await people.list("CLEO", 0, 9)).people.map((p) => p.id)).toEqual(["gh1"])
    expect((await people.list("%", 0, 9)).people).toEqual([])
  })

  it("turns away brand new GitHub accounts, but not known people", async () => {
    const fresh = { ...profile, createdAt: new Date().toISOString() }
    expect(await people.welcome(fresh)).toBe("too new")
    expect(await people.get("gh1")).toBeNull()
    await people.welcome(profile)
    expect(await people.welcome(fresh)).toBe("ok")
  })

  it("hides everything from a blocked person, and brings it back", async () => {
    await people.welcome(profile)
    const { token } = await people.startSession("gh1")
    expect((await people.bySession(token))?.id).toBe("gh1")
    const [shared, asked] = [await make("gh1"), await make("gh1")]
    await store.ask(shared, "gh1")
    await store.approve(shared, 1)
    await store.ask(asked, "gh1")

    await people.setBlocked("gh1", true)
    expect(await people.welcome(profile)).toBe("blocked")
    expect(await people.bySession(token)).toBeNull()
    expect(await library()).toEqual([])
    expect(await queue()).toEqual([])
    expect(await store.get(shared)).toBeNull()

    await people.setBlocked("gh1", false)
    expect(await library()).toEqual([shared])
    expect(await queue()).toEqual([asked])
    expect(await people.bySession(token)).toBeNull()
    expect(await people.get("gh1")).toMatchObject({ lessons: 2, shared: 1 })
  })

  it("forgets a session on sign-out", async () => {
    await people.welcome(profile)
    const { token } = await people.startSession("gh1")
    await people.endSession(token)
    expect(await people.bySession(token)).toBeNull()
    expect(await people.bySession("made up")).toBeNull()
  })

  it("cleans names that could break a card", () => {
    expect(cleanName("  Ada\u202e \n Test ")).toBe("Ada Test")
  })
})

describe("connecting from one network", () => {
  it("stops at the daily limit, for that network and door only", async () => {
    const env = { LESSONS: d1(), GITHUB_CLIENT_SECRET: "x" } as Env
    for (let i = 0; i < DAILY_VISITS["/authorize"]; i++) expect(await mayEnter(env, "/authorize", "1.1.1.1")).toBe(true)
    expect(await mayEnter(env, "/authorize", "1.1.1.1")).toBe(false)
    expect(await mayEnter(env, "/authorize", "2.2.2.2")).toBe(true)
    expect(await mayEnter(env, "/oauth/token", "1.1.1.1")).toBe(true)
    expect(await mayEnter(env, "/mcp", "1.1.1.1")).toBe(true)
  })
  it("forgets yesterday and never stores the address", async () => {
    const db = d1()
    const env = { LESSONS: db, GITHUB_CLIENT_SECRET: "x" } as Env
    await open(db)
    await db.prepare("INSERT INTO visits VALUES ('2020-01-01', '/authorize', 'old', 60)").run()
    await mayEnter(env, "/authorize", "1.1.1.1")
    const { results } = await db.prepare("SELECT visitor FROM visits").all<{ visitor: string }>()
    expect(results).toHaveLength(1)
    expect(results[0].visitor).not.toContain("1.1.1.1")
  })
  it.each([
    ["203.0.113.7", "203.0.113.7"],
    ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2"],
    ["2001:db8::1", "2001:db8:0:0"],
    ["2001:db8::1:2:3:4:5", "2001:db8:0:1"],
    ["::1", "0:0:0:0"],
    ["unknown", "unknown"],
  ])("treats %s as %s", (address, expected) => expect(network(address)).toBe(expected))
})
