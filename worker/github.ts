import type { Env } from "./env"

export type Profile = { id: string; login: string; name: string; avatar: string; createdAt: string }

const NAME_MAX = 40
export const cleanName = (name: string): string =>
  name
    .normalize("NFC")
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX)

export const CALLBACK = "/auth/callback"

export const isSetUp = (env: Env) => !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET)

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
export const secret = () => base64url(crypto.getRandomValues(new Uint8Array(32)))
export const sha256 = async (text: string) =>
  base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))))

export async function askGitHub(env: Env, origin: string, state: string, verifier: string): Promise<string> {
  const url = new URL("/login/oauth/authorize", env.GITHUB_ORIGIN ?? "https://github.com")
  url.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID!,
    redirect_uri: origin + CALLBACK,
    state,
    code_challenge: await sha256(verifier),
    code_challenge_method: "S256",
  }).toString()
  return url.href
}

export async function readProfile(env: Env, origin: string, code: string, verifier: string): Promise<Profile | null> {
  const headers = { Accept: "application/json", "User-Agent": "Stave" }
  const answer = await fetch(new URL("/login/oauth/access_token", env.GITHUB_ORIGIN ?? "https://github.com"), {
    method: "POST",
    headers,
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID!,
      client_secret: env.GITHUB_CLIENT_SECRET!,
      code,
      redirect_uri: origin + CALLBACK,
      code_verifier: verifier,
    }),
  })
  const { access_token, error } = await answer.json<{ access_token?: string; error?: string }>()
  if (!access_token) {
    console.warn("github refused", error)
    return null
  }
  const user = await fetch(new URL("/user", env.GITHUB_ORIGIN ?? "https://api.github.com"), {
    headers: { ...headers, Authorization: `Bearer ${access_token}` },
  })
  if (!user.ok) return null
  const u = await user.json<{
    id: number
    login: string
    name: string | null
    avatar_url: string
    created_at: string
  }>()
  return {
    id: `gh${u.id}`,
    login: u.login,
    name: cleanName(u.name ?? "") || u.login,
    avatar: u.avatar_url,
    createdAt: u.created_at,
  }
}
