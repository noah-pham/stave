import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  TextureLoader,
  RepeatWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Texture,
} from 'three'
import type { Angle } from '@openpiano/motion'
import { handFile, pianoFile, plateFile, stageFile } from './files'
import { Packed, scaled } from './unpack'

export type Plates = { lit: Texture; empty: Texture }

async function unpack(name: string) {
  const file = await stageFile(name)
  const data = await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return new Packed(data)
}

export async function instrumentGeometry() {
  const file = await unpack(pianoFile)
  const { count, size } = file
  const mesh = new BufferGeometry()
  mesh.setIndex(new BufferAttribute(file.read(new Uint32Array(size), 1), 1))
  const position = file.read(new Int16Array(count * 3), 3)
  mesh.setAttribute('position', new BufferAttribute(scaled(position, 16), 3))
  mesh.setAttribute('aPart', new BufferAttribute(file.read(new Uint8Array(count * 2), 2), 2))
  return mesh
}

export async function handGeometry() {
  const file = await unpack(handFile)
  const { count, size } = file
  const mesh = new BufferGeometry()
  const position = file.read(new Int16Array(count * 3), 3)
  mesh.setAttribute('position', new BufferAttribute(scaled(position, 128), 3))
  const normal = file.read(new Int16Array(count * 3), 3)
  mesh.setAttribute('normal', new BufferAttribute(scaled(normal, 512), 3))
  mesh.setIndex(new BufferAttribute(file.read(new Uint16Array(size), 1), 1))
  mesh.setAttribute('aJoint', new BufferAttribute(file.read(new Uint8Array(count * 4), 4), 4))
  const weight = scaled(file.read(new Uint8Array(count * 4), 4), 255)
  mesh.setAttribute('aWeight', new BufferAttribute(weight, 4))
  mesh.setAttribute('aSkin', new BufferAttribute(file.read(new Uint8Array(count * 4), 4), 4, true))
  return mesh
}

const loader = new TextureLoader()

function downscaleImage(image: HTMLImageElement, maxWidth: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || !image.naturalWidth || image.naturalWidth <= maxWidth) {
    return null
  }
  const canvas = document.createElement('canvas')
  canvas.width = maxWidth
  canvas.height = Math.max(1, Math.round((image.naturalHeight * maxWidth) / image.naturalWidth))
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

async function loadPlate(name: string, maxWidth?: number): Promise<Texture> {
  const url = URL.createObjectURL(await stageFile(name))
  const tex = await loader.loadAsync(url).finally(() => URL.revokeObjectURL(url))
  if (maxWidth && tex.image instanceof HTMLImageElement) {
    const resized = downscaleImage(tex.image, maxWidth)
    if (resized) {
      tex.dispose()
      return new CanvasTexture(resized)
    }
  }
  return tex
}

export async function lightmaps(angle: Angle, maxWidth?: number): Promise<Plates> {
  const [lit, empty] = await Promise.all(
    [false, true].map((empty) => loadPlate(plateFile(angle, empty, maxWidth), maxWidth)),
  )
  return { lit, empty }
}

export function grainTexture() {
  const side = 256
  const data = new Uint8Array(side * side * 4)
  let seed = 71037
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const tex = new DataTexture(data, side, side)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}
