import assert from "node:assert/strict"
import { createHash, randomBytes } from "node:crypto"
import { createServer } from "node:http"
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client"

const origin = process.argv[2] ?? "http://localhost:4173"
const redirect = "http://localhost:9999/callback"
const at = (path) => new URL(path, origin)

const refused = await fetch(at("/mcp"), { method: "POST", body: "{}", headers: { "Content-Type": "application/json" } })
assert.equal(refused.status, 401, "/mcp must refuse strangers")
const resource = await (
  await fetch(/resource_metadata="([^"]+)"/.exec(refused.headers.get("www-authenticate"))[1])
).json()
assert.equal(resource.resource, `${origin}/mcp`)
const server = await (await fetch(at("/.well-known/oauth-authorization-server"))).json()
assert.ok(server.code_challenge_methods_supported.includes("S256"))
const { client_id } = await (
  await fetch(server.registration_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "Check <script>",
      redirect_uris: [redirect],
      token_endpoint_auth_method: "none",
    }),
  })
).json()
const verifier = randomBytes(32).toString("base64url")
const ask = new URL(server.authorization_endpoint)
ask.search = new URLSearchParams({
  response_type: "code",
  client_id,
  redirect_uri: redirect,
  state: "s",
  scope: "lessons",
  resource: `${origin}/mcp`,
  code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  code_challenge_method: "S256",
})
const old = "2020-01-01T00:00:00Z"
const run = Date.now()
const PEOPLE = {
  ada: { id: run, login: `ada-${run}`, name: "  Ada\u202e  Test ", avatar_url: "", created_at: old },
  bob: { id: run + 1, login: "bob", name: null, avatar_url: "", created_at: old },
  fresh: { id: run + 2, login: "fresh", name: "Fresh", avatar_url: "", created_at: new Date().toISOString() },
  admin: { id: 137921741, login: "admin", name: "Admin", avatar_url: "", created_at: old },
}
let visitor = "ada"
const codes = new Map()
const github = createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost:9998")
  const send = (body) => response.setHeader("Content-Type", "application/json").end(JSON.stringify(body))
  if (url.pathname === "/login/oauth/authorize") {
    const q = url.searchParams
    assert.equal(q.get("redirect_uri"), `${origin}/auth/callback`)
    assert.equal(q.get("scope"), null, "ask GitHub for nothing")
    const back = new URL(q.get("redirect_uri"))
    back.searchParams.set("state", q.get("state"))
    if (visitor === "nobody") back.searchParams.set("error", "access_denied")
    else {
      const code = randomBytes(8).toString("hex")
      codes.set(code, { who: visitor, challenge: q.get("code_challenge") })
      back.searchParams.set("code", code)
    }
    return response.writeHead(302, { Location: back.href }).end()
  }
  if (url.pathname === "/login/oauth/access_token") {
    let body = ""
    for await (const chunk of request) body += chunk
    const q = new URLSearchParams(body)
    const found = codes.get(q.get("code"))
    codes.delete(q.get("code"))
    const proven = found?.challenge === createHash("sha256").update(q.get("code_verifier")).digest("base64url")
    return send(proven ? { access_token: found.who } : { error: "bad_verification_code" })
  }
  send(PEOPLE[request.headers.authorization.replace("Bearer ", "")])
}).listen(9998)
let landed
const callback = createServer((request, response) => {
  if (request.url.startsWith("/callback")) landed = new URL(request.url, redirect)
  response.end("ok")
}).listen(9999)
const { default: playwright } = await import("playwright")
const browser = await playwright.chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
const page = await (await browser.newContext()).newPage()
const signIn = async (who, press = "Continue with GitHub") => {
  visitor = who
  landed = undefined
  await page.goto(ask.href)
  await page.click(`text=${press}`)
  await page.waitForLoadState()
  return landed?.searchParams
}
await page.goto(ask.href)
assert.equal(
  await page.locator("h1").textContent(),
  "Let Check <script> make lessons for you?",
  "the client's name must be shown as text",
)
if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/connect.png` })
assert.equal((await signIn("ada", "Don't allow")).get("error"), "access_denied")
assert.equal((await signIn("nobody")).get("error"), "access_denied")
assert.equal(await signIn("fresh"), undefined, "a brand new GitHub account must not get in")
assert.match(await page.locator("h1").textContent(), /very new/)
const code = (await signIn("ada")).get("code")
assert.ok(code)
const otherCode = (await signIn("bob")).get("code")
await page.goto(`${origin}/auth/callback?state=web.made-up&code=x`)
assert.match(await page.locator("h1").textContent(), /too long/)
const trade = async (grant) =>
  (
    await fetch(server.token_endpoint, {
      method: "POST",
      body: new URLSearchParams({
        client_id,
        redirect_uri: redirect,
        code_verifier: verifier,
        resource: `${origin}/mcp`,
        grant_type: "authorization_code",
        ...grant,
      }),
    })
  ).json()
const token = await trade({ code })
assert.ok(token.access_token && token.refresh_token, JSON.stringify(token))

const connect = async ({ access_token }) => {
  const client = new Client({ name: "check", version: "1.0.0" })
  await client.connect(
    new StreamableHTTPClientTransport(at("/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${access_token}` } },
    }),
  )
  const call = async (name, args = {}) => {
    const r = await client.callTool({ name, arguments: args })
    return { error: !!r.isError, text: r.content[0].text }
  }
  return { client, call }
}
const { client, call } = await connect(token)
const other = await connect(await trade({ code: otherCode }))
const { tools } = await client.listTools()
assert.equal(tools.length, 7)
for (const topic of ["start", "notation", "teaching"])
  assert.ok((await call("stave_get_guide", { topic })).text.length > 1000, topic)
const draft = JSON.parse((await call("stave_get_guide", { topic: "example" })).text.replace(/^[^{]+/, ""))

const broken = await call("stave_create_lesson", { ...draft, phrases: { ...draft.phrases, hum: { rh: "H4:1" } } })
assert.ok(broken.error && broken.text.includes("H4"), broken.text)
const made = await call("stave_create_lesson", draft)
assert.ok(!made.error, made.text)
const id = /#\/lesson\/([\w-]+)/.exec(made.text)[1]
const lesson = async () => fetch(at(`/api/lessons/${id}`))
assert.equal((await (await lesson()).json()).title, "Ode to Joy")
const search = async (q) => (await (await fetch(at(`/api/lessons?${new URLSearchParams(q)}`))).json()).lessons
const listed = async () =>
  (await search({ after: `9999-${randomBytes(4).toString("hex")}~x` })).some((l) => l.id === id)
assert.equal(await listed(), false, "a new lesson must stay out of the library")

assert.match((await call("stave_update_lesson", { id, revision: 1, info: { tempo: 80 } })).text, /revision 2/)
assert.ok(
  (await call("stave_update_lesson", { id, revision: 1, info: { tempo: 90 } })).error,
  "a stale revision must be refused",
)
assert.ok(
  (await call("stave_update_lesson", { id, revision: 2, chapter_order: ["one-voice"] })).error,
  "removing a chapter others link to must be refused",
)
assert.equal((await (await lesson()).json()).tempo, 80)
assert.match((await call("stave_get_lesson", { id })).text, /"revision":2/)
assert.match((await call("stave_list_lessons")).text, new RegExp(id))
assert.match((await call("stave_publish_lesson", { id, published: true })).text, /^Asked/)
assert.equal(await listed(), false, "a lesson must not reach the library without approval")
assert.match((await call("stave_list_lessons")).text, /waiting for approval/)
const queue = await call("stave_list_lessons", { from: "waiting" })
assert.ok(queue.error, queue.text)
assert.ok(
  !(await client.listTools()).tools.some((t) => t.name === "stave_review_lesson"),
  "only the admin gets the review tool",
)
assert.equal((await search({ q: "%" })).length, 0, "search must treat % as a plain character")

assert.match((await other.call("stave_get_lesson", { id })).text, /"yours":false/)
assert.match((await other.call("stave_list_lessons")).text, /No lessons yet/)
for (const [name, args] of [
  ["stave_update_lesson", { id, revision: 2, info: { tempo: 1e2 } }],
  ["stave_publish_lesson", { id, published: false }],
  ["stave_delete_lesson", { id }],
])
  assert.match((await other.call(name, args)).text, /belongs to someone else/, name)
const asStranger = async (path, init) => (await fetch(at(path), init)).status
assert.equal(await asStranger("/api/admin/people"), 403)
assert.equal(await asStranger("/api/admin/review", { method: "POST", headers: { Origin: origin }, body: "{}" }), 403)
const enter = async (who) => {
  visitor = who
  await page.goto(`${origin}/#/admin`)
  await page.click("text=Continue with GitHub")
}
await page.setViewportSize({ width: 390, height: 844 })
const errors = []
page.on("pageerror", (e) => errors.push(e.message))
const shot = async (name) => {
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    `${name} must fit the screen`,
  )
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, animations: "disabled" })
}
await enter("bob")
await page.getByText("signed in as bob").waitFor()
assert.equal(
  await page.evaluate(() => fetch("/api/admin/people").then((r) => r.status)),
  403,
  "only the admin may read people",
)
await page.click("text=Sign out")
await page.getByText("Stave admin").waitFor()
await shot("door")
await enter("admin")
const row = page.getByRole("listitem").filter({ hasText: "Ada Test" })
await row.waitFor()
await shot("waiting")
await row.getByRole("button", { name: "Decline" }).click()
await page.getByRole("button", { name: "Some notes are wrong" }).click()
await shot("decline")
await page.getByRole("button", { name: "Decline" }).click()
await page.getByText("All done").waitFor()
assert.match((await call("stave_list_lessons")).text, /not approved: Some notes are wrong/)
await call("stave_publish_lesson", { id, published: true })
await page.reload()
await row.waitFor()
await call("stave_update_lesson", { id, revision: 2, info: { tempo: 84 } })
await row.getByRole("button", { name: "Approve" }).click()
await page.getByText("changed while you were looking").waitFor()
assert.equal(await listed(), false)
await page.reload()
await row.getByRole("button", { name: "Approve" }).click()
await page.getByText("All done").waitFor()
const card = (await search({ q: "beethoven", level: "beginner" })).find((l) => l.id === id)
assert.equal(card.sharedBy, "Ada Test")
assert.equal(card.steps, 13)
assert.ok(card.publishedAt)
await page.getByRole("tab", { name: "Library" }).click()
await row.waitFor()
await shot("library")
const tell = (body, headers) =>
  asStranger("/api/progress", {
    method: "POST",
    headers: { Origin: origin, "User-Agent": "Mozilla/5.0", ...headers },
    body: JSON.stringify(body),
  })
assert.equal(await tell({ lesson: id, stages: ["opened", "started"] }), 204)
assert.equal(await tell({ lesson: id, stages: ["opened"] }), 204)
assert.equal(await tell({ lesson: id, stages: ["opened"] }, { "User-Agent": "Googlebot" }), 204)
assert.equal(await tell({ lesson: id, stages: ["opened"] }, { Origin: "https://elsewhere.test" }), 403)
assert.equal(await tell({ lesson: id, stages: ["won"] }), 400)
await page.getByRole("tab", { name: "Numbers" }).click()
const reach = page.getByRole("listitem").filter({ hasText: "Ode to Joy" }).first()
await reach.waitFor()
assert.deepEqual(await reach.locator("dd").allTextContents(), ["2", "1", "0", "0", "0", "0"])
await shot("numbers")
await page.getByRole("tab", { name: "People" }).click()
const ada = page.getByRole("listitem").filter({ hasText: `@ada-${run}` })
await ada.waitFor()
await shot("people")
await ada.getByRole("button", { name: "Block" }).click()
await shot("block")
await page.getByRole("alertdialog").getByRole("button", { name: "Block" }).click()
await ada.getByText("Blocked").waitFor()
assert.equal((await lesson()).status, 404, "a blocked person's lessons must disappear")
await assert.rejects(call("stave_list_lessons"), "a blocked person's agent must stop working")
await signIn("ada")
assert.match(await page.locator("h1").textContent(), /blocked/)
await page.goto(`${origin}/#/admin`)
await page.getByRole("tab", { name: "People" }).click()
await ada.getByRole("button", { name: "Unblock" }).click()
await ada.getByRole("button", { name: "Block", exact: true }).waitFor()
assert.equal(await listed(), true)
assert.equal(
  await page.evaluate(() =>
    fetch("/api/admin/block", { method: "POST", body: JSON.stringify({ id: "gh137921741", blocked: true }) }).then(
      (r) => r.status,
    ),
  ),
  400,
)
await page.getByRole("tab", { name: "Library" }).click()
await row.getByRole("button", { name: "Remove" }).click()
await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click()
await page.getByText("Lessons you approve show up here").waitFor()
assert.equal(await listed(), false)
if (process.env.SHOTS) {
  await call("stave_publish_lesson", { id, published: true })
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.emulateMedia({ colorScheme: "dark" })
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await row.waitFor()
  await shot("waiting-laptop-dark")
}
assert.deepEqual(errors, [])

await call("stave_delete_lesson", { id })
assert.equal((await lesson()).status, 404)
await browser.close()
callback.close()
github.close()
await client.close()
await other.client.close()
console.log("Lesson server: all checks passed")
