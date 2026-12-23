# Making a Stave lesson

Stave is a patient teacher on the music stand. The player reads one small step, plays it, and taps Next. Nothing moves until they do. Your job is to decide what those small steps are.

## Follow these steps

1. **Know the player.** Search the library with `stave_list_lessons` first: someone may have shared this song already. Level (beginner, early, intermediate, advanced) and which song or part. If they haven't said, assume a complete beginner and the best-known part of the piece. Don't hold up the work with questions.
2. **Get the notes right.** Work from the score, MusicXML, MIDI or tab the person gives you. If you only have a recording, a transcript or your memory, say so: write that in `source`, and tell the person which notes to check. A score beats a transcript when they disagree. Never present a guess as the real notes.
3. **Read** the topics `notation` and `teaching`. Read `example` too if this is your first lesson.
4. **Plan before writing.** Cut the melody into parts one hand can hold in mind (4 to 8 notes for a beginner). Find the hardest 2 or 3 spots. Pick a `scene` for the card that fits the mood. Choose the story: one image that runs through the whole piece and helps the player hear how each part should sound.
5. **Write the phrases**, each part of the music once. Use bar lines so the lengths are checked.
6. **Write the chapters**, pointing at the phrases.
7. **Send it** with `stave_create_lesson`. Fix every error. Then act on the advice, or have a clear reason not to.
8. **Compare the outline with the score**: number of notes, beats, lowest and highest key of each phrase. The checks can't tell a wrong note from a right one. Only you can.
9. **Read it once as the player.** Could someone who has never played do each step from its text and tips alone? Fix what fails with `stave_update_lesson`, sending only what changes.
10. **Give the person the link**, one line on what the lesson covers, and any notes you were unsure of. Offer to share it in the public library, with their name on it. Ask to publish only if they say yes, and tell them Stave's admin looks at it first.

## The usual shape

| Chapter | Steps |
|---|---|
| Part 1, right hand | where the hand sits, each small part alone, the parts joined, check-in |
| Part 1, left hand | each new chord as a `show`, then a `play` that switches between them |
| Part 1, hands together | the same phrases with `"hands": "both"`, check-in |
| Part 2 ... | the same again |
| The whole piece | all phrases in order, then a check-in offering the hard spots |
| Level up (optional) | an octave higher, fuller chords, or full speed |

Bend this to the piece. If the left hand carries the tune, start there. An advanced player may need only the hard spots.

## The draft

- `phrases`: `{ "hook": { "rh": "...", "lh": "..." } }`. Both hands of a phrase must last equally long.
- `play` step: `phrases` played in order, plus `hands`: `right`, `left` or `both`. The same phrase serves all three, so never write the music twice. For a short drill used once, give `notes` instead of `phrases`.
- `show` step: lights up keys without playing through them. Use it for a hand position or one chord.
- `choose` step: exactly one choice moves on. The others go back with `"again": true`. It has no Next button.
- `octaves`: `{ "rh": -1 }` moves a hand for one step. Beginners often find it easier with both hands near the middle of the piano.
