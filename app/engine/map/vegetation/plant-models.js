import * as THREE from 'three'
import { fetchBuffer } from '../core/fetch.js'
import { makePlantMaterials } from '../materials/plant.js'
import { parseKtx2 } from '../streaming/loaders.js'
import { ANISOTROPY } from '../streaming/settings.js'

const MAX_LOADING = 4
const MODEL_CACHE = 160
const IDLE_FRAMES = 600

function levelGeometry(l) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(l.position, 4, true))
  geo.setAttribute('normal', new THREE.BufferAttribute(l.normal, 4, true))
  geo.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2))
  geo.setAttribute('plantShade', new THREE.BufferAttribute(l.c0, 4, true))
  if (l.c1) geo.setAttribute('plantTint', new THREE.BufferAttribute(l.c1, 4, true))
  geo.setAttribute('plantLayer', new THREE.BufferAttribute(l.layer, 2))
  geo.setIndex(new THREE.BufferAttribute(l.index, 1))
  return geo
}

function levelMatrix(l) {
  return new THREE.Matrix4().compose(new THREE.Vector3(...l.offset), new THREE.Quaternion(), new THREE.Vector3(...l.scale))
}

async function plantTexture(ktx2, buffer) {
  if (!buffer) return null
  const texture = await parseKtx2(ktx2, buffer)
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = ANISOTROPY
  return texture
}

export class PlantModels {
  constructor({ pool, ktx2, url, shared, variants, onLoad }) {
    this.pool = pool
    this.ktx2 = ktx2
    this.url = url
    this.shared = shared
    this.variants = new Map(variants.map(v => [v.id, v]))
    this.onLoad = onLoad
    this.models = new Map()
    this.loading = 0
  }

  get size() {
    return this.models.size
  }

  get(id, frame) {
    let m = this.models.get(id)
    if (!m) {
      m = { state: 'idle', used: 0 }
      this.models.set(id, m)
    }
    m.used = frame
    if (m.state === 'idle' && this.loading < MAX_LOADING) this.load(id, m)
    return m
  }

  async load(id, m) {
    const info = this.variants.get(id)
    if (!info) {
      m.state = 'failed'
      return
    }
    m.state = 'loading'
    this.loading++
    try {
      const data = await this.pool.decode(await fetchBuffer(`${this.url}plants/${info.file}`), 'plantMesh')
      const texture = await plantTexture(this.ktx2, data.ktx2)
      Object.assign(m, makePlantMaterials(this.shared, texture, data.tinted))
      m.texture = texture
      m.levels = data.levels.map(l => ({ distance: l.distance, geo: levelGeometry(l), matrix: levelMatrix(l) }))
      m.state = 'ready'
      this.onLoad?.()
    } catch (err) {
      console.warn('plant model', id, err)
      m.state = 'failed'
    } finally {
      this.loading--
    }
  }

  trim(frame, inUse) {
    if (this.models.size <= MODEL_CACHE) return
    const idle = [...this.models.entries()]
      .filter(([, m]) => m.state === 'ready' && frame - m.used > IDLE_FRAMES)
      .sort((a, b) => a[1].used - b[1].used)
    for (const [id, m] of idle.slice(0, this.models.size - MODEL_CACHE)) {
      if (inUse(m.material)) continue
      for (const l of m.levels) l.geo.dispose()
      m.texture?.dispose()
      m.material.dispose()
      m.depth.dispose()
      this.models.delete(id)
    }
  }
}
