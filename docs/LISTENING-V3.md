# Listening v3: ignoring voices

December 2026. The microphone also hears people talking, singing and the TV. v2 took many of those sounds for piano notes and moved the lesson on.

## What changed

Every sound still goes through the same two steps as in [v2](LISTENING-V2.md): our onset detector says *when* something started, and Basic Pitch says *which keys* it sounds like. Two checks now follow before a key counts.

1. **Does it behave like a struck string?** (`src/listen/strike.ts`) A piano note starts at once, holds its pitch and fades. A voice slides into the note, wavers and swells. 19 measurements feed a tiny network (12 units, `strike-model.json`) that gives each key a score. While Basic Pitch is loading, or on phones too slow for it, a smaller network uses only the 7 measurements taken from the sound itself.
2. **Is it about as loud as this piano?** (`src/listen/ear.ts`) The listener remembers how loud your recent notes were. Sounds more than 14 dB below that need a better score. It never rejects on loudness alone, so soft notes still get through.

Other fixes:

- Sounds wait in a short queue. v2 dropped a strike when two were already being analysed, so talking made it miss real notes.
- Two played notes in a row that match a later place in the lesson bring it back to the player.
- Skipping ahead needs a sure note.
- The note model loads when a lesson opens, if the piano has been set up before.

Echo cancellation, noise suppression and automatic gain stay off. They are built for speech, and automatic gain would remove the loudness difference that check 2 relies on.

## Results

Simulated: Salamander piano notes and real voice recordings, played through measured room echoes. The voices in this table were not used for tuning. Voice level is relative to the piano.

| | Before | After |
|---|---|---|
| **Voices only: false moves per minute** | | |
| across the room (−20 dB) | 17.6 | 0.0 |
| close by (−10 dB) | 22.3 | 0.3 |
| at the piano (−3 dB) | 24.1 | 0.6 |
| **Piano with voices: notes heard in time** | | |
| across the room | 77.8% | 95.7% |
| close by | 67.9% | 93.8% |
| at the piano | 52.5% | 87.7% |
| **Piano alone** | 95.7% | 96.9% |
| **Very soft piano alone** | 92.6% | 87.7% |

"Heard in time" is strict: when a note is missed, the notes after it count as missed too until the lesson catches up.

With only the small network (no Basic Pitch), voices alone cause 0.3 to 0.6 false moves per minute, and piano alone is heard 83% of the time.

## What is still weak

- **Music with instruments** in the background, such as a guitar, has struck strings too. A song with guitar caused most of the remaining false moves.
- **Humming exactly the expected notes** with no piano: 1.6 false moves per minute.
- **No recording from a phone on a real music stand yet.** The first version of the check scored well in simulation and then rejected about half the notes in real concert recordings, so the final one was tuned on those as well. On recordings it had not seen, it keeps 95% of the real notes that Basic Pitch finds.

## Measuring it again

```sh
npm run test:samples
npm run test:voices
NOISE=1 npx vitest run noise.test --silent=false
```

`PART=0/4` to `3/4` splits the run over four processes, `ROWS="voices only"` picks rows, and `LIGHT=1` measures the small network alone. Model results are cached in `.cache`, so later runs are much faster. The samples are downloaded into `.cache` and are not part of this repository.

The weights were fitted on Salamander notes, [MAESTRO](https://magenta.tensorflow.org/datasets/maestro) performances, and voices from LibriSpeech, Speech Commands, VOiCES and vocadito.
