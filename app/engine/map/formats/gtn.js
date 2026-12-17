import { Reader, interleave, pad4, toThreeAxes, quantisedTransform } from './binary.js'

export const KINDS = ['opaque', 'decal', 'cutout', 'glow']
export const MATERIAL_VEC4S = 20

const MIN_VERSION = 7
const MAX_VERSION = 11
const CELL_BYTES = 28
const ATLAS_ENTRY_BYTES = 20
const WATER_TYPE = [1.5, 2.5]
const SEA_LEVEL_EPSILON = 0.005

const rowFloatsFor = version => (version >= 10 ? 20 : version === 9 ? 16 : 15) * 4

function readHeader(r) {
  const magic = String.fromCharCode(...r.bytes.subarray(0, 4))
  r.skip(4)
  const version = r.u32()
  if (magic !== 'GTN1' || version < MIN_VERSION || version > MAX_VERSION) throw new Error(`unsupported tile ${magic} v${version}`)
  const origin = [r.f32(), r.f32(), r.f32()]
  const step = [r.f32(), r.f32(), r.f32()]
  const materialCount = r.u32()
  const classCount = r.u32()
  const classes = []
  for (let i = 0; i < classCount; i++) classes.push({ vertices: r.u32(), indices: r.u32(), parts: r.u32() })
  return { version, origin, step, materialCount, classes }
}

function readMaterials(r, version, count) {
  const rowFloats = rowFloatsFor(version)
  const raw = new Float32Array(r.slice(count * rowFloats * 4))
  const materials = new Float32Array(count * MATERIAL_VEC4S * 4)
  for (let i = 0; i < count; i++) materials.set(raw.subarray(i * rowFloats, (i + 1) * rowFloats), i * MATERIAL_VEC4S * 4)
  return materials
}

function readParts(r, classes) {
  return classes.map(({ parts }) => {
    const list = []
    for (let i = 0; i < parts; i++) {
      list.push({ start: r.u32(), count: r.u32(), uv0: [r.f32(), r.f32(), r.f32(), r.f32()], uv1: [r.f32(), r.f32(), r.f32(), r.f32()] })
    }
    return list
  })
}

function skipGrid(r, version, classCount) {
  if (version < 8) return
  r.skip(16)
  for (let c = 0; c < classCount; c++) {
    const cells = r.u32()
    r.skip(cells * CELL_BYTES)
  }
}

function readAtlas(r) {
  const atlas = { width: r.u32(), height: r.u32(), pad: r.u32() }
  const entries = r.u32()
  r.skip(entries * ATLAS_ENTRY_BYTES)
  r.u32()
  const extra = r.u32()
  r.skip(extra + pad4(extra))
  return atlas
}

function deltaU16(r, count, components) {
  const out = new Uint16Array(interleave(r.block(count * components * 2), count * components, 2).buffer)
  for (let c = 0; c < components; c++) {
    let sum = 0
    for (let i = c * count, end = i + count; i < end; i++) {
      sum = (sum + out[i]) & 0xffff
      out[i] = sum
    }
  }
  return out
}

function expandUvs(parts, t0, t1, n) {
  const uv0 = new Float32Array(2 * n)
  const uv1 = new Float32Array(2 * n)
  for (const p of parts) {
    for (let i = p.start, end = p.start + p.count; i < end; i++) {
      uv0[2 * i] = p.uv0[0] + t0[i] * p.uv0[2]
      uv0[2 * i + 1] = p.uv0[1] + t0[n + i] * p.uv0[3]
      uv1[2 * i] = p.uv1[0] + t1[i] * p.uv1[2]
      uv1[2 * i + 1] = p.uv1[1] + t1[n + i] * p.uv1[3]
    }
  }
  return { uv0, uv1 }
}

function collapseSeaLevelWater(idx, q, mat, materials, n, origin, step) {
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]
    const type = materials[mat[a] * MATERIAL_VEC4S * 4]
    if (type < WATER_TYPE[0] || type > WATER_TYPE[1]) continue
    const z = q[2 * n + a]
    const flat = z === q[2 * n + idx[i + 1]] && z === q[2 * n + idx[i + 2]]
    if (flat && Math.abs(origin[2] + z * step[2]) < SEA_LEVEL_EPSILON) idx[i + 1] = idx[i + 2] = a
  }
}

function readClass(r, { vertices: n, indices: m }, c, parts, header, materials) {
  const q = deltaU16(r, n, 3)
  const nrm = new Int8Array(r.blockCopy(3 * n).buffer)
  const t0 = deltaU16(r, n, 2)
  const t1 = deltaU16(r, n, 2)
  const c0 = r.blockCopy(4 * n)
  const c1 = r.blockCopy(4 * n)
  const mat = new Uint16Array(interleave(r.block(2 * n), n, 2).buffer)
  const idx = new Int32Array(interleave(r.block(4 * m), m, 4).buffer)
  for (let i = 1; i < m; i++) idx[i] += idx[i - 1]

  const { position, normal } = toThreeAxes(q, nrm, n, true)
  const { uv0, uv1 } = expandUvs(parts[c], t0, t1, n)
  if (c === 0) collapseSeaLevelWater(idx, q, mat, materials, n, header.origin, header.step)

  return {
    kind: KINDS[c % KINDS.length],
    object: c >= KINDS.length,
    position, normal, uv0, uv1, c0, c1,
    mat: Float32Array.from(mat),
    index: n <= 65536 ? Uint16Array.from(idx) : new Uint32Array(idx.buffer)
  }
}

export function decodeGtn(buffer) {
  const r = new Reader(buffer)
  const header = readHeader(r)
  const materials = readMaterials(r, header.version, header.materialCount)
  const parts = readParts(r, header.classes)
  skipGrid(r, header.version, header.classes.length)
  const atlas = readAtlas(r)
  const meshes = []
  header.classes.forEach((cls, c) => {
    if (cls.vertices > 0) meshes.push(readClass(r, cls, c, parts, header, materials))
  })
  return {
    ...quantisedTransform(header.origin, header.step),
    materials,
    materialCount: header.materialCount,
    atlas,
    meshes
  }
}
