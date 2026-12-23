<div align="center">

# Stave

**A patient piano teacher for your music stand.**<br>
Learn any song on your own piano, one small step at a time.

[**Try it: stave.noahpham.me**](https://stave.noahpham.me)

<img src="docs/images/lesson.jpg" alt="A lesson on Für Elise: one short instruction, two tips, and hands on a 3D piano showing the next key" width="820">

</div>

Put your phone on the piano, turn it sideways, and press **Next**. Stave shows you which key, which finger and how long, then waits for you. Free, no account needed.

## What it does

- **One small idea per screen.** Melody first, then the left hand, then both, then the bit you find hard.
- **Shows you the hands.** A 3D piano plays each step with real fingering and a recorded grand piano.
- **Listens to you.** It hears an acoustic piano through the microphone, or a digital one over MIDI, and moves on when you get it right. The sound never leaves your device.
- **Teaches any song you ask for.** Connect your own AI agent and it writes the lesson. Keep it to yourself or share it with everyone.

<img src="docs/images/home.jpg" alt="The Stave homepage: a painted banner above a grid of songs" width="820">

## Ask your agent for a song

Stave is an [MCP](https://modelcontextprotocol.io) server. Add this address to any AI agent that supports remote MCP servers:

```
https://stave.noahpham.me/mcp
```

Then ask: *"Make me a Stave lesson for Clair de Lune."* You sign in with GitHub, and Stave only sees your public profile. [How it works](docs/MCP.md)

## Run it yourself

You need Node 22.13 or newer.

```bash
npm install
npm run dev
```

To put your own copy online, change the name and domain in `cloudflare.config.ts`, then run `npx cf auth login` and `npm run deploy`. It fits Cloudflare's free plan. The lessons work right away. For sign-in and sharing, [add your GitHub keys and make yourself the admin](docs/MCP.md#github-sign-in-setup).

## How it's built

React, Vite and Tailwind, with three.js for the piano and TensorFlow.js for listening. One Cloudflare Worker serves the lessons and the agent tools.

| Folder | What's inside |
|---|---|
| `src/lessons` | The lesson format, its checks, and the built-in songs |
| `src/features` | The homepage, the lesson player, the listening setup and the admin page |
| `src/listen` | Hearing which keys you press |
| `src/components/piano` | The 3D piano and the flat keyboard |
| `src/vendor/openpiano` | [OpenPiano](https://github.com/qiao/openpiano), which the 3D piano is built on |
| `worker` | The API, sign-in and agent tools |

More detail: [scope and design](docs/SCOPE.md), [listening](docs/LISTENING-V3.md), [agents](docs/MCP.md).

## Help out

New songs, bug reports and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

[MIT licence](LICENSE). Stave stands on the work of others: see the [credits](CREDITS.md).
