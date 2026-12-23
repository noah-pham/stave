import * as z from "zod"
import type { LessonReach } from "@/features/admin/types"
import { getLesson } from "@/lessons"
import { STAGES, type Stage } from "@/lessons/reach"
import { open } from "./db"

export const DAILY_COUNTS = 40_000
const MAX_BODY = 300
const BOTS = /bot|crawl|spider|slurp|headless|preview|lighthouse|facebookexternalhit|python|curl|wget/i

const reportSchema = z.strictObject({
  lesson: z.string().regex(/^[a-z0-9-]{1,64}$/),
  stages: z.array(z.enum(STAGES)).min(1).max(STAGES.length),
})

const parse = (text: string) => {
  try {
    return reportSchema.safeParse(text.length > MAX_BODY ? null : JSON.parse(text))
  } catch {
    return reportSchema.safeParse(null)
  }
}

const today = () => new Date().toISOString().slice(0, 10)
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)

export class Reach {
  private readonly raw: D1Database

  constructor(raw: D1Database) {
    this.raw = raw
  }

  async count(lesson: string, stages: Stage[], limit = DAILY_COUNTS): Promise<boolean> {
    const db = await open(this.raw)
    const { meta } = await db
      .prepare(
        `INSERT INTO reach (day, lesson, reports, ${STAGES.join(", ")})
         SELECT ?1, ?2, 1, ${STAGES.map((_, i) => `?${i + 5}`).join(", ")}
         WHERE (?3 OR EXISTS (SELECT 1 FROM lessons WHERE id = ?2 AND published_at IS NOT NULL))
         AND (SELECT COALESCE(SUM(reports), 0) FROM reach WHERE day = ?1) < ?4
         ON CONFLICT (day, lesson) DO UPDATE SET reports = reports + 1,
         ${STAGES.map((s) => `${s} = ${s} + excluded.${s}`).join(", ")}`,
      )
      .bind(today(), lesson, getLesson(lesson) ? 1 : 0, limit, ...STAGES.map((s) => (stages.includes(s) ? 1 : 0)))
      .run()
    return meta.changes > 0
  }

  async list(days: number): Promise<LessonReach[]> {
    const db = await open(this.raw)
    const { results } = await db
      .prepare(
        `SELECT r.lesson, l.title, ${STAGES.map((s) => `SUM(r.${s}) AS ${s}`).join(", ")}
         FROM reach r LEFT JOIN lessons l ON l.id = r.lesson WHERE r.day >= ?
         GROUP BY r.lesson ORDER BY SUM(r.opened) DESC, r.lesson LIMIT 100`,
      )
      .bind(days ? daysAgo(days - 1) : "")
      .all<Record<Stage, number> & { lesson: string; title: string | null }>()
    return results.map(({ lesson, title, ...counts }) => ({
      lesson,
      title: getLesson(lesson)?.title ?? title,
      counts,
    }))
  }
}

export async function countReach(request: Request, db: D1Database, origin: string): Promise<number> {
  if (request.headers.get("Origin") !== origin) return 403
  if (BOTS.test(request.headers.get("User-Agent") ?? "bot")) return 204
  if (Number(request.headers.get("Content-Length")) > MAX_BODY) return 400
  const report = parse(await request.text())
  if (!report.success) return 400
  await new Reach(db).count(report.data.lesson, report.data.stages)
  return 204
}
