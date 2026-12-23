---
name: stave-lessons
description: Turns a song, score, MIDI, MusicXML or tutorial transcript into a step-by-step, story-driven piano lesson in the Stave app, at any level, using the Stave MCP server. Use when someone wants to learn a piece on piano, asks for a piano lesson, wants a score broken down or simplified, or wants to change a Stave lesson.
---

# Stave lessons

Stave teaches a piece one small step at a time. You write the lesson; the Stave MCP server checks it, saves it and returns a link that opens in the app.

If the `stave_` tools are missing, ask the person to connect `https://stave.noahpham.me/mcp`, and stop there.

## Workflow

1. Call `stave:stave_get_guide` with topic `start` and follow it. It is always up to date, so trust it over this file. Then read `notation` and `teaching`, and `example` before your first lesson.
2. Get the notes from the best source there is:
   - **MusicXML or MIDI**: parse it with code (for example `music21` or `mido`) and generate the phrase lines from it. Don't copy notes by eye.
   - **PDF or picture**: enlarge it and read one bar at a time. Check the clef, key signature and accidentals of every bar, then read the bar again and compare.
   - **Transcript or recording**: use it for how to teach, not for the notes. Auto-transcripts mishear them.
   - **Memory only**: tell the person, and say so in `source`.
3. Plan the parts, the hard spots and the story before writing any steps.
4. Create the lesson, fix all errors, act on the advice, and compare the returned outline with the source.
5. Read the lesson through as the player, and fix weak steps with `stave:stave_update_lesson`.
6. Reply with the link, what the lesson covers in one line, and any notes to double-check.

## What makes it good

- One new thing per step, small enough to get right by the third try.
- Each hand alone, then together straight away, part by part.
- The hard spot gets its own step and comes back in the check-ins.
- One plain sentence per step, plus one or two short tips on fingers, movement or rhythm.
- One story image that tells the player how each part should sound.

## Rules

- Never pass off guessed notes as the real ones.
- Publish or delete only when the person asks.
- For a small change, update the lesson. Don't create a second one.
