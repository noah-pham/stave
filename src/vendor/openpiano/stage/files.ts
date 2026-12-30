import type { Angle } from '@openpiano/motion/views'

const SMALL_PLATE = 2560
const path = import.meta.env.BASE_URL + 'stage/'
const kept = new Map<string, Promise<Blob>>()

export const handFile = 'hand.mesh?v=1'
export const pianoFile = 'upright/piano.mesh?v=1'

export function plateFile(angle: Angle, empty: boolean, maxWidth = Infinity) {
  const size = maxWidth <= SMALL_PLATE ? '-' + SMALL_PLATE : ''
  return 'upright/' + angle + (empty ? '-open' : '') + size + '.webp?v=17'
}

export function stageFile(name: string, priority: RequestPriority = 'auto'): Promise<Blob> {
  let file = kept.get(name)
  if (!file) {
    file = fetch(path + name, { priority }).then((res) => {
      if (!res.ok) throw Error('Could not load ' + name)
      return res.blob()
    })
    file.catch(() => kept.delete(name))
    kept.set(name, file)
  }
  return file
}

export function preloadStageFiles(angle: Angle, maxWidth: number, priority?: RequestPriority) {
  for (const name of [pianoFile, handFile, plateFile(angle, false, maxWidth), plateFile(angle, true, maxWidth)])
    stageFile(name, priority).catch(() => {})
}
