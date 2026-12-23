export type PianoProfile = {
  version: 1
  noiseRms: number
  cents: number
  sampleRate: number
  savedAt: string
}

const KEY = "learn-piano:piano-profile"
const LOUDNESS_KEY = "learn-piano:piano-loudness"

export function loadProfile(): PianoProfile | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as PianoProfile | null
    return p?.version === 1 ? p : null
  } catch {
    return null
  }
}

export function saveProfile(p: Omit<PianoProfile, "version" | "savedAt">): PianoProfile {
  const full: PianoProfile = { version: 1, savedAt: new Date().toISOString(), ...p }
  localStorage.setItem(KEY, JSON.stringify(full))
  localStorage.removeItem(LOUDNESS_KEY)
  return full
}

export function loadLoudness(): number | null {
  const saved = Number.parseFloat(localStorage.getItem(LOUDNESS_KEY) ?? "")
  return Number.isFinite(saved) ? saved : null
}

export function saveLoudness(loudness: number) {
  localStorage.setItem(LOUDNESS_KEY, loudness.toFixed(1))
}

export function describeTuning(cents: number): string {
  const c = Math.round(cents)
  if (Math.abs(c) <= 5) return "Your piano is nicely in tune."
  const dir = c < 0 ? "flat" : "sharp"
  if (Math.abs(c) <= 30) return `Your piano is ${Math.abs(c)} cents ${dir}. That's normal, I've adjusted for it.`
  return `Your piano is quite ${dir} (${Math.abs(c)} cents). I've adjusted, but a tuner would make it sound nicer.`
}

export class NoiseMeter {
  private prev = 0
  private y = 0
  private readonly a: number
  readonly values: number[] = []
  constructor(sampleRate: number) {
    this.a = Math.exp((-2 * Math.PI * 150) / sampleRate)
  }
  push(chunk: Float32Array) {
    let s = 0
    for (let i = 0; i < chunk.length; i++) {
      this.y = this.a * (this.y + chunk[i] - this.prev)
      this.prev = chunk[i]
      s += this.y * this.y
    }
    this.values.push(Math.sqrt(s / chunk.length))
  }
  result(): number {
    const v = [...this.values].sort((a, b) => a - b)
    const r = v[Math.floor(v.length * 0.6)] ?? 0.002
    return Math.min(0.02, Math.max(0.0004, r))
  }
}
