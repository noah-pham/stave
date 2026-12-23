# Stave: scope and context

> A patient senior piano teacher that sits on your music stand.
> Import a score, and it teaches you to play it one small idea at a time, with a big **Next** button.

This file is the source of truth for what we are building, in what order, and what is deliberately out of scope for now. Read it first if you want to work on Stave.

---

## 1. Who it is for

- **Complete beginners** who want to play one specific piece without first sitting through a theory course.
- They use a **phone in landscape on the piano's music stand**, or a laptop beside the piano.
- Today they learn from YouTube at 0.25x speed with constant pausing. Stave replaces that with **self-paced steps**: nothing moves until they tap Next.

## 2. Teaching philosophy

Modelled on the way the Milestone Music teacher breaks down the *Succession* theme:

1. **Simplify first.** Play the right hand an octave lower than written, so both hands sit near the middle of the keyboard and you can see everything.
2. **Melody before chords. Hands separately before hands together.**
3. **Chunk it.** Break a phrase into two small parts, learn each, then join them.
4. **Left hand = block chords.** Name them (Cm, A♭, Fm6, G), learn their shapes, then the switch between them.
5. **Hands together** only once each hand is comfortable.
6. **Practise the weak part, not always from the start.**
7. **Then level up**: play an octave higher like the original, add left-hand bass octaves, add patterns.

Rules for every lesson screen, so it works for people who lose focus easily:

- One concept per screen. Two or three short sentences, maximum.
- Always one obvious primary action: **Next**.
- The keyboard shows exactly which keys to press now, and a faint preview of what comes next.
- Consistent colour code: **right hand = ochre**, **left hand = olive**.
- Every step can be heard (synth playback) and repeated. No timers, no penalties.
- Progress is saved automatically; you can leave and resume.

## 3. Stages

| Stage | Goal | Status |
|---|---|---|
| **1. Foundation + first lesson** | Scope doc, Vite + React + TS + Tailwind v4, all shadcn/ui components installed, piano keyboard, lesson engine, the *Succession* lesson. | Built |
| **2. Lesson authoring format** | A short draft format in which each phrase is written once, checked for wrong music and weak teaching, then compiled to the lesson data below (`src/lessons/authoring`). A "lesson studio" to write and preview lessons comes later. | Format built |
| **3. Score import** | Import MusicXML / MIDI (and later PDF via OMR) and auto-generate a first-draft lesson: detect key, chords, phrases, suggest chunks. | Planned |
| **4. Agents: MCP server + skills** | Anyone connects their own agent to `/mcp`, signs in with GitHub, and turns a song into a story-driven lesson at any level. They can share it in the public library. The skill is in `skills/stave-lessons`. Details: [`MCP.md`](MCP.md). | v1 built |
| **5. Deploy** | One Cloudflare Worker, through the Cloudflare CLI `cf` (config in `cloudflare.config.ts`). Every merge to `main` goes live. | Live |
| **6. Listening** | Microphone note detection matched against the notes the lesson expects, a short piano setup (mic, room noise, tuning), and Web MIDI for digital pianos, so the app knows what you pressed and advances on its own. Details: [`LISTENING.md`](LISTENING.md), latest in [`LISTENING-V3.md`](LISTENING-V3.md). | v3 built (note model, ignores voices, MIDI, piano setup) |

### Out of scope for Stage 1 (saved here so we don't forget)

- **Score import** (MusicXML, MIDI, PDF).
- Syncing progress between devices, payments.

## 4. Product structure (Stage 1)

- **Home / song registry**: a painted banner, then every published song as a card in a grid of three, with search, a level filter and paging. Songs you are in the middle of come first. While there are fewer than nine songs, empty canvases fill the grid; each paints itself and plays a note. Covers without artwork are painted from the lesson id and `scene` (`src/features/home/paint.ts`). Only real songs and people are shown.
- **Lesson player** (landscape-first):
  - Top bar: back, chapter name, thin progress bar, step counter.
  - Teaching panel: step title, 1 to 3 short sentences, an optional tip, and a **note strip** (the notes of this step as big chips, current one highlighted).
  - Actions: big **Next** (advances note by note, then to the next step), Back, hear one note, hear all, Start over. Tapping or playing the right key moves on by itself.
  - Keyboard: auto-zooms to the keys the step needs; current keys filled, next keys outlined, held chord keys tinted.
  - Laptop shortcuts: `Space` / `→` next, `←` back, `H` hear it, `R` start over.
- Portrait works too: keys keep a real shape and slide sideways, each hand gets its own keyboard when they are far apart, and a blurred overlay suggests rotating.

## 5. Lesson data model

Lessons are data, not code, so that later an importer or an agent (via MCP) can produce them.

```ts
type Moment = { rh?: string[]; lh?: string[]; chord?: string; beats?: number }
type Step = {
  id: string
  kind: 'explain' | 'sequence' | 'choose'
  title: string
  body: string
  tip?: string
  focus?: { rh?: string[]; lh?: string[] }   // static highlights
  sequence?: Moment[]                       // step-through notes / chords
  choices?: { label: string; goTo: string }[] // e.g. "practise the weak part"
}
type Chapter = { id: string; title: string; steps: Step[] }
type Lesson = { id: string; title: string; composer: string; key: string; tempo: number; chapters: Chapter[] }
```

Note names use scientific pitch: `C4` is middle C, `Bb3`, `F#4`.

## 6. Design system

**Feel**: Apple-level polish, Notion-calm, with an editorial / classical-music warmth. Earthy, like the Cursor site's oil-painting palette.

- **Typeface (app)**: Inter (variable), everywhere in the app.
- **Typeface (homepage only)**: EB Garamond for the homepage's headings and song titles. *Never inside a lesson.*
- **Palette** (light):
  - Paper `#F4EFE6` (background), Surface `#FBF8F2`, Line `#E4DACB`
  - Ink `#1E1A16`, Muted ink `#6E655A`
  - Ochre `#D2782A` (right hand), Olive `#6B7A2E` (left hand), Cobalt `#2F62D6` (focus, links)
- **Dark**: warm charcoal `#17140F` with the same accents, for dim rooms.
- Generous radius (14 to 20px), soft hairline borders, almost no shadows, calm motion (150 to 250ms).
- Hit targets at least 44px; the Next button is the largest thing on screen.

- **Edge lines** (2026-12-21). `--gutter` (16/24/32px) is the text line of every lesson and setup screen: titles, notes, tips, choices and the first icon in the top bar all start on it. `--bar-lead` and `--bar-trail` pull a 36px icon button out so its drawing, not its box, sits on that line. The gutter's media rules must stay outside `@layer`, or `:root` overrides them. The homepage banner's text sits 24/40/72px in (upright phone, sideways phone, laptop). Step menu headers start on the icon edge, their steps on the label line.
- **Laptop layout** starts at 1000x680 and the pinned step menu at 1280x680; anything smaller uses the compact phone layout, so nothing slides behind the keys.

## 7. Tech

- Vite + React + TypeScript, Tailwind CSS v4, shadcn/ui (**all** components vendored in `src/components/ui`), [Phosphor](https://phosphoricons.com) icons in `src/components/icons.tsx`: outline at rest, filled while hovered, pressed, focused or on.
- Piano keyboard built from scratch (SVG/DOM): fully customisable, no heavy dependency.
- Sound: Salamander grand recordings through OpenPiano's instrument (3 velocity layers, MP3, loaded per lesson); a small synth stands in until a note has loaded.
- Keyboard: OpenPiano's first-person 3D piano with hands (WebGL 2, lazy chunk), cropped to the step's keys; flat keys as the fallback and behind a toggle.
- State: React state + `localStorage` for progress.
- One Cloudflare Worker, deployed with the `cf` CLI: static files, the lesson API and the MCP server (`worker/`). Lessons and accounts are in D1, sign-ins in KV.

## 8. The built-in lessons

***Für Elise*** (Beethoven, bars 1 to 8) comes first: `src/lessons/fur-elise.ts`, in the draft format agents use.

***Clair de Lune*** (Claude Debussy, bars 1 to 8): `src/lessons/clair-de-lune.ts`, in the draft format agents use.

D♭ major, 9/8. The right hand plays the top line only; the left hand plays the chords as written. One inner note held through bar 3 and the low A♭ in bar 8 are left out, and the lesson ends on the first chord of bar 9, an octave higher.

***Carol of the Bells*** (Mykola Leontovych, the whole of *Shchedryk* once through): `src/lessons/carol-of-the-bells.ts`.

G minor, 3/4, 36 bars. The right hand plays the top voice as written. The left hand plays the lower voices, an octave down in bars 5 to 12, with some inner notes left out. Every note was checked against two separate transcriptions, a [flute trio](https://www.flutetunes.com/tunes.php?id=232) and the [choir score](https://playablenotes.com/easy-piano/carol-of-the-bells).

***Silent Night*** (Franz Xaver Gruber, one verse): `src/lessons/silent-night.ts`.

C major, 6/8, 12 bars, white keys only. The tune is the form sung today and matches the [Mutopia hymn setting](https://www.ibiblio.org/mutopia/cgibin/piece-info.cgi?id=1295) and the Essen folk song collection. A few split or evened-out notes in the folk song version are left as the hymn has them. The left hand is our own: three chords that sit under one hand, first held, then rocking.

***In the Bleak Midwinter*** (Gustav Holst's tune *Cranham*, first verse): `src/lessons/in-the-bleak-midwinter.ts`.

F major, 4/4, 16 bars. The tune matches [three](https://hymnary.org/tune/cranham_holst) [transcriptions](https://w.mfiles.co.uk/scores/in-the-bleak-midwinter.htm). The left hand plays two notes from the lower voices for each chord, without the passing notes. Two of those notes are an alto note an octave down.

***Merry Christmas Mr. Lawrence*** (Ryuichi Sakamoto, main theme, 8 bars): `src/lessons/merry-christmas-mr-lawrence.ts`.

B♭ minor, 4/4. The tune's notes and rhythm match two transcriptions, a [letter-note score](https://pianoletternotes.blogspot.com/2021/12/merry-christmas-mr-lawrence-hard-version.html) and a [MIDI file](https://freemidi.org/download3-13471-merry-christmas-mrlawrence-ryuichi-sakamoto). The left hand plays the bass note and the fifth above it. The 12/8 introduction and the octave doublings are left out.

***Summer*** (Joe Hisaishi, theme and middle part, 10 bars): `src/lessons/summer-kikujiro.ts`.

D major, 4/4. The notes match a [letter-note score](https://pianoletternotes.blogspot.com/2017/11/summer-by-joe-hisaishi.html) and a [MIDI file](https://bitmidi.com/uploads/66026.mid). The two disagree by a sixteenth on the notes that end the second and fourth lines, and on one pair before the return. A [ukulele score](https://ukulelehunt.com/2022/05/05/joe-hisaishi-summer-from-kikujiro-tabs/) agrees with the first, so the lesson follows it. The left hand holds pairs instead of the plucked pattern.

***Feather Theme*** (Alan Silvestri, *Forrest Gump*, 15 bars): `src/lessons/feather-theme.ts`.

G major, 4/4. The notes match a [letter-note score](https://pianoletternotes.blogspot.com/2017/10/forrest-gump-theme.html) and a [MIDI file](https://bitmidi.com/uploads/29307.mid). Three notes come an eighth later in the MIDI file. A [ukulele tab](https://www.ukulele-tabs.com/fr/tablatures/Alan+Silvestri/forest-gump-theme-uke-tab-36657.html) agrees with the letter notes, so the lesson follows those. The left hand leaves out the passing bass notes.

***You've Got a Friend in Me*** (Randy Newman, first verse, 14 bars): `src/lessons/friend-in-me.ts`.

Moved to C major, 4/4. The notes match [three](https://pianoletternotes.blogspot.com/2017/11/youve-got-friend-in-me-toy-story-by.html) [letter-note](https://pianoletternotes.blogspot.com/2021/08/youve-got-friend-in-me-toy-story-hard.html) [scores](https://noobnotes.net/youve-got-friend-toy-story-disney/), and the rhythm matches the two that show it. The left hand is our own, two notes for each chord. No words are used.

***Succession*** (Nicholas Britell)

Key C minor, 4/4, about 70 bpm. Taught exactly as the video does, right hand an octave lower:

- **Part 1, right hand**: `C` · `B C D C` · `B♭ A♭ F♯ G A♭ G`
- **Part 1, left hand**: Cm (`C E♭ G`) then A♭ (`A♭ C E♭`)
- **Part 2, right hand**: `G` up to high `G` · `F E♭ D♭ D E♭ D` · up to high `D` · `C B A♭ G F E♭ D`
- **Part 2, left hand**: Fm6 (`F A♭ C D`) then G (`G B D`, or first inversion `B D G`)
- Then hands together, back-to-back, practise the weak part, and level up.

Note: the transcript is auto-generated and mishears some notes. Where it disagrees with the sheet music, the lesson follows the sheet (for example "B♭ E♭ F♯" in the transcript is `B♭ A♭ F♯` in the score).

***Minecraft Calm*** (C418, bars 1 to 4): `src/lessons/minecraft-calm.ts`, in the draft format agents use.

Key B major, 4/4, 64 bpm. Two parts of two bars, each counted in eight with presses on 1, 3, 4 and 6 (2, 1, 2 and 3 counts):

- **Part 1, right hand**: `F♯+A♯` · `G♯` · `D♯` · `F♯`
- **Part 1, left hand**: `C♯` · `F♯` · `A♯`
- **Part 2, right hand**: the same, ending on `C♯`
- **Part 2, left hand**: `C♯` · `F♯`

Note: the video names the keys as flats, the lesson spells them as sharps like the score. The score gives the A♯ in part 1 to the right hand; the lesson gives it to the left, as the video does.
