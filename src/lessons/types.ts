export type Moment = {
  rh?: string[]
  lh?: string[]
  chord?: string
  beats?: number
  rhBeats?: number
  hint?: string
  fingers?: Finger[]
  leftFingers?: Finger[]
}

export type Choice = { label: string; detail?: string; goTo: string; again?: boolean }

export type Tip = { about: "hands" | "move" | "rhythm" | "listen" | "practice"; text: string }

export type Step = {
  id: string
  kind: "explain" | "sequence" | "choose"
  title: string
  body: string
  tips?: Tip[]
  focus?: { rh?: string[]; lh?: string[] }
  focusLabels?: Record<string, string>
  sequence?: Moment[]
  tempo?: number
  range?: [string, string]
  choices?: Choice[]
}

type Chapter = {
  id: string
  title: string
  steps: Step[]
}

export type Finger = 1 | 2 | 3 | 4 | 5

export type HandPosition = {
  rh?: Record<string, Finger>
  lh?: Record<string, Finger>
  chords?: Record<string, Finger[]>
}

export type Lesson = {
  id: string
  title: string
  composer: string
  subtitle: string
  key: string
  tempo: number
  level: string
  minutes: number
  method: string
  cover?: { src: string; srcSet?: string; width: number; height: number }
  scene?: string
  sharedBy?: string
  publishedAt?: string
  handPosition?: HandPosition
  chapters: Chapter[]
}
