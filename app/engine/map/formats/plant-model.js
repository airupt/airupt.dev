import { Reader, magicOf, toThreeAxes, quantisedTransform } from './binary.js'

const HEADER_BYTES = 24
const LEVEL_BYTES = 76

function readLevelRecords(r, count) {
  const entries = []
  for (let l = 0; l < count; l++) {
    const { u, f } = r.view32(HEADER_BYTES + l * LEVEL_BYTES)
    entries.push({
      distance: f(0),
      n: u(2),
      m: u(3),
      baseIndexCount: u(4),
      wide: u(7) !== 0,
      min: [f(9), f(10), f(11)],
      scale: [f(12), f(13), f(14)],
      uvLo: [f(15), f(16)],
      uvScale: [f(17), f(18)]
    })
  }
  r.at = HEADER_BYTES + count * LEVEL_BYTES
  return entries
}

function readLevel(r, rec, tinted) {
  const { n, m } = rec
  const q = new Uint16Array(r.blockCopy(6 * n).buffer)
  const nrm = new Int8Array(r.blockCopy(3 * n).buffer)
  const uvq = new Uint16Array(r.blockCopy(4 * n).buffer)
  const c0 = r.blockCopy(4 * n)
  const c1 = r.blockCopy(4 * n)
  const layer = r.blockCopy(n)
  const kind = r.blockCopy(n)
  const index = rec.wide ? new Uint32Array(r.blockCopy(4 * m).buffer) : new Uint16Array(r.blockCopy(2 * m).buffer)

  const { position, normal } = toThreeAxes(q, nrm, n, false)
  const uv = new Float32Array(2 * n)
  const layers = new Uint8Array(2 * n)
  for (let i = 0; i < n; i++) {
    uv[2 * i] = rec.uvLo[0] + uvq[2 * i] * rec.uvScale[0]
    uv[2 * i + 1] = rec.uvLo[1] + uvq[2 * i + 1] * rec.uvScale[1]
    layers[2 * i] = layer[i]
    layers[2 * i + 1] = kind[i]
  }
  return {
    distance: rec.distance,
    ...quantisedTransform(rec.min, rec.scale),
    position, normal, uv, c0,
    c1: tinted ? c1 : null,
    layer: layers,
    index: index.subarray(0, rec.baseIndexCount || m)
  }
}

export function decodePlantModel(buffer) {
  const r = new Reader(buffer)
  if (magicOf(buffer) !== 'GTP1' || r.view.getUint32(4, true) !== 2) throw new Error('unsupported plant model')
  r.at = 8
  const levelCount = r.u32()
  const layers = r.u32()
  const layerSize = r.u32()
  const tinted = (r.u32() & 1) !== 0
  const levels = readLevelRecords(r, levelCount).map(rec => readLevel(r, rec, tinted))
  const ktxLength = r.u32()
  const ktx2 = ktxLength > 0 ? r.slice(ktxLength) : null
  return { levels, layers, layerSize, tinted, ktx2 }
}
