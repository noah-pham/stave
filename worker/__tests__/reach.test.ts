import { beforeEach, expect, it } from "vitest"
import { example } from "@/lessons/authoring/example"
import { open } from "../db"
import { countReach, Reach } from "../reach"
import { LessonStore } from "../store"
import { d1 } from "./d1"

const ORIGIN = "https://stave.test"
const zero = { opened: 0, started: 0, quarter: 0, half: 0, most: 0, finished: 0 }

let db: D1Database
let reach: Reach
beforeEach(() => {
  db = d1()
  reach = new Reach(db)
})

const send = (body: unknown, headers: Record<string, string> = {}) => {
  const text = JSON.stringify(body)
  return countReach(
    new Request(`${ORIGIN}/api/progress`, {
      method: "POST",
      headers: { Origin: ORIGIN, "User-Agent": "Mozilla/5.0", "Content-Length": String(text.length), ...headers },
      body: text,
    }),
    db,
    ORIGIN,
  )
}

it("adds up stages per lesson", async () => {
  expect(await send({ lesson: "fur-elise", stages: ["opened"] })).toBe(204)
  expect(await send({ lesson: "fur-elise", stages: ["opened"] })).toBe(204)
  expect(await send({ lesson: "fur-elise", stages: ["started", "quarter"] })).toBe(204)
  for (const days of [0, 1, 7])
    expect(await reach.list(days)).toEqual([
      { lesson: "fur-elise", title: "Für Elise", counts: { ...zero, opened: 2, started: 1, quarter: 1 } },
    ])
})

it("only counts lessons that are in the library", async () => {
  await open(db)
  await db.prepare("INSERT INTO people VALUES ('ada', 'ada', 'Ada', '', '', '', NULL)").run()
  const store = new LessonStore(db)
  const id = (await store.create("ada", example))!
  expect(await reach.count(id, ["opened"])).toBe(false)
  expect(await reach.count("made-up", ["opened"])).toBe(false)
  await store.publish(id)
  expect(await reach.count(id, ["opened"])).toBe(true)
  expect(await reach.list(0)).toEqual([{ lesson: id, title: example.title, counts: { ...zero, opened: 1 } }])
  await store.remove(id)
  expect((await reach.list(0))[0].title).toBeNull()
})

it("stops for the day at the limit, so the library keeps its share", async () => {
  expect(await reach.count("fur-elise", ["opened"], 2)).toBe(true)
  expect(await reach.count("fur-elise", ["opened"], 2)).toBe(true)
  expect(await reach.count("fur-elise", ["opened"], 2)).toBe(false)
  expect((await reach.list(0))[0].counts.opened).toBe(2)
})

it("ignores bots, other sites and made-up reports", async () => {
  const good = { lesson: "fur-elise", stages: ["opened"] }
  expect(await send(good, { "User-Agent": "Googlebot/2.1" })).toBe(204)
  expect(await send(good, { Origin: "https://elsewhere.test" })).toBe(403)
  expect(await send(good, { "Content-Length": "5000" })).toBe(400)
  expect(await send({ ...good, stages: ["won"] })).toBe(400)
  expect(await send({ ...good, person: "ada" })).toBe(400)
  expect(await send({ ...good, lesson: "' OR 1=1" })).toBe(400)
  expect(await reach.list(0)).toEqual([])
})
