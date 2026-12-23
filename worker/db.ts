const TABLES = [
  `CREATE TABLE IF NOT EXISTS people (
    id TEXT PRIMARY KEY,
    login TEXT NOT NULL,
    name TEXT NOT NULL,
    avatar TEXT NOT NULL,
    joined_at TEXT NOT NULL,
    seen_at TEXT NOT NULL,
    blocked_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    person_id TEXT NOT NULL,
    expires INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS visits (
    day TEXT NOT NULL,
    door TEXT NOT NULL,
    visitor TEXT NOT NULL,
    times INTEGER NOT NULL,
    PRIMARY KEY (day, door, visitor)
  ) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    revision INTEGER NOT NULL,
    published_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    title TEXT NOT NULL,
    composer TEXT NOT NULL,
    level TEXT NOT NULL,
    draft TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    lesson_id TEXT PRIMARY KEY,
    asked_at TEXT NOT NULL,
    declined TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS reach (
    day TEXT NOT NULL,
    lesson TEXT NOT NULL,
    reports INTEGER NOT NULL,
    opened INTEGER NOT NULL,
    started INTEGER NOT NULL,
    quarter INTEGER NOT NULL,
    half INTEGER NOT NULL,
    most INTEGER NOT NULL,
    finished INTEGER NOT NULL,
    PRIMARY KEY (day, lesson)
  ) WITHOUT ROWID`,
  "CREATE INDEX IF NOT EXISTS people_joined ON people (joined_at DESC, id)",
  "CREATE INDEX IF NOT EXISTS lessons_library ON lessons (published_at DESC, id) WHERE published_at IS NOT NULL",
  "CREATE INDEX IF NOT EXISTS lessons_owner ON lessons (user_id, created_at DESC)",
]

const ready = new WeakMap<D1Database, Promise<unknown>>()

export async function open(db: D1Database): Promise<D1Database> {
  let done = ready.get(db)
  if (!done) {
    done = db.batch(TABLES.map((sql) => db.prepare(sql)))
    ready.set(db, done)
    done.catch(() => ready.delete(db))
  }
  await done
  return db
}

const LETTERS = "abcdefghjkmnpqrstvwxyz23456789"
export function randomId(length: number): string {
  let id = ""
  while (id.length < length)
    for (const b of crypto.getRandomValues(new Uint8Array(length)))
      if (b < 240 && id.length < length) id += LETTERS[b % 30]
  return id
}
