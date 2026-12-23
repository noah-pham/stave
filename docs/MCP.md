# Lessons made by agents

People connect their own AI agent to Stave and ask for a song. The agent writes the lesson, Stave checks it and gives back a link. Sharing it in the public library is one more request.

## Connect

Address: `https://stave.noahpham.me/mcp`

- **Chat apps**: look for connectors in the settings, add a custom one, and paste the address.
- **Coding agents**: add it as a remote (HTTP) MCP server called `stave`, then sign in when asked.
- **Anything else**: any client that supports remote MCP servers with OAuth.

A page opens to continue with GitHub. That also makes the account. Stave asks GitHub for no permissions, so it only sees the public profile.

The skill `skills/stave-lessons` tells an agent when and how to use the tools. It works without the skill too: the server sends the same guide.

## How it fits together

| Part | Where | Why |
|---|---|---|
| Draft format | `src/lessons/authoring/schema.ts` | Each phrase is written once and steps point at it, so right hand alone and hands together can't disagree |
| Notation | `notation.ts` | `Cm=C3+Eb3+G3:2`: short to write, and bar lines let the rhythm be checked |
| Review | `review.ts` | Errors stop a save: unreadable notes, bars that don't add up, dead ends. Advice covers teaching: too much at once, hands together too soon, long text, musician's words |
| Compiler | `compile.ts` | Draft to the lesson the player shows. Runs on read, so fixes reach old lessons |
| Tools | `worker/mcp.ts` | Seven tools, and an eighth for admins. Stateless: a fresh server for each request, no sessions |
| Guide | `worker/guide/*.md` | What agents read. Change it here and every agent gets it at once |
| Sign-in | `worker/signin.ts`, `github.ts` | OAuth for agents, GitHub for people |
| Admin page | `src/features/admin`, `worker/admin.ts`, `people.ts` | Approve lessons, remove them, block people |
| Storage | `worker/store.ts`, `db.ts` | D1: people, sessions, lessons, reviews. Tables are created on first use |

The app reads `GET /api/lessons?q=&level=&after=` (published lessons, 24 a page) and `GET /api/lessons/<id>`.

**What the checks can't do:** tell a wrong note from a right one. The server returns an outline to compare with the score, and the guide tells agents to say when they are unsure.

## Who can do what

- Anyone can read published lessons, and any lesson whose link they have. Links can't be guessed.
- Only its owner can change, publish or delete a lesson. New lessons stay link-only until the owner asks to share them and an admin says yes.
- The homepage list can be up to a minute old, so a removed lesson or a blocked person can stay on it that long.
- Changing a shared lesson takes it out of the library until an admin approves the new version.
- Limits per account: 20 changes a minute, 50 lessons, 5 waiting for approval. Per network: 120 reads and 20 sign-ins a minute, and a daily limit on new connections (`worker/visits.ts`), so one network can't use up the day's KV writes.
- A lesson can hold about 100,000 characters of music, counting every repeat.
- A GitHub account must be a week old to join, which stops most throwaway accounts.
- **Admins** open `https://stave.noahpham.me/#/admin` to approve or decline lessons, take them out of the library, and block people. Their agent can do the approving too ("what's waiting on Stave?"). Their own lessons need no approval.
- Blocking someone stops their agent and hides all their lessons. Unblocking brings everything back.
- Admins are listed in `ADMINS` in `cloudflare.config.ts` as `gh` and the GitHub account number, which stays the same when someone changes their user name.

## GitHub sign-in setup

Once, by the owner of the site:

1. On GitHub, [make an OAuth app](https://github.com/settings/applications/new) with the callback address `https://stave.noahpham.me/auth/callback`.
2. In Cloudflare, open the `stave` Worker, Settings, Variables and Secrets, and add two secrets: `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.

For your own copy, use your own address in step 1, and put your own account number in `ADMINS`. You find it at `https://api.github.com/users/YOUR-NAME`, as `id`.

Until both secrets are there, the sign-in page says it isn't ready. They are left out of `cloudflare.config.ts` on purpose: a secret declared there but not set stops the deploy.

## Cost

On Cloudflare's free plan nothing here can be charged. Past a daily limit (100,000 Worker requests, 1,000 KV writes, 100,000 D1 rows written) those requests fail until midnight UTC. KV writes run out first: connecting an agent takes about seven, so roughly 140 new agents a day. Pages and images don't count, so the app and its built-in lessons keep working. On a paid plan, set a [spending limit](https://developers.cloudflare.com/workers/platform/pricing/).

## Teaching choices, and what they rest on

| Rule | Basis |
|---|---|
| Fix errors at their source and slow down before the hard spot | [Study of 17 pianists](https://musicmark.org.uk/news/8-things-top-practicers-do-differently): the best results went with fewer wrong tries, not more practice |
| Hands together soon, part by part | The same study: top players joined hands early. Teaching one hand first is our choice for beginners, following the Succession video |
| Small parts, cut at hand moves; practise the join | [Chunking, as piano teachers use it](https://topmusic.co/tortoise-and-hare-chunking/) |
| Simplify by changing as little as possible | [University of Texas practice tips](https://cml.music.utexas.edu/online-resources/intelligent-music-practice/10-tips-for-effective-practice) |
| Return to earlier parts in check-ins | [Mixing practice may help](https://pmc.ncbi.nlm.nih.gov/articles/PMC4989027), but that study had 10 players and most results were not significant |
| Very little text, one thing per screen | Our own learning, and the Succession lesson |

The limits per level (8 notes for a beginner's first part, and so on) are our judgement, not research.

## Check it

`npm test` covers the format and the checks. `scripts/mcp-check.mjs` signs in with a real browser, uses every tool and the admin page, against a local server only. It plays GitHub itself, and needs Playwright:

```bash
STAVE_FAKE_GITHUB=http://localhost:9998 npm run build && npx vite preview --port 4173
node scripts/mcp-check.mjs http://localhost:4173
```

Set `SHOTS=<folder>` to also save pictures of the admin page.

Cloudflare's branch previews have no database: only a real deploy creates it. On a preview the page works and shows the built-in lessons, but shared lessons and sign-in don't.

Built on: [MCP on Cloudflare](https://developers.cloudflare.com/agents/model-context-protocol/apis/handler-api/index.md).
