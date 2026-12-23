# Writing notes

One line per hand. Notes are separated by spaces and played one after another.

| Write | Means |
|---|---|
| `C4` | middle C, one beat. `C5` is an octave higher |
| `Bb3`, `F#4` | black keys. Spell them as the score does |
| `D5:0.5` | half a beat. One beat is always a quarter note |
| `D5:1/3` | one note of a triplet |
| `C3+E3+G3:2` | keys pressed together |
| `Cm=C3+Eb3+G3:2` | the same with the chord's name shown above. Write names like `Ab`, `Fm6`, `G7`, `C/E` |
| `C5:1(jump)` | a one or two word hint on that note. Use it rarely |
| `R:1` | a rest |
| `~:1` | keep holding the note before, for example across a bar line |
| <code>&#124;</code> | a bar line |

Lengths: whole 4, half 2, quarter 1, eighth 0.5, sixteenth 0.25. Dotted adds half: dotted quarter 1.5.

**Always draw bar lines in full phrases.** Each full bar is then checked against the time signature, which catches most rhythm mistakes. The first bar may be short (a pickup) and so may the last. In 6/8 a full bar is 3 beats.

**Both hands on one clock.** `rh` and `lh` start together and must add up to the same number of beats. Fill silence with `R`.

```json
{ "rh": "G4:1 | C5:1.5 D5:0.5 E5:2 | ~:2 R:2",
  "lh": "R:1 | C=C3+E3+G3:4 | Am=A2+C3+E3:4" }
```

What the app does with it:

- The player gets one tap for every moment a key goes down.
- The left hand is held until its next note. There is no need to write pedal.
- Each hand plays one line: notes that start together also end together. If the score has two voices in one hand, keep the more important one, or merge them.
- Leave out ornaments, repeats and octave doublings for beginners. Say so in `source`.
