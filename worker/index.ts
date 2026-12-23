import { OAuthProvider } from "@cloudflare/workers-oauth-provider"
import { admin } from "./admin"
import { isAdmin, type Env, type Player } from "./env"
import { mcpHandler } from "./mcp"
import { LEVELS } from "@/lessons/authoring/schema"
import { People } from "./people"
import { countReach } from "./reach"
import { signIn } from "./signin"
import { LessonStore, toLesson, toPage } from "./store"
import { mayEnter, network } from "./visits"

const json = (body: unknown, status = 200, cache = "no-store") =>
  Response.json(body, { status, headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } })

const visitor = (request: Request) => network(request.headers.get("CF-Connecting-IP") ?? "unknown")

async function api(request: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  const { origin, pathname: path, searchParams } = url
  if (path === "/api/progress" && request.method === "POST") {
    if (!(await env.COUNT_LIMIT.limit({ key: visitor(request) })).success) return new Response(null, { status: 429 })
    return new Response(null, { status: await countReach(request, env.LESSONS, origin) })
  }
  const forAdmin = path === "/api/me" || path.startsWith("/api/admin/")
  if (!forAdmin && request.method !== "GET" && request.method !== "HEAD")
    return json({ error: "Method not allowed" }, 405)
  if (!(await env.READ_LIMIT.limit({ key: visitor(request) })).success)
    return json({ error: "Too many requests. Wait a minute." }, 429)
  if (forAdmin) return json(...(await admin(request, env, url)))
  const store = new LessonStore(env.LESSONS)
  if (path === "/api/lessons") {
    const query = searchParams.get("q")?.trim().slice(0, 80) || undefined
    const level = LEVELS.find((l) => l === searchParams.get("level"))
    const after = searchParams.get("after")?.slice(0, 120) || undefined
    const key = new Request(
      `${origin}${path}?${new URLSearchParams({ q: query ?? "", level: level ?? "", after: after ?? "" })}`,
    )
    const cached = await caches.default.match(key)
    if (cached) return cached
    const page = json(toPage(await store.library({ query, level, after, limit: 24 })), 200, "public, max-age=60")
    ctx.waitUntil(caches.default.put(key, page.clone()))
    return page
  }
  const id = /^\/api\/lessons\/([a-z0-9-]{1,64})$/.exec(path)?.[1]
  const lesson = id && (await store.get(id))
  return lesson ? json(toLesson(lesson)) : json({ error: "Lesson not found" }, 404)
}

const providers = new Map<string, OAuthProvider<Env>>()
function providerFor(origin: string): OAuthProvider<Env> {
  let provider = providers.get(origin)
  if (!provider) {
    provider = new OAuthProvider<Env>({
      apiRoute: "/mcp",
      apiHandler: {
        async fetch(request, env, ctx) {
          const person = await new People(env.LESSONS).get((ctx.props as Player).userId)
          if (!person)
            return new Response(null, {
              status: 401,
              headers: {
                "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp", scope="lessons"`,
              },
            })
          if (person.blocked) return json({ error: "This account is blocked" }, 403)
          return mcpHandler(env, person.id, isAdmin(env, person.id), origin).fetch(request)
        },
      },
      defaultHandler: {
        fetch: (request, env) =>
          /^\/auth(orize$|\/)/.test(new URL(request.url).pathname)
            ? signIn(request, env)
            : json({ error: "Not found" }, 404),
      },
      authorizeEndpoint: "/authorize",
      tokenEndpoint: "/oauth/token",
      clientRegistrationEndpoint: "/oauth/register",
      clientIdMetadataDocumentEnabled: true,
      accessTokenTTL: 24 * 60 * 60,
      scopesSupported: ["lessons"],
      requiredScopes: ["lessons"],
      resourceMetadata: { resource: `${origin}/mcp`, authorization_servers: [origin], resource_name: "Stave" },
    })
    providers.set(origin, provider)
  }
  return provider
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname.startsWith("/api/"))
      return api(request, env, ctx, url).catch((error: unknown) => {
        console.error("api failed", error)
        return json({ error: "Lessons can't be reached right now" }, 503)
      })
    const opensDoor =
      url.pathname === "/oauth/register" ||
      url.pathname === "/auth/sign-in" ||
      (url.pathname === "/authorize" && request.method === "GET")
    if (opensDoor && !(await env.SIGN_IN_LIMIT.limit({ key: visitor(request) })).success)
      return json({ error: "Too many tries. Wait a minute." }, 429)
    const enter = async () => {
      if (request.method !== "OPTIONS" && !(await mayEnter(env, url.pathname, visitor(request))))
        return json({ error: "Too many connections from this network today. Try again tomorrow." }, 429)
      return providerFor(url.origin).fetch(request, env, ctx)
    }
    return enter().catch((error: unknown) => {
      console.error("sign-in or tools failed", error)
      return json({ error: "Stave can't be reached right now. Try again later." }, 503)
    })
  },
} satisfies ExportedHandler<Env>
