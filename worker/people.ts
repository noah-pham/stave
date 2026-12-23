import type { Person, PeoplePage } from "@/features/admin/types"
import { open } from "./db"
import { secret, sha256, type Profile } from "./github"

const MIN_ACCOUNT_DAYS = 7
const SESSION_DAYS = 30
const DAY = 86_400_000

type Row = {
  id: string
  login: string
  name: string
  avatar: string
  joined_at: string
  seen_at: string
  blocked_at: string | null
  lessons: number
  shared: number
}

const SELECT = `SELECT p.*,
  (SELECT COUNT(*) FROM lessons WHERE user_id = p.id) AS lessons,
  (SELECT COUNT(*) FROM lessons WHERE user_id = p.id AND published_at IS NOT NULL) AS shared
  FROM people p`

const read = (r: Row): Person => ({
  id: r.id,
  login: r.login,
  name: r.name,
  avatar: r.avatar,
  joinedAt: r.joined_at,
  seenAt: r.seen_at,
  blocked: r.blocked_at !== null,
  lessons: r.lessons,
  shared: r.shared,
})

export class People {
  private readonly raw: D1Database

  constructor(raw: D1Database) {
    this.raw = raw
  }

  async welcome(p: Profile): Promise<"ok" | "blocked" | "too new"> {
    const db = await open(this.raw)
    const known = await this.get(p.id)
    if (known?.blocked) return "blocked"
    if (!known && Date.now() - Date.parse(p.createdAt) < MIN_ACCOUNT_DAYS * DAY) return "too new"
    const now = new Date().toISOString()
    await db
      .prepare(
        `INSERT INTO people (id, login, name, avatar, joined_at, seen_at) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET login = excluded.login, name = excluded.name, avatar = excluded.avatar, seen_at = excluded.seen_at`,
      )
      .bind(p.id, p.login, p.name, p.avatar, now, now)
      .run()
    return "ok"
  }

  async get(id: string): Promise<Person | null> {
    const db = await open(this.raw)
    const row = await db.prepare(`${SELECT} WHERE p.id = ?`).bind(id).first<Row>()
    return row && read(row)
  }

  async list(query: string, after: number, limit: number): Promise<PeoplePage> {
    const db = await open(this.raw)
    const like = `%${query.replace(/[\\%_]/g, "\\$&")}%`
    const { results } = await db
      .prepare(
        `${SELECT} WHERE p.login LIKE ? ESCAPE '\\' OR p.name LIKE ? ESCAPE '\\' ORDER BY p.joined_at DESC, p.id LIMIT ? OFFSET ?`,
      )
      .bind(like, like, limit + 1, after)
      .all<Row>()
    return { people: results.slice(0, limit).map(read), next: results.length > limit ? after + limit : null }
  }

  async setBlocked(id: string, blocked: boolean): Promise<void> {
    const db = await open(this.raw)
    await db.batch([
      db.prepare("UPDATE people SET blocked_at = ? WHERE id = ?").bind(blocked ? new Date().toISOString() : null, id),
      ...(blocked ? [db.prepare("DELETE FROM sessions WHERE person_id = ?").bind(id)] : []),
    ])
  }

  async startSession(id: string): Promise<{ token: string; seconds: number }> {
    const db = await open(this.raw)
    const token = secret()
    await db.batch([
      db.prepare("DELETE FROM sessions WHERE expires < ?").bind(Date.now()),
      db
        .prepare("INSERT INTO sessions (id, person_id, expires) VALUES (?, ?, ?)")
        .bind(await sha256(token), id, Date.now() + SESSION_DAYS * DAY),
    ])
    return { token, seconds: (SESSION_DAYS * DAY) / 1000 }
  }

  async bySession(token: string): Promise<Person | null> {
    const db = await open(this.raw)
    const row = await db
      .prepare(
        `${SELECT} JOIN sessions s ON s.person_id = p.id WHERE s.id = ? AND s.expires >= ? AND p.blocked_at IS NULL`,
      )
      .bind(await sha256(token), Date.now())
      .first<Row>()
    return row && read(row)
  }

  async endSession(token: string): Promise<void> {
    const db = await open(this.raw)
    await db
      .prepare("DELETE FROM sessions WHERE id = ?")
      .bind(await sha256(token))
      .run()
  }
}
