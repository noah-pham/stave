import {
  AuthorizationError,
  authorizationErrorRedirect,
  CimdFetchError,
  type ConsentDescription,
} from "@cloudflare/workers-oauth-provider"
import type { Env, Player } from "./env"
import { askGitHub, CALLBACK, isSetUp, readProfile, secret } from "./github"
import { People } from "./people"

export const SESSION = "__Host-stave"
const VISIT = "__Host-stave-visit"
const WEB = "web."

export const cookie = (request: Request, name: string): string | undefined =>
  request.headers
    .get("Cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1)
const setCookie = (name: string, value: string, seconds: number) =>
  `${name}=${value}; Max-Age=${seconds}; Path=/; Secure; HttpOnly; SameSite=Lax`

const go = (to: string, headers = new Headers()) => {
  headers.set("Location", to)
  headers.set("Cache-Control", "no-store")
  return new Response(null, { status: 302, headers })
}
const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export async function signIn(request: Request, env: Env): Promise<Response> {
  const { pathname, origin, searchParams } = new URL(request.url)
  if (pathname === "/auth/sign-out" && request.method === "POST") {
    if (request.headers.get("Origin") !== origin) return page("<h1>Not allowed</h1>", 403)
    const token = cookie(request, SESSION)
    if (token) await new People(env.LESSONS).endSession(token)
    return new Response(null, { status: 204, headers: { "Set-Cookie": setCookie(SESSION, "", 0) } })
  }
  if (!isSetUp(env)) return page("<h1>Sign-in isn't ready yet</h1><p>Please come back later.</p>", 503)
  try {
    if (pathname === "/authorize") return await consent(request, env, origin)
    if (request.method !== "GET") return page("<h1>Not found</h1>", 405)
    if (pathname === "/auth/sign-in") {
      const state = WEB + secret()
      const verifier = secret()
      return go(
        await askGitHub(env, origin, state, verifier),
        new Headers({ "Set-Cookie": setCookie(VISIT, `${state}~${verifier}`, 600) }),
      )
    }
    if (pathname === CALLBACK)
      return await (searchParams.get("state")?.startsWith(WEB) ? finishWeb : finishAgent)(request, env, origin)
    return page("<h1>Not found</h1>", 404)
  } catch (error) {
    if (error instanceof AuthorizationError && error.redirectTo) return go(error.redirectTo)
    if (error instanceof AuthorizationError)
      return page(`<h1>Can't connect</h1><p>${escape(error.description)}</p><p>Start again from your agent.</p>`, 400)
    if (error instanceof CimdFetchError)
      return page("<h1>Can't connect</h1><p>This app could not be checked. Start again from your agent.</p>", 400)
    console.error("sign-in failed", error)
    return page("<h1>Stave can't sign you in right now</h1><p>Nothing was changed. Please try again later.</p>", 503)
  }
}

async function consent(request: Request, env: Env, origin: string): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER
  if (request.method === "GET") {
    const asked = await oauth.parseAuthRequest(request)
    const details = await oauth.describeConsent(asked)
    const { handle, headers } = await oauth.beginConsent(asked)
    return page(form(details, handle), 200, headers)
  }
  if (request.method !== "POST") return page("<h1>Not found</h1>", 405)
  const data = await request.formData()
  const handle = String(data.get("handle"))
  if (data.get("decision") !== "allow") {
    const denied = await oauth.denyConsent(request, handle)
    return go(denied.redirectTo, denied.headers)
  }
  const approved = await oauth.approveConsent(request, handle, { scope: ["lessons"] })
  const verifier = secret()
  const { state, headers } = await oauth.beginUpstream(approved.request, { data: verifier, headers: approved.headers })
  return go(await askGitHub(env, origin, state, verifier), headers)
}

async function finishAgent(request: Request, env: Env, origin: string): Promise<Response> {
  const { request: asked, data: verifier, headers } = await env.OAUTH_PROVIDER.finishUpstream<string>(request)
  const code = new URL(request.url).searchParams.get("code")
  if (!code) return go(authorizationErrorRedirect(asked, "access_denied"), headers)
  const person = await enter(env, origin, code, verifier)
  if (person instanceof Response) return person
  const { redirectTo } = await env.OAUTH_PROVIDER.completeAuthorization({
    request: asked,
    userId: person,
    metadata: {},
    scope: asked.scope,
    props: { userId: person } satisfies Player,
  })
  return go(redirectTo, headers)
}

async function finishWeb(request: Request, env: Env, origin: string): Promise<Response> {
  const { searchParams } = new URL(request.url)
  const [state, verifier] = cookie(request, VISIT)?.split("~") ?? []
  const home = `${origin}/#/admin`
  const headers = new Headers({ "Set-Cookie": setCookie(VISIT, "", 0) })
  if (!verifier || state !== searchParams.get("state"))
    return page(`<h1>That took too long</h1><p><a href="/#/admin">Try again</a></p>`, 400, headers)
  const code = searchParams.get("code")
  if (!code) return go(home, headers)
  const person = await enter(env, origin, code, verifier)
  if (person instanceof Response) return person
  const { token, seconds } = await new People(env.LESSONS).startSession(person)
  headers.append("Set-Cookie", setCookie(SESSION, token, seconds))
  return go(home, headers)
}

async function enter(env: Env, origin: string, code: string, verifier: string): Promise<string | Response> {
  const profile = await readProfile(env, origin, code, verifier)
  if (!profile)
    return page("<h1>That didn't work</h1><p>GitHub couldn't confirm it was you. Please start again.</p>", 400)
  const result = await new People(env.LESSONS).welcome(profile)
  if (result === "blocked") return page("<h1>This account is blocked</h1><p>It can't be used with Stave.</p>", 403)
  if (result === "too new")
    return page(
      "<h1>Your GitHub account is very new</h1><p>To keep spam out, Stave needs an account that is at least a week old. Please come back in a few days.</p>",
      403,
    )
  return profile.id
}

const MARK = `<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>`

function form(d: ConsentDescription, handle: string): string {
  const who = d.clientDomain
    ? `Published by <strong>${escape(d.clientDomain)}</strong>.`
    : "This app named itself, so the name isn't verified."
  return `<h1>Let ${escape(d.clientName)} make lessons for you?</h1>
<p>It can create, change, share and delete the lessons in your Stave account.</p>
<form method="post">
  <input type="hidden" name="handle" value="${escape(handle)}">
  <button name="decision" value="allow">${MARK}Continue with GitHub</button>
  <button name="decision" value="deny" class="quiet">Don't allow</button>
</form>
<p class="small">New here? This makes your account too. Stave only sees your public GitHub profile.</p>
<p class="small">${who} Access goes to <strong>${escape(d.redirectHost)}</strong>.${
    d.redirectIsLoopback ? " That is an app on this computer: only continue if you just started this yourself." : ""
  }</p>`
}

function page(body: string, status: number, headers = new Headers()): Response {
  headers.set("Content-Type", "text/html; charset=utf-8")
  headers.set("Cache-Control", "no-store")
  headers.set(
    "Content-Security-Policy",
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
  )
  headers.set("Referrer-Policy", "no-referrer")
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect to Stave</title>
<style>
:root{color-scheme:light dark;--paper:#f4efe6;--surface:#fbf8f2;--line:#e4dacb;--ink:#1e1a16;--muted:#6e655a}
@media(prefers-color-scheme:dark){:root{--paper:#17140f;--surface:#211d17;--line:#3a342b;--ink:#f4efe6;--muted:#a89e90}}
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:var(--paper);color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif}
main{box-sizing:border-box;width:min(400px,calc(100% - 32px));margin:24px 0;padding:28px;background:var(--surface);border:1px solid var(--line);border-radius:20px}
h1{margin:0 0 8px;font-size:24px;line-height:1.2;letter-spacing:-.02em;overflow-wrap:anywhere}p{margin:0 0 12px;color:var(--muted)}p:last-child{margin:0}.small{font-size:14px}a{color:var(--ink)}
form{display:grid;gap:8px;margin:24px 0 16px}
button{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:48px;border:0;border-radius:12px;background:var(--ink);color:var(--paper);font:inherit;font-weight:600;cursor:pointer}.quiet{background:none;color:var(--muted)}
</style><main>${body}</main></html>`,
    { status, headers },
  )
}
