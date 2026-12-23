import workletUrl from "./capture.worklet.ts?worker&url"
import { isHomeScreenApp, isIOS } from "@/lib/platform"
import { getAudioContext, holdMicSession, onContextReplaced, resumeContext } from "@/music/session"

export type MicError = "unsupported" | "denied" | "no-device" | "lost" | "failed"

const loaded = new WeakSet<AudioContext>()

type Graph = { source: MediaStreamAudioSourceNode; node: AudioWorkletNode; sink: GainNode }

export class MicInput {
  private stream: MediaStream | null = null
  private graph: Graph | null = null
  private releaseSession: (() => void) | null = null
  private unsubscribe: (() => void) | null = null
  private attempt = 0
  private readonly onChunk: (chunk: Float32Array) => void
  private readonly onLost?: () => void

  constructor(onChunk: (chunk: Float32Array) => void, onLost?: () => void) {
    this.onChunk = onChunk
    this.onLost = onLost
  }

  async start(): Promise<number> {
    if (this.stream) return getAudioContext().sampleRate
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === "undefined") {
      throw new MicFailure("unsupported")
    }
    const attempt = ++this.attempt
    this.releaseSession ??= holdMicSession()
    let stream: MediaStream | null = null
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      })
      if (attempt === this.attempt) {
        const graph = await connect(stream, this.onChunk)
        if (attempt === this.attempt) this.adopt(stream, graph)
        else disconnect(graph)
      }
      if (attempt !== this.attempt) stopTracks(stream)
      return getAudioContext().sampleRate
    } catch (e) {
      if (stream) stopTracks(stream)
      if (attempt !== this.attempt) return getAudioContext().sampleRate
      this.stop()
      throw new MicFailure(reasonFor(e))
    }
  }

  private adopt(stream: MediaStream, graph: Graph) {
    this.stream = stream
    this.graph = graph
    this.unsubscribe = onContextReplaced(() => void this.reconnect())
    stream.getAudioTracks().forEach((track) => {
      track.onended = () => {
        if (this.stream !== stream) return
        this.stop()
        this.onLost?.()
      }
    })
  }

  private async reconnect() {
    const stream = this.stream
    if (!stream) return
    if (this.graph) disconnect(this.graph)
    this.graph = null
    try {
      const graph = await connect(stream, this.onChunk)
      if (this.stream === stream) this.graph = graph
      else disconnect(graph)
    } catch {
      if (this.stream !== stream) return
      this.stop()
      this.onLost?.()
    }
  }

  stop() {
    this.attempt++
    this.unsubscribe?.()
    this.unsubscribe = null
    if (this.graph) disconnect(this.graph)
    if (this.stream) stopTracks(this.stream)
    this.graph = null
    this.stream = null
    this.releaseSession?.()
    this.releaseSession = null
  }
}

async function connect(stream: MediaStream, onChunk: (chunk: Float32Array) => void): Promise<Graph> {
  const ctx = getAudioContext()
  if (!loaded.has(ctx)) {
    await ctx.audioWorklet.addModule(workletUrl)
    loaded.add(ctx)
  }
  await resumeContext(ctx)
  const source = ctx.createMediaStreamSource(stream)
  const node = new AudioWorkletNode(ctx, "lp-capture", { numberOfInputs: 1, numberOfOutputs: 1 })
  node.port.onmessage = (e: MessageEvent<Float32Array>) => onChunk(e.data)
  const sink = ctx.createGain()
  sink.gain.value = 0
  source.connect(node).connect(sink).connect(ctx.destination)
  return { source, node, sink }
}

function disconnect({ source, node, sink }: Graph) {
  node.port.close()
  source.disconnect()
  node.disconnect()
  sink.disconnect()
}

function stopTracks(stream: MediaStream) {
  stream.getTracks().forEach((track) => {
    track.onended = null
    track.stop()
  })
}

function reasonFor(e: unknown): MicError {
  const name = (e as DOMException)?.name
  if (name === "NotAllowedError" || name === "SecurityError") return "denied"
  if (name === "NotFoundError" || name === "OverconstrainedError") return "no-device"
  return "failed"
}

export class MicFailure extends Error {
  readonly reason: MicError
  constructor(reason: MicError) {
    super(reason)
    this.reason = reason
  }
}

export function micErrorText(reason: MicError): string {
  switch (reason) {
    case "unsupported":
      return "This browser can't listen. Try Safari or Chrome."
    case "denied":
      if (isHomeScreenApp()) return "The microphone is off. Close Stave, open it again, and tap Allow."
      if (isIOS) return "The microphone is off. Allow it in Safari’s page menu, under Website Settings."
      return "The microphone is off. Allow it in your browser settings, then try again."
    case "no-device":
      return "No microphone found."
    case "lost":
      return "The microphone stopped. Tap the mic to start again."
    default:
      return "The microphone didn't start. Try again."
  }
}
