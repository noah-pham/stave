import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider"

export interface Env {
  LESSONS: D1Database
  OAUTH_KV: KVNamespace
  GITHUB_CLIENT_ID?: string
  GITHUB_CLIENT_SECRET?: string
  GITHUB_ORIGIN?: string
  SIGN_IN_LIMIT: RateLimit
  WRITE_LIMIT: RateLimit
  READ_LIMIT: RateLimit
  COUNT_LIMIT: RateLimit
  ADMINS: string[]
  OAUTH_PROVIDER: OAuthHelpers
}

export const isAdmin = (env: Env, personId: string) => env.ADMINS.includes(personId)

export type Player = { userId: string }
