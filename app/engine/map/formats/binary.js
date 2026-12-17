export const pad4 = n => (4 - (n % 4)) % 4

export function magicOf(buffer) {
  return String.fromCharCode(...new Uint8Array(buffer, 0, 4))
}

export function interleave(src, count, width) {
  const out = new Uint8Array(count * width)
  for (let plane = 0; plane < width; plane++) {
    const base = plane * count
    for (let i = 0; i < count; i++) out[i * width + plane] = src[base + i]
  }
  return out
}

export class Reader {
  constructor(buffer, at = 0) {
    this.buffer = buffer
    this.view = new DataView(buffer)
    this.bytes = new Uint8Array(buffer)
    this.at = at
  }

  u32() {
    const v = this.view.getUint32(this.at, true)
    this.at += 4
    return v
  }

  f32() {
    const v = this.view.getFloat32(this.at, true)
    this.at += 4
    return v
  }

  skip(n) {
    this.at += n
  }

  view32(index) {
    return { u: i => this.view.getUint32(index + 4 * i, true), f: i => this.view.getFloat32(index + 4 * i, true) }
  }

  slice(n) {
    const out = this.buffer.slice(this.at, this.at + n)
    this.at += n
    return out
  }

  block(n) {
    const b = this.bytes.subarray(this.at, this.at + n)
    this.at += n + pad4(n)
    return b
  }

  blockCopy(n) {
    const b = this.bytes.slice(this.at, this.at + n)
    this.at += n + pad4(n)
    return b
  }
}

export function toThreeAxes(q, nrm, n, planar) {
  const position = new Uint16Array(4 * n)
  const normal = new Int8Array(4 * n)
  for (let i = 0; i < n; i++) {
    const x = planar ? q[i] : q[3 * i]
    const y = planar ? q[n + i] : q[3 * i + 1]
    const z = planar ? q[2 * n + i] : q[3 * i + 2]
    position[4 * i] = x
    position[4 * i + 1] = z
    position[4 * i + 2] = 65535 - y
    normal[4 * i] = nrm[3 * i]
    normal[4 * i + 1] = nrm[3 * i + 2]
    normal[4 * i + 2] = -nrm[3 * i + 1]
  }
  return { position, normal }
}

export function quantisedTransform(min, step) {
  return {
    offset: [min[0], min[2], -min[1] - 65535 * step[1]],
    scale: [65535 * step[0], 65535 * step[2], 65535 * step[1]]
  }
}
