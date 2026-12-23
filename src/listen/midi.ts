export const midiSupported = typeof navigator !== "undefined" && "requestMIDIAccess" in navigator

export type MidiHandlers = {
  onNoteOn: (midi: number, velocity: number) => void
}

export class MidiInput {
  private access: MIDIAccess | null = null
  private readonly handlers: MidiHandlers

  constructor(handlers: MidiHandlers) {
    this.handlers = handlers
  }

  async start(): Promise<void> {
    if (!midiSupported) return
    if (!this.access) {
      this.access = await navigator.requestMIDIAccess({ sysex: false })
      this.access.onstatechange = () => this.bind()
    }
    this.bind()
  }

  private bind() {
    this.access?.inputs.forEach((input) => {
      input.onmidimessage = (e) => {
        const data = e.data
        if (!data || data.length < 3) return
        const command = data[0] & 0xf0
        if (command === 0x90 && data[2] > 0) this.handlers.onNoteOn(data[1], data[2] / 127)
      }
    })
  }

  stop() {
    this.access?.inputs.forEach((input) => (input.onmidimessage = null))
    if (this.access) this.access.onstatechange = null
    this.access = null
  }
}

export async function findMidiKeyboards(ask = false): Promise<string[]> {
  if (!midiSupported) return []
  try {
    if (!ask) {
      const status = await navigator.permissions?.query({ name: "midi" as PermissionName })
      if (status?.state !== "granted") return []
    }
    const access = await navigator.requestMIDIAccess({ sysex: false })
    return [...access.inputs.values()].map((i) => i.name ?? "MIDI keyboard")
  } catch {
    return []
  }
}
