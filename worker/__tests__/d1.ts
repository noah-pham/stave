import { DatabaseSync, type SQLInputValue } from "node:sqlite"

export function d1(): D1Database {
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
