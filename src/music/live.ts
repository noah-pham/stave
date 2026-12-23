import { holdMidi } from "./audio"

type Note = { stop: () => void; down: boolean }

export class LivePiano {
  private readonly hold: typeof holdMidi
  private readonly notes = new Map<number, Note>()
  private pedalDown = false

  constructor(hold = holdMidi) {
    this.hold = hold
  }

  press(midi: number, velocity: number) {
    this.notes.get(midi)?.stop()
    this.notes.set(midi, { stop: this.hold(midi, velocity), down: true })
  }

  release(midi: number) {
    const note = this.notes.get(midi)
    if (!note) return
    note.down = false
    if (!this.pedalDown) this.end(midi, note)
  }

  pedal(down: boolean) {
    this.pedalDown = down
    if (down) return
    for (const [midi, note] of this.notes) if (!note.down) this.end(midi, note)
  }

  silence() {
    this.pedalDown = false
    for (const [midi, note] of this.notes) this.end(midi, note)
  }

  private end(midi: number, note: Note) {
    note.stop()
    this.notes.delete(midi)
  }
}
