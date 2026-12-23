import { compileLesson, describeLesson } from "@/lessons/authoring/compile"
import type { Draft, Level } from "@/lessons/authoring/schema"
import type { LessonPage, LessonSummary } from "@/lessons/library"
import type { Lesson } from "@/lessons/types"
import { open, randomId } from "./db"

export type StoredLesson = {
  id: string
  userId: string
  sharedBy: string
  revision: number
  publishedAt: string | null
  askedAt: string | null
  declined: string | null
  updatedAt: string
  draft: Draft
}

type Row = {
  id: string
  user_id: string
  name: string
  revision: number
  published_at: string | null
  asked_at: string | null
  declined: string | null
  updated_at: string
  draft: string
}

export const LESSONS_PER_PERSON = 50
export const WAITING_PER_PERSON = 5

const SELECT = `SELECT l.id, l.user_id, u.name, l.revision, l.published_at, r.asked_at, r.declined, l.updated_at, l.draft
  FROM lessons l JOIN people u ON u.id = l.user_id AND u.blocked_at IS NULL LEFT JOIN reviews r ON r.lesson_id = l.id`

export class LessonStore {
  private readonly raw: D1Database

  constructor(raw: D1Database) {
    this.raw = raw
  }

  async get(id: string): Promise<StoredLesson | null> {
    const db = await open(this.raw)
    const row = await db.prepare(`${SELECT} WHERE l.id = ?`).bind(id).first<Row>()
    return row && read(row)
  }

  async library(opts: {
    query?: string
    level?: Level
    after?: string
    limit: number
  }): Promise<{ lessons: StoredLesson[]; next: string | null }> {
    const db = await open(this.raw)
    const where = ["l.published_at IS NOT NULL"]
    const values: (string | number)[] = []
    if (opts.query) {
      const like = `%${opts.query.replace(/[\\%_]/g, "\\$&")}%`
      where.push("(l.title LIKE ? ESCAPE '\\' OR l.composer LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\')")
      values.push(like, like, like)
    }
    if (opts.level) {
      where.push("l.level = ?")
      values.push(opts.level)
    }
    const [at, id] = opts.after?.split("~") ?? []
    if (at && id) {
      where.push("(l.published_at < ? OR (l.published_at = ? AND l.id > ?))")
      values.push(at, at, id)
    }
    const { results } = await db
      .prepare(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY l.published_at DESC, l.id LIMIT ?`)
      .bind(...values, opts.limit + 1)
      .all<Row>()
    const page = results.slice(0, opts.limit)
    const last = page.at(-1)
    return {
      lessons: page.map(read),
      next: results.length > page.length && last ? `${last.published_at}~${last.id}` : null,
    }
  }

  async mine(userId: string, limit: number, offset: number): Promise<StoredLesson[]> {
    const db = await open(this.raw)
    const { results } = await db
      .prepare(`${SELECT} WHERE l.user_id = ? ORDER BY l.created_at DESC, l.id LIMIT ? OFFSET ?`)
      .bind(userId, limit, offset)
      .all<Row>()
    return results.map(read)
  }

  async create(userId: string, draft: Draft): Promise<string | null> {
    const db = await open(this.raw)
    const id = `${slug(draft.title)}-${randomId(10)}`
    const now = new Date().toISOString()
    const { meta } = await db
      .prepare(
        `INSERT INTO lessons (id, user_id, revision, created_at, updated_at, title, composer, level, draft)
         SELECT ?, ?, 1, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM lessons WHERE user_id = ?) < ?`,
      )
      .bind(
        id,
        userId,
        now,
        now,
        draft.title,
        draft.composer,
        draft.level,
        JSON.stringify(draft),
        userId,
        LESSONS_PER_PERSON,
      )
      .run()
    return meta.changes > 0 ? id : null
  }

  async save(id: string, revision: number, draft: Draft, trusted: boolean): Promise<boolean> {
    const db = await open(this.raw)
    const now = new Date().toISOString()
    const update = db
      .prepare(
        `UPDATE lessons SET draft = ?, title = ?, composer = ?, level = ?, revision = revision + 1, updated_at = ?
         ${trusted ? "" : ", published_at = NULL"} WHERE id = ? AND revision = ?`,
      )
      .bind(JSON.stringify(draft), draft.title, draft.composer, draft.level, now, id, revision)
    const askAgain = db
      .prepare(
        `INSERT INTO reviews (lesson_id, asked_at) SELECT id, ? FROM lessons WHERE id = ? AND revision = ? AND published_at IS NOT NULL
         ON CONFLICT (lesson_id) DO NOTHING`,
      )
      .bind(now, id, revision)
    const done = await db.batch(trusted ? [update] : [askAgain, update])
    return done[done.length - 1].meta.changes > 0
  }

  async ask(id: string, userId: string): Promise<boolean> {
    const db = await open(this.raw)
    const { meta } = await db
      .prepare(
        `INSERT INTO reviews (lesson_id, asked_at) SELECT ?, ? WHERE (
           SELECT COUNT(*) FROM reviews r JOIN lessons l ON l.id = r.lesson_id WHERE l.user_id = ? AND r.declined IS NULL AND l.id <> ?
         ) < ?
         ON CONFLICT (lesson_id) DO UPDATE SET
           asked_at = CASE WHEN declined IS NULL THEN asked_at ELSE excluded.asked_at END, declined = NULL`,
      )
      .bind(id, new Date().toISOString(), userId, id, WAITING_PER_PERSON)
      .run()
    return meta.changes > 0
  }

  async waiting(limit: number): Promise<StoredLesson[]> {
    const db = await open(this.raw)
    const { results } = await db
      .prepare(`${SELECT} WHERE r.asked_at IS NOT NULL AND r.declined IS NULL ORDER BY r.asked_at, l.id LIMIT ?`)
      .bind(limit)
      .all<Row>()
    return results.map(read)
  }

  async approve(id: string, revision: number): Promise<boolean> {
    const db = await open(this.raw)
    const [{ meta }] = await db.batch([
      db
        .prepare(
          `UPDATE lessons SET published_at = ? WHERE id = ? AND revision = ?
           AND EXISTS (SELECT 1 FROM reviews WHERE lesson_id = lessons.id AND declined IS NULL)`,
        )
        .bind(new Date().toISOString(), id, revision),
      db
        .prepare(
          "DELETE FROM reviews WHERE lesson_id IN (SELECT id FROM lessons WHERE id = ? AND published_at IS NOT NULL)",
        )
        .bind(id),
    ])
    return meta.changes > 0
  }

  async decline(id: string, revision: number, reason: string): Promise<boolean> {
    const db = await open(this.raw)
    const { meta } = await db
      .prepare(
        `UPDATE reviews SET declined = ? WHERE lesson_id = ? AND declined IS NULL
         AND EXISTS (SELECT 1 FROM lessons WHERE id = lesson_id AND revision = ?)`,
      )
      .bind(reason, id, revision)
      .run()
    return meta.changes > 0
  }

  async publish(id: string): Promise<void> {
    const db = await open(this.raw)
    await db.batch([
      db
        .prepare("UPDATE lessons SET published_at = COALESCE(published_at, ?) WHERE id = ?")
        .bind(new Date().toISOString(), id),
      db.prepare("DELETE FROM reviews WHERE lesson_id = ?").bind(id),
    ])
  }

  async unpublish(id: string): Promise<void> {
    const db = await open(this.raw)
    await db.batch([
      db.prepare("UPDATE lessons SET published_at = NULL WHERE id = ?").bind(id),
      db.prepare("DELETE FROM reviews WHERE lesson_id = ?").bind(id),
    ])
  }

  async remove(id: string): Promise<void> {
    const db = await open(this.raw)
    await db.batch([
      db.prepare("DELETE FROM lessons WHERE id = ?").bind(id),
      db.prepare("DELETE FROM reviews WHERE lesson_id = ?").bind(id),
    ])
  }
}

const read = (row: Row): StoredLesson => ({
  id: row.id,
  userId: row.user_id,
  sharedBy: row.name,
  revision: row.revision,
  publishedAt: row.published_at,
  askedAt: row.declined === null ? row.asked_at : null,
  declined: row.declined,
  updatedAt: row.updated_at,
  draft: JSON.parse(row.draft) as Draft,
})

const slug = (title: string) =>
  title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "") || "lesson"

const shared = (s: StoredLesson) => ({ sharedBy: s.sharedBy, ...(s.publishedAt && { publishedAt: s.publishedAt }) })
export const toLesson = (s: StoredLesson): Lesson => ({ ...compileLesson(s.id, s.draft), ...shared(s) })
export const toSummary = (s: StoredLesson): LessonSummary => ({ ...describeLesson(s.id, s.draft), ...shared(s) })
export const toPage = (p: { lessons: StoredLesson[]; next: string | null }): LessonPage => ({
  lessons: p.lessons.map(toSummary),
  next: p.next,
})
