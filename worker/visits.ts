import { open } from "./db"
import type { Env } from "./env"
import { sha256 } from "./github"

export const DAILY_VISITS: Record<string, number> = {
  "/oauth/register": 150,
  "/authorize": 60,
  "/oauth/token": 200,
}

export function network(address: string): string {
  if (!address.includes(":")) return address
  const [head, tail] = address.split("::").map((part) => (part ? part.split(":") : []))
  const zeros = tail ? Array<string>(Math.max(0, 8 - head.length - tail.length)).fill("0") : []
  return [...head, ...zeros, ...(tail ?? [])].slice(0, 4).join(":")
}

export async function mayEnter(env: Env, door: string, from: string): Promise<boolean> {
  const limit = DAILY_VISITS[door]
  if (!limit || env.GITHUB_ORIGIN) return true
  const db = await open(env.LESSONS)
  const day = new Date().toISOString().slice(0, 10)
  const visitor = await sha256(`${day} ${env.GITHUB_CLIENT_SECRET} ${from}`)
  const [, { meta }] = await db.batch([
    db.prepare("DELETE FROM visits WHERE day < ?").bind(day),
    db
      .prepare(
        `INSERT INTO visits (day, door, visitor, times) VALUES (?, ?, ?, 1)
         ON CONFLICT (day, door, visitor) DO UPDATE SET times = times + 1 WHERE times < ?`,
      )
      .bind(day, door, visitor, limit),
  ])
  return meta.changes > 0
}
