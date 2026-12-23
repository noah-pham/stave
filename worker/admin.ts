import * as z from "zod"
import type { Actions, Me, WaitingLesson } from "@/features/admin/types"
import { isAdmin, type Env } from "./env"
import { People } from "./people"
import { Reach } from "./reach"
import { cookie, SESSION } from "./signin"
import { LessonStore, toPage, toSummary } from "./store"

const PAGE = 50
const id = z.string().min(1).max(80)
const schemas = {
  review: z.discriminatedUnion("approve", [
    z.strictObject({ id, revision: z.number().int(), approve: z.literal(true) }),
    z.strictObject({
      id,
      revision: z.number().int(),
      approve: z.literal(false),
      reason: z.string().trim().min(1).max(200),
    }),
  ]),
  remove: z.strictObject({ id }),
  block: z.strictObject({ id, blocked: z.boolean() }),
} satisfies {
  [K in keyof Actions]: z.ZodType<Actions[K]>
}

type Answer = [body: unknown, status?: number]

export async function admin(request: Request, env: Env, url: URL): Promise<Answer> {
  const people = new People(env.LESSONS)
  const token = cookie(request, SESSION)
  const person = token ? await people.bySession(token) : null
  if (url.pathname === "/api/me")
    return [
      (person && {
        name: person.name,
        login: person.login,
        avatar: person.avatar,
        admin: isAdmin(env, person.id),
      }) satisfies Me,
    ]
  if (!person || !isAdmin(env, person.id)) return [{ error: "Not allowed" }, 403]

  const store = new LessonStore(env.LESSONS)
  const name = url.pathname.slice("/api/admin/".length)
  if (request.method === "GET") {
    if (name === "people")
      return [
        await people.list(
          url.searchParams.get("q")?.trim().slice(0, 80) ?? "",
          Math.max(0, Math.trunc(Number(url.searchParams.get("after"))) || 0),
          PAGE,
        ),
      ]
    if (name === "library")
      return [
        toPage(
          await store.library({
            query: url.searchParams.get("q")?.trim().slice(0, 80) || undefined,
            after: url.searchParams.get("after")?.slice(0, 120) || undefined,
            limit: PAGE,
          }),
        ),
      ]
    if (name === "reach")
      return [await new Reach(env.LESSONS).list(Math.max(0, Math.trunc(Number(url.searchParams.get("days"))) || 0))]
    if (name === "waiting") {
      const queue = await store.waiting(PAGE)
      const askers = new Map(
        (await Promise.all([...new Set(queue.map((l) => l.userId))].map((p) => people.get(p)))).map((p) => [p?.id, p]),
      )
      return [
        queue.map((l) => ({
          lesson: toSummary(l),
          revision: l.revision,
          askedAt: l.askedAt!,
          by: askers.get(l.userId)!,
        })) satisfies WaitingLesson[],
      ]
    }
    return [{ error: "Not found" }, 404]
  }

  if (request.headers.get("Origin") !== url.origin) return [{ error: "Not allowed" }, 403]
  const body: unknown = await request.json().catch(() => null)
  if (name === "review") {
    const asked = schemas.review.safeParse(body)
    if (!asked.success) return [{ error: "Bad request" }, 400]
    const choice = asked.data
    const done = choice.approve
      ? await store.approve(choice.id, choice.revision)
      : await store.decline(choice.id, choice.revision, choice.reason)
    return done
      ? [{ ok: true }]
      : [{ error: "This lesson changed while you were looking. Open it again before you decide." }, 409]
  }
  if (name === "remove") {
    const asked = schemas.remove.safeParse(body)
    if (!asked.success) return [{ error: "Bad request" }, 400]
    await store.unpublish(asked.data.id)
    return [{ ok: true }]
  }
  if (name === "block") {
    const asked = schemas.block.safeParse(body)
    if (!asked.success) return [{ error: "Bad request" }, 400]
    if (isAdmin(env, asked.data.id)) return [{ error: "An admin can't be blocked." }, 400]
    await people.setBlocked(asked.data.id, asked.data.blocked)
    return [{ ok: true }]
  }
  return [{ error: "Not found" }, 404]
}
