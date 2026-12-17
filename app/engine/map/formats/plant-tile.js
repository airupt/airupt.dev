import { Reader, magicOf, pad4 } from './binary.js'

export const PLANT_STRIDE = 10

function hash01(x, z) {
  const h = 43758.5453 * Math.sin(12.9898 * x + 78.233 * z)
  return h - Math.floor(h)
}

export function decodePlantTile(buffer) {
  if (magicOf(buffer) !== 'GTI1') throw new Error('unsupported plant tile')
  const r = new Reader(buffer, 4)
  const count = r.u32()
  const variant = new Uint16Array(r.slice(2 * count))
  r.skip(pad4(2 * count))
  const pos = new Float32Array(r.slice(12 * count))
  const rot = new Int16Array(r.slice(8 * count))
  const scale = new Float32Array(r.slice(8 * count))

  const data = new Float32Array(PLANT_STRIDE * count)
  const groups = []
  for (let i = 0; i < count; i++) {
    const o = PLANT_STRIDE * i
    const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2]
    data[o] = x
    data[o + 1] = y
    data[o + 2] = z
    data[o + 3] = hash01(x, z)
    const q = [0, 1, 2, 3].map(j => rot[4 * i + j] / 32767)
    const len = Math.hypot(...q) || 1
    for (let j = 0; j < 4; j++) data[o + 4 + j] = q[j] / len
    data[o + 8] = scale[2 * i]
    data[o + 9] = scale[2 * i + 1]
    if (i === 0 || variant[i] !== variant[i - 1]) {
      if (groups.length) groups[groups.length - 1].end = i
      groups.push({ variant: variant[i], start: i, end: count })
    }
  }
  return { data, groups, count }
}
