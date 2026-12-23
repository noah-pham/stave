# Listening: hearing which keys you press

Research for Stage 6 (see `SCOPE.md`), December 2026. **Steps 6a–6e are built** (see section 7); 6f is next.

**Goal.** With the phone on the music stand of an acoustic piano, the app hears what you play, lights up the keys, and moves on by itself when the step is right. A short **piano setup** ("adjustment") tunes the listener to your piano and room first.

---

## 1. Recommendation in one paragraph

Do **not** try to transcribe everything the player plays. The lesson always knows what it expects next (one note, or a chord like Cm = C E♭ G), so the app only has to answer **"did they just play these keys, yes or no, and if no, what was off?"** That is a much easier problem than open transcription, and it can be done with plain signal processing in an **AudioWorklet**: no model to download, under ~100 ms delay, low battery use, works on iPhone Safari. Use **Web MIDI** as a second, perfect input where it exists (digital pianos on Chrome, Edge, Android). Keep **Spotify Basic Pitch** as an optional later upgrade for a "free play" mode, not for the lesson loop.

**Update (21 Dec 2026): the app stays free and non-commercial, and the goal is the best possible experience.** Licences (AGPL for essentia.js) are therefore no longer a blocker. The recommendation does not change, because it was driven by speed and reliability, not cost: no model, even the best piano-specific ones, answers within ~100 ms on a phone today. Onsets & Velocities (3.1M params, 96.8% onset F1 on MAESTRO) still needs seconds of audio context ([paper](https://arxiv.org/pdf/2303.04485)). What "free" does change: step 6f (Basic Pitch) becomes a planned layer rather than optional, used for free play and as a slower second opinion on wrong notes.

## 2. Options compared

| Approach | Chords | Delay | Phone cost | Download | iOS Safari | License | Verdict |
|---|---|---|---|---|---|---|---|
| **Single-pitch detectors** (YIN, McLeod via `pitchy`) | No. One note only; chords confuse it | ~50–90 ms | Very low | ~10 KB | Yes | MIT | Good for single notes, not enough alone |
| **Expected-note matcher** (FFT + harmonic templates, our own ~300 lines) | Yes, for the notes we expect | ~60–100 ms | Low | 0 | Yes | Ours | **Recommended core** |
| **Basic Pitch** (Spotify, TF.js) | Yes, open-ended | Works on ~2 s windows, so roughly 0.5–2 s in practice; not built for streaming | Medium to high (TF.js on the phone GPU/CPU) | TF.js runtime plus model, about 1–3 MB; model itself <17K params | Works, but heavy | Apache-2.0 | Later, for free play |
| **Onsets & Frames** (Magenta.js) | Yes, piano-trained, best accuracy | Batch; real-time demos only on desktop | High | Tens of MB | Poor | Apache-2.0 | No. `@magenta/music` unmaintained since 2021 |
| **essentia.js** (chroma / HPCP, pitch) | Chroma tells pitch *classes*, not octaves | Low | Medium (WASM) | ~2–3 MB WASM | Yes | **AGPL-3.0** (commercial licence on request) | No. Chroma loses the octave; our matcher covers the rest. (AGPL is fine for a free app.) |
| **Web MIDI** | Perfect | ~0 ms | None | 0 | **No** (Safari/iOS don't support it) | Web standard | Yes, as an extra input |

Notes behind the table:

- Real-time piano transcription research still reports 128–320 ms delay for good causal models, with accuracy dropping when made strictly real-time ([Exploring System Adaptations For Minimum Latency Real-Time Piano Transcription, 2025](https://arxiv.org/abs/2509.07586v1)). Open transcription on a phone browser will feel laggy.
- Simply Piano's engine outputs "which of 88 keys are active" with small on-device models, and the **game** compares that with the expected notes ([JoyTunes engineering blog](https://medium.com/joytunes/a-look-under-the-hood-of-simply-piano-part-2-3ba3cafa1bbf)). They needed deep learning because they wanted open detection in noisy rooms. Because we only check expected notes, we can start without a model and add one later if real-world tests demand it.
- Basic Pitch: "<17K parameters, <20 MB peak memory", faster than real time on computers ([Spotify engineering](https://engineering.atspotify.com/meet-basic-pitch/), [basic-pitch-ts](https://github.com/spotify/basic-pitch-ts)). It resamples to 22,050 Hz and analyses windows, so it suits "listen to this phrase and tell me what I played" better than a per-note loop.
- Web MIDI: Chrome, Edge, Firefox desktop, Chrome Android yes; Safari desktop and all iOS browsers no ([caniuse](https://caniuse.com/midi)).
- `pitchy` (McLeod Pitch Method) is MIT, tiny and maintained ([pitchy](https://github.com/ianprime0509/pitchy)).
- Essentia is AGPL-3.0 for non-commercial use, commercial licence by request ([Essentia licensing](https://essentia.upf.edu/licensing_information.html)).

## 3. How the expected-note matcher works

1. **Capture.** `getUserMedia` with `echoCancellation`, `noiseSuppression` and `autoGainControl` all **off** (they are built for speech and squash sustained piano tones). Audio flows into an **AudioWorklet** so analysis runs off the main thread.
2. **Onset.** Watch for a sudden rise in energy (spectral flux) above the room's noise floor. That marks "a key was just struck" and is cheap.
3. **Spectrum.** Right after the onset, take an FFT of ~4096 samples (~85 ms at 48 kHz) and convert it to a log-frequency (semitone) view.
4. **Score each expected key.** For every expected note, sum the energy at its fundamental and first 4–6 harmonics, using the piano's *inharmonicity* (high harmonics run slightly sharp) and the tuning offset from setup. Compare against the energy of nearby wrong keys (a semitone either side, and an octave away).
5. **Decide.**
   - All expected keys clearly present → **correct**, advance.
   - One expected key missing → "I didn't hear the G, try again".
   - A strong unexpected key nearby → "That sounded like F♯, the next note is G."
   - Nothing clear → do nothing (no false "wrong" messages; important for confidence).
6. **Chords.** Accept a chord when every expected note is present within ~150 ms (beginners roll chords). Bass notes are checked mainly through their 2nd–4th harmonics, which are far better resolved than the fundamental.

Why this is robust: the hard part of piano transcription is telling a note apart from another note's overtones. Here we never ask "what is this?", only "is C, E♭ and G there, and is anything louder that shouldn't be?", which tolerates overtones and room noise much better.

Single-note steps can additionally run `pitchy` as a cross-check, which helps for the very low and very high notes.

## 4. Piano setup ("adjustment"), about 30 seconds, once per piano/room

1. **Mic check.** Ask for microphone permission (needs a tap, HTTPS) and show a live level meter. "Play any key, a little louder than normal."
2. **Room noise.** 3 seconds of silence to measure the noise floor and set the onset threshold.
3. **Tuning.** Play middle C, then A above it. Measure how far the piano is from A = 440 Hz (old acoustic pianos are often 10–30 cents flat) and store the offset.
4. **Range check.** Play the lowest and highest key the current lesson uses, to confirm both are heard and to calibrate volume per register.
5. **Save** the profile in `localStorage` per device. Offer "Re-run setup" in settings and suggest it automatically if detection keeps failing.

## 5. Gotchas, especially iPhone

- **Permissions.** Mic and `AudioContext` must start from a tap. iOS suspends audio when the tab is backgrounded, so resume on return.
- **Speaker vs. earpiece on iOS.** With echo cancellation turned off, recent iOS versions route page audio to the quiet earpiece while the mic is open; with it on, there were crackle bugs in iOS 27.0 that were fixed in 27.2 ([WebKit bug 326286](https://bugs.webkit.org/show_bug.cgi?id=326286)). Simplest fix: **pause listening while "Hear it" plays**, then reopen the mic. This also stops the app from hearing its own synth.
- **Sample rate.** Phones run at 48 kHz (sometimes 44.1). Read `audioContext.sampleRate`, never assume.
- **Battery.** Only analyse on onsets, and stop the mic when the lesson is paused or on an explain step. The worklet idles otherwise.
- **Sustain pedal and ringing notes.** Previous notes keep sounding. Compare against the spectrum just *before* the onset so only newly struck notes count.
- **Privacy.** Audio never leaves the phone. Say so on the setup screen.

## 6. Plan (when we build it)

| Step | What | Done when |
|---|---|---|
| 6a | **Web MIDI input** for digital pianos (Chrome/Android/desktop). Same "expected notes" interface the mic will use. | Lesson advances from a MIDI keyboard |
| 6b | **Mic + piano setup** screen: permission, level meter, noise floor, tuning offset, saved profile | Setup works on iPhone Safari and Android Chrome |
| 6c | **Single-note matcher** (onset + harmonic check, `pitchy` cross-check) for right-hand melody steps | Plays through Part 1 RH on a real piano |
| 6d | **Chord matcher** for left-hand block chords (Cm, A♭, Fm6, G) | Plays through Part 1 LH |
| 6e | **Feedback UI**: pressed keys light up, gentle "heard F♯, try G", "Listening" toggle | Tested on a real piano |
| 6f | Basic Pitch "free play" mode and second opinion on wrong notes, loaded on demand | Free play transcribes a short phrase on the phone |

Interface the lesson engine uses, so mic, MIDI and on-screen taps are interchangeable:

```ts
type Expected = { notes: string[]; hand?: 'rh' | 'lh' | 'both' }      // from the current Moment
type Heard =
  | { kind: 'match' }                                                  // advance
  | { kind: 'missing'; notes: string[] }                               // "didn't hear G"
  | { kind: 'wrong'; heard: string; expected: string }                 // "heard F♯"
  | { kind: 'unclear' }                                                // stay quiet
interface Listener { start(): Promise<void>; stop(): void; expect(e: Expected): void; onResult(cb: (h: Heard) => void): void }
```

**Test plan.** Record short clips of a real acoustic piano on a phone (each lesson note and chord, plus a few wrong notes) and run the matcher on them in CI with Node, so we can tune thresholds without being at the piano.

## 7. What's built (v1)

| Where | What |
|---|---|
| `src/listen/dsp.ts` | FFT, harmonic salience with piano inharmonicity, iterative note picking with an "expected keys" head start, tuning measurement |
| `src/listen/detector.ts` | Streaming detector: SuperFlux-style onsets, then three looks per strike (early ~85 ms, late ~170 ms, sustain) against the sound just before |
| `src/listen/judge.ts` | Lesson verdicts: match / wrong / missing; rolled chords, held chords, overtones, a strike never counts twice |
| `src/listen/expected.ts` | What a lesson moment expects (RH notes + freshly struck LH chord; held chords allowed) |
| `src/listen/mic.ts`, `capture.worklet.ts` | Raw mic (speech processing off) through a tiny AudioWorklet |
| `src/listen/midi.ts` | Web MIDI keyboards; never prompts unless asked, reconnects after unplugging |
| `src/music/live.ts` | Sounds the keys played on a MIDI keyboard until they and the pedal are let go; can be switched off for pianos with their own sound |
| `src/listen/listener.ts` | One interface for mic and MIDI; pauses while "Hear it" plays (on iPhone the mic is released so sound stays on the loudspeaker) |
| `src/features/listen/PianoSetup.tsx` | The 30-second setup: allow mic, 3 s quiet, middle C, A4, saved per device |
| `LessonPlayer.tsx` | Mic button in the top bar, status line above the keys, keys glow blue when right and soft red when wrong, auto-advance note by note; at the end of a step the Next button glows and waits for you |

Decisions in v1:

- **Octaves are forgiven on the microphone** (a phone can confuse C4 and C5). MIDI is exact.
- **The step never jumps by itself**, only the notes inside it. Next stays under your control.
- **When listening, Next doesn't play the synth**, the real piano makes the sound.

**Tests.** `npm test` runs 57 tests: unit tests plus whole-lesson play-throughs (every sequence step of *Succession*, a quiet player in a noisier room, a brisk tempo, and every note a semitone off, which must never advance). `npm run test:samples` downloads real Salamander grand piano recordings (CC-BY 3.0) into `.cache/` so the tests use a real piano; without them they use a synthetic piano.

**Still to check on a real phone and piano:** thresholds were tuned on recordings, not a phone on a music stand. Expect to adjust `minSalience` and the onset threshold after the first real session.
