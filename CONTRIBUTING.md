# Contributing

Thanks for helping. Small pull requests with one idea each are the easiest to say yes to. For anything big, open an issue first.

## Set up

You need Node 22.13 or newer.

```bash
npm install
npm run dev
npm run format
npm run lint && npm test && npm run build
```

`npm run dev -- --host` prints an address you can open on your phone. The microphone needs `localhost` or HTTPS, so listening won't start on that address.

## Add a song

Two ways, and neither needs an app change:

- **With your AI agent:** connect it to Stave and ask for the song. See [docs/MCP.md](docs/MCP.md).
- **In the code:** copy `src/lessons/fur-elise.ts` and add it to `src/lessons/index.ts`. The [teaching guide](worker/guide/teaching.md) and [notation](worker/guide/notation.md) explain the format, and `npm test` checks the music.

Built-in songs must be in the public domain, or yours to share.

## House rules

- **Less on the screen.** One idea per step, one plain sentence, and tips under about 55 characters.
- **Piano keys never change width** between steps. The keyboard slides, it doesn't zoom.
- **Right hand is ochre, left hand is olive**, everywhere.
- **No code comments.** Clear names and small functions instead. Reasons go in the pull request or `docs/`. `src/vendor` is left as its authors wrote it.
- Check anything visible on a phone held sideways, on a laptop, and in dark mode.

## Good to know

- Files in `public/piano`, `stage`, `models` and `tfjs` are cached by browsers for a day (`public/_headers`). If you change one, give it a new name. `/assets` is left uncached on purpose: the rules also apply to "not found" answers, which could stick during a deploy.
- `cloudflare.config.ts` names the live database and sign-in store by id, so a deploy can only attach those two. Branch previews never get the live ids. If you run your own copy of Stave, put your own ids there. A setting changed in the Cloudflare dashboard has to be copied into this file too, or the next deploy stops instead of overwriting it.
- `scripts/mcp-check.mjs` tests sign-in and every agent tool in a real browser. Run `npm run build && npx vite preview --port 4173`, then `node scripts/mcp-check.mjs`. It needs Playwright and only belongs on a local server.
- `npm run test:samples` downloads real piano recordings for the listening tests. It needs `curl` and `ffmpeg`.
- `scripts/build-piano-samples.sh` rebuilds `public/piano`. It needs `git`, `ffmpeg` and `lame`.
