import { useSyncExternalStore } from "react"

export const midiSupported = typeof navigator !== "undefined" && "requestMIDIAccess" in navigator

export type MidiState = {
  status: "unsupported" | "idle" | "denied" | "ready"
  keyboards: string[]
}

export type MidiHandlers = {
  onNoteOn: (midi: number, velocity: number) => void
  onNoteOff?: (midi: number) => void
  onPedal?: (down: boolean) => void
  onSilence?: () => void
}

const NOTE_OFF = 0x80
const NOTE_ON = 0x90
const CONTROL = 0xb0
const SUSTAIN_PEDAL = 64
const ALL_SOUND_OFF = 120
const ALL_NOTES_OFF = 123
const LOOPBACK_PORT = /midi through/i

let state: MidiState = { status: midiSupported ? "idle" : "unsupported", keyboards: [] }
let access: MIDIAccess | null = null
let request: Promise<MidiState> | null = null
const listeners = new Set<() => void>()

const connectedInputs = () =>
  access ? [...access.inputs.values()].filter((i) => i.state === "connected" && !LOOPBACK_PORT.test(i.name ?? "")) : []

function publish(status: MidiState["status"]) {
  const keyboards = connectedInputs().map((input) => input.name || "MIDI keyboard")
  if (status !== state.status || keyboards.join("\n") !== state.keyboards.join("\n")) state = { status, keyboards }
  listeners.forEach((notify) => notify())
}

export const getMidi = () => state

export function onMidiChange(notify: () => void) {
  listeners.add(notify)
  return () => void listeners.delete(notify)
}

export const useMidi = () => useSyncExternalStore(onMidiChange, getMidi)

async function mayConnectQuietly() {
  try {
    const permission = await navigator.permissions.query({ name: "midi" as PermissionName })
    return permission.state === "granted"
  } catch {
    return false
  }
}

async function requestAccess() {
  try {
    access = await navigator.requestMIDIAccess({ sysex: false })
    access.onstatechange = () => publish("ready")
    publish("ready")
  } catch {
    publish("denied")
  }
  return state
}

export async function connectMidi(ask = false): Promise<MidiState> {
  if (!midiSupported || access) return state
  if (!ask && !(await mayConnectQuietly())) return state
  request ??= requestAccess().finally(() => (request = null))
  return request
}

export function readMidi(data: ArrayLike<number>, handlers: MidiHandlers) {
  const [command, key, value] = [data[0] & 0xf0, data[1], data[2]]
  if (data.length < 3) return
  if (command === NOTE_ON && value > 0) handlers.onNoteOn(key, value / 127)
  else if (command === NOTE_ON || command === NOTE_OFF) handlers.onNoteOff?.(key)
  else if (command === CONTROL && key === SUSTAIN_PEDAL) handlers.onPedal?.(value >= 64)
  else if (command === CONTROL && (key === ALL_SOUND_OFF || key === ALL_NOTES_OFF)) handlers.onSilence?.()
}

export class MidiInput {
  private readonly handlers: MidiHandlers
  private bound = new Set<MIDIInput>()
  private unsubscribe: (() => void) | null = null

  constructor(handlers: MidiHandlers) {
    this.handlers = handlers
  }

  start() {
    this.unsubscribe ??= onMidiChange(() => this.bind())
    this.bind()
  }

  private bind() {
    const inputs = new Set(connectedInputs())
    for (const input of this.bound) {
      if (inputs.has(input)) continue
      input.onmidimessage = null
      this.handlers.onSilence?.()
    }
    for (const input of inputs) {
      if (this.bound.has(input)) continue
      input.onmidimessage = (e) => e.data && readMidi(e.data, this.handlers)
    }
    this.bound = inputs
  }

  stop() {
    this.unsubscribe?.()
    this.unsubscribe = null
    this.bound.forEach((input) => (input.onmidimessage = null))
    this.bound.clear()
    this.handlers.onSilence?.()
  }
}
