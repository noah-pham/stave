type Numbers = Uint8Array | Int16Array | Uint16Array | Uint32Array

export class Packed {
  readonly count: number
  readonly size: number
  private readonly bytes: Uint8Array
  private at = 8

  constructor(data: ArrayBuffer) {
    ;[this.count, this.size] = new Uint32Array(data, 0, 2)
    this.bytes = new Uint8Array(data)
  }

  read<T extends Numbers>(out: T, width: number): T {
    const rows = out.length / width
    for (let byte = 0; byte < out.BYTES_PER_ELEMENT; byte++) {
      const shift = byte * 8
      for (let column = 0; column < width; column++) {
        for (let i = column; i < out.length; i += width) out[i] |= this.bytes[this.at++] << shift
      }
    }
    for (let i = width; i < rows * width; i++) out[i] += out[i - width]
    return out
  }
}

export const scaled = (values: Numbers, unit: number) => Float32Array.from(values, (v) => v / unit)
