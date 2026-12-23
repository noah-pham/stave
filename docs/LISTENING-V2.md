# Listening v2: making it reliable on a real piano

Research after the first test on a real piano (21 Dec 2026): after setup it was oversensitive, flagged wrong notes, and was right about **20%** of the time.

## Bottom line

1. **Why it failed:** v1 was tuned on clean studio recordings. A phone on a music stand also hears room echo, key thuds and a thin, bass-light mic. Simulating that drops v1 from 100% to **57–80%**, multiplies false "wrong note" messages by 10, and one missed note makes it get **stuck**, calling every following note wrong. That matches the real test.
2. **Recommendation:** use **Spotify Basic Pitch** (a small ML model, 0.9 MB, Apache-2.0) to recognise notes, and keep our lesson logic for judging. It costs about 0.3 s more delay, which is fine for step-by-step practice.
3. **UX fixes that help whatever recognises the notes:** follow the player instead of getting stuck, only say "wrong" when sure, and stay quiet otherwise.

## Evidence

Simulated "phone in a living room": 0.7 s reverb, phone-mic bass roll-off, key thuds, dampers on release, an 18-cent-flat piano, room noise (`src/listen/__tests__/room.ts`). All 140 moments of the *Succession* lesson, played correctly, plus the same with the lesson expecting a semitone off (to measure false accepts).

| | Notes recognised | False "wrong" messages | Accepts a wrong note |
|---|---|---|---|
| v1 checker, clean studio audio | 100% | 3 | – |
| **v1 checker, living room** | **80%** (57% with a bass-heavy mic) | **30** (48) | 9% |
| v1 + echo-aware + two-look confirmation | 80% | 7 | – |
| v1 + those + "follow the player" | 100% reached | 0 | ~29% (too lenient) |
| **Basic Pitch, untuned, living room** | **92%** | 4 | **0%** |
| Basic Pitch, looser threshold | 100% | 4 | 15% |

The same story appears in research: a phone-friendly piano model dropped from 93% to 79% note accuracy on real phone recordings unless trained with room and device simulation ([Mobile-AMT, EUSIPCO 2024](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0000036.pdf)). Simply Piano uses small on-device deep-learning models for the same reason ([JoyTunes](https://medium.com/joytunes/a-look-under-the-hood-of-simply-piano-part-2-3ba3cafa1bbf)).

Other options considered: **Transkun** in the browser (best accuracy, but a 60 MB download and offline only, [TranskunWeb](https://github.com/manh9011/TranskunWeb)); **Mobile-AMT** (real-time on phones, but weights not public); **Onsets & Frames** (large, unmaintained in JS). Basic Pitch is the best fit today: small, maintained, and good with chords.

## Plan

| Step | What |
|---|---|
| 1. Speed check | Run Basic Pitch on a real phone (WebGL / WASM). Target: under 0.15 s to process a 1 s window. If it's too slow, fall back to the improved v1 checker. |
| 2. Hybrid listener | Keep the cheap onset detector to know *when* a key is struck. Run Basic Pitch on ~1 s around the strike. Judge against the expected notes, with a stricter threshold for "wrong" than for "right". |
| 3. Follow the player | If a note is missed but the next one is played, catch up instead of getting stuck (prototyped in `src/listen/follower.ts`). |
| 4. Calm feedback | "Wrong" only when two looks agree, never for the echo of the note just played, at most one hint per note, and only after a second miss. Otherwise say nothing, or "didn't catch that, try again". |
| 5. Setup gets a test | After calibration, play 3 notes and a chord. The setup shows how many it heard and suggests moving the phone if it's poor. |
| 6. Real recordings | A "save a 20 s recording" button in setup, so we can tune on a real piano, not only simulations. |

The judge fixes (echo-aware, two-look confirmation, anchoring a strike to the sound before the first of two quick onsets) are prototyped on this branch and all existing tests still pass.

## What's built (v2)

- **Basic Pitch** runs in a Web Worker (`src/listen/ml.worker.ts`). It loads lazily when listening starts (0.9 MB model, about 2 MB of TensorFlow.js), times WebGL and WebAssembly on the device, and keeps the faster one. If a strike takes over 450 ms, it switches to the light checker and says so once.
- **Hybrid listener** (`src/listen/listener.ts`): our onset detector says when a key was struck. 0.36 s later the model gets the last ~2 s of audio and reports which keys started near the strike (`src/listen/ml.ts`). An expected key is accepted at onset ≥ 0.4; any other key needs ≥ 0.55 before it can be called wrong.
- **Follow the player** (`src/listen/follower.ts`): if a note is missed and the next one is played, the lesson catches up.
- **Calm feedback**: the first slip on a note only shows on the keys. Text appears from the second slip. Never for the echo of the note just played.
- **Setup check** (`SetupCheck.tsx`): after tuning, play C, E♭, G, then all three. It runs through the same listener as the lessons, says "heard n of 4", and gives placement tips if that's low.
- **Save a 20-second recording** (`RecordClip.tsx`): a WAV of exactly what the mic hears, to tune on a real piano.

Results in the living-room simulation, model path, 7 steps / 52 moments: **100% reached, 0 false "wrong" messages**, 1 catch-up. The same with a bass-heavy mic: also 100%. In headless Chromium the WebAssembly backend took 179 ms per strike on this container's CPU, so the total answer time is about 0.55 s after a key strike.

Reports: `WILD=1 npx vitest run wild --silent=false` (light checker), `WILD=1 ML=1 …` (model, slow on Node CPU).
