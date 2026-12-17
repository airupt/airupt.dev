import * as THREE from 'three'

function half(h) {
  const s = h & 0x8000 ? -1 : 1
  const e = (h >> 10) & 0x1f
  const f = h & 0x3ff
  if (e === 0) return s * 2 ** -14 * (f / 1024)
  if (e === 31) return f ? NaN : s * Infinity
  return s * 2 ** (e - 15) * (1 + f / 1024)
}

export async function parseDict(buffer) {
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
  const v = new DataView(await new Response(stream).arrayBuffer())
  let o = 1
  const animCount = v.getUint16(o, true)
  const clipCount = v.getUint16(o + 2, true)
  o += 4
  const clips = []
  for (let c = 0; c < clipCount; c++) {
    const n = v.getUint16(o, true)
    o += 2
    const parts = []
    for (let p = 0; p < n; p++) {
      parts.push({ anim: v.getUint16(o, true), start: v.getFloat32(o + 2, true), end: v.getFloat32(o + 6, true), rate: v.getFloat32(o + 10, true) || 1 })
      o += 14
    }
    clips.push(parts)
  }
  const anims = []
  for (let a = 0; a < animCount; a++) {
    const frames = v.getUint16(o, true)
    const duration = v.getFloat32(o + 2, true)
    const trackCount = v.getUint16(o + 6, true)
    o += 8
    const tracks = []
    for (let t = 0; t < trackCount; t++) {
      const tag = v.getUint16(o, true)
      const type = v.getUint8(o + 2)
      const n = v.getUint16(o + 3, true)
      o += 5
      const keys = new Uint16Array(n)
      for (let i = 0; i < n; i++) {
        keys[i] = v.getUint16(o, true)
        o += 2
      }
      const values = new Float32Array(n * 4)
      for (let i = 0; i < n; i++) {
        if (type === 1) {
          const x = v.getInt16(o, true) / 32767
          const y = v.getInt16(o + 2, true) / 32767
          const z = v.getInt16(o + 4, true) / 32767
          values.set([x, z, -y, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))], i * 4)
        } else {
          const x = half(v.getUint16(o, true))
          const y = half(v.getUint16(o + 2, true))
          const z = half(v.getUint16(o + 4, true))
          values.set([x, z, -y, 0], i * 4)
        }
        o += 6
      }
      tracks.push({ tag, type, keys, values })
    }
    anims.push({ frames, duration, tracks })
  }
  return { clips, anims }
}

export function createRig(root) {
  const bones = []
  root.traverse((o) => {
    if (o.isBone && typeof o.userData.tag === 'number') bones.push(o)
  })
  return {
    bones,
    byTag: new Map(bones.map(b => [b.userData.tag, b])),
    rest: new Map(bones.map(b => [b, { p: b.position.clone(), q: b.quaternion.clone() }]))
  }
}

export function clipDuration(parts) {
  return Math.max(0, ...parts.map(p => (p.end - p.start) / p.rate))
}

const qa = new THREE.Quaternion()
const qb = new THREE.Quaternion()

export function pose(rig, dict, parts, time, { mover = false } = {}) {
  for (const [bone, r] of rig.rest) {
    bone.position.copy(r.p)
    bone.quaternion.copy(r.q)
  }
  let applied = 0
  for (const p of parts) {
    const anim = dict.anims[p.anim]
    if (!anim) continue
    const at = Math.min(p.end, p.start + time * p.rate)
    const frame = anim.duration > 0 ? (at / anim.duration) * (anim.frames - 1) : 0
    for (const t of anim.tracks) {
      const bone = rig.byTag.get(t.tag)
      if (!bone || (!mover && t.tag === 0 && t.type !== 1)) continue
      const { keys, values } = t
      let k = 0
      if (keys.length > 1) {
        let lo = 0
        let hi = keys.length - 1
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1
          if (keys[mid] <= frame) lo = mid
          else hi = mid
        }
        k = lo
      }
      const k1 = Math.min(k + 1, keys.length - 1)
      const span = keys[k1] - keys[k]
      const f = span > 0 ? Math.min(1, Math.max(0, (frame - keys[k]) / span)) : 0
      if (t.type === 1) {
        qa.fromArray(values, k * 4)
        qb.fromArray(values, k1 * 4)
        bone.quaternion.slerpQuaternions(qa, qb, f)
      } else {
        const a = k * 4
        const b = k1 * 4
        bone.position.set(values[a] + (values[b] - values[a]) * f, values[a + 1] + (values[b + 1] - values[a + 1]) * f, values[a + 2] + (values[b + 2] - values[a + 2]) * f)
      }
      applied++
    }
  }
  return applied
}
