<a href="https://stave.noahpham.me"><img width="100%" src="docs/images/meet-stave.webp" alt="Meet Stave: a Für Elise lesson on a computer screen, with two hands on a piano showing the next keys, over a painted summer hillside" /></a>
<br />
<br />

<p align="left">
  <a href="https://github.com/noah-pham/stave/actions/workflows/ci.yml"><img alt="Checks" src="https://img.shields.io/github/actions/workflow/status/noah-pham/stave/ci.yml?branch=main&label=checks&style=flat-square" /></a>
  &nbsp;
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-5f7327?style=flat-square" /></a>
  &nbsp;
  <a href="docs/MCP.md"><img alt="Works with AI agents over MCP" src="https://img.shields.io/badge/AI_agents-MCP-2f62d9?style=flat-square" /></a>
  &nbsp;
  <a href="CONTRIBUTING.md"><img alt="Pull requests welcome" src="https://img.shields.io/badge/pull_requests-welcome-b5581a?style=flat-square" /></a>
</p>
<hr/>
<h4>
<a href="https://stave.noahpham.me"><strong>Start playing</strong></a>&nbsp;·&nbsp;<a href="#bring-your-own-song"><strong>Ask for a song</strong></a>&nbsp;·&nbsp;<a href="#run-it-yourself"><strong>Run it yourself</strong></a>&nbsp;·&nbsp;<a href="https://github.com/noah-pham/stave/issues"><strong>Report a problem</strong></a>
</h4>
<hr/>

Stave teaches you to play real songs on your own piano, one key and one finger at a time, even if you've never touched a piano before.

I'm a complete beginner, and I wanted to play without having to learn everything from scratch first. I was following YouTube videos at 0.25x speed and pausing every few seconds, which got pretty annoying after a while, so I ended up making this.

- Every step teaches one small thing, and you practise each hand on its own before you put them together
- 3D hands show you which finger goes on which key, and how to move between them
- It listens while you play and moves on when you get it right
- You can ask your own AI agent for a song that isn't there yet, and share it once it's good
- It works on your phone or your laptop, and it's free

## Quickstart

Open [**stave.noahpham.me**](https://stave.noahpham.me), put your phone or laptop on the piano, and pick a song. You don't need an account to play. If it's your first one, start with *Für Elise*, which begins by helping you find middle C.

## See where your fingers go

<p>
  <img width="100%" src="docs/images/which-finger.webp" alt="Two 3D hands on a piano. A green key is labelled left hand, pinky, and an orange key is labelled right hand, thumb" />
</p>

When you're new, the hard part is knowing which hand and which finger go where. Stave puts 3D hands on the keys, so you can see how to move before you try it yourself. The right hand is always orange and the left hand is always green, and you can hear any step slowly or at normal speed.

## Keep your hands on the piano

<p>
  <img width="100%" src="docs/images/it-hears-you.webp" alt="A Für Elise lesson on an iPhone with the microphone on. The first note is done and D sharp is next" />
</p>

Turn on the microphone and you can keep your hands on the piano, because Stave moves on when it hears the right key. It works out the notes with Spotify's [Basic Pitch](https://github.com/spotify/basic-pitch-ts), and a small model I trained tells the piano apart from someone talking next to you. If you have a digital piano, you can connect it over MIDI instead.

## Bring your own song

<p>
  <img width="100%" src="docs/images/ask-for-any-song.webp" alt="A message that says Make me a Stave lesson for Clair de Lune, answered with a lesson card for Clair de Lune by Claude Debussy" />
</p>

If the song you want isn't there yet, your AI agent can write the lesson for you. Add Stave to any agent that supports remote [MCP](https://modelcontextprotocol.io) servers:

```text
https://stave.noahpham.me/mcp
```

Sign in with GitHub when it asks, then tell it what you'd like to play:

```text
Make me a Stave lesson for Clair de Lune.
```

You get a link that opens the lesson in Stave. It works best if you give your agent the sheet music or a MIDI file, because Stave can check that the bars add up but not that every note is the right one. Only people with the link can open your lesson until you ask to share it with everyone. [Connecting an agent](docs/MCP.md#connect) has more detail.

## Run it yourself

You need Node 22.13 or newer.

```bash
git clone https://github.com/noah-pham/stave.git
cd stave
npm install
npm run dev
```

To put your own copy online with Cloudflare, change the name and domain in `cloudflare.config.ts`, then run:

```bash
npx cf auth login
npm run deploy
```

It fits on the free plan, and the lessons work right away. Signing in and sharing songs need [GitHub keys of your own](docs/MCP.md#github-sign-in-setup).

## How it's built

Stave uses React, Vite and Tailwind, with three.js for the piano and TensorFlow.js for listening. One Cloudflare Worker serves the site, the shared songs and the agent tools.

- [`src/lessons`](src/lessons) has the lesson format and the built-in songs
- [`src/features`](src/features) has the homepage and the lesson player
- [`src/listen`](src/listen) works out which keys you press
- [`src/components/piano`](src/components/piano) draws the piano and the hands
- [`worker`](worker) runs sign-in, sharing and the agent tools

To go deeper, read about [the design](docs/SCOPE.md), [the listening](docs/LISTENING-V3.md) or [the agent tools](docs/MCP.md).

## Contributing

New songs, bug reports and fixes are all welcome, and [CONTRIBUTING.md](CONTRIBUTING.md) shows you how to start. If something goes wrong while you're playing, [open an issue](https://github.com/noah-pham/stave/issues) and say which song and step you were on.

## Credits

The 3D piano is built on [OpenPiano](https://github.com/qiao/openpiano), and the sound comes from the Salamander Grand Piano recordings by Alexander Holm. Everyone else whose work is in here is listed in the [credits](CREDITS.md).

Stave's own code is under the [MIT licence](LICENSE). The songs and the borrowed parts keep their own.
