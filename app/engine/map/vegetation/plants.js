import * as THREE from 'three'
import { PLANT_STRIDE } from '../formats/plant-tile.js'
import { PlantModels } from './plant-models.js'

export const PLANT_RANGE = 240

function pickLevel(levels, distance) {
  const level = levels.findIndex(l => distance < l.distance)
  return level < 0 ? levels.length - 1 : level
}

function instanceMesh(model, level, buffer, group) {
  const geo = new THREE.InstancedBufferGeometry()
  for (const [name, attr] of Object.entries(level.geo.attributes)) geo.setAttribute(name, attr)
  geo.index = level.geo.index
  const offset = group.start * PLANT_STRIDE
  geo.setAttribute('plantPosition', new THREE.InterleavedBufferAttribute(buffer, 4, offset))
  geo.setAttribute('plantRotation', new THREE.InterleavedBufferAttribute(buffer, 4, offset + 4))
  geo.setAttribute('plantScale', new THREE.InterleavedBufferAttribute(buffer, 2, offset + 8))
  geo.instanceCount = group.end - group.start
  const mesh = new THREE.Mesh(geo, model.material)
  mesh.customDepthMaterial = model.depth
  mesh.castShadow = true
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.matrix.copy(level.matrix)
  mesh.matrixWorld.copy(level.matrix)
  mesh.matrixWorldAutoUpdate = false
  return mesh
}

export class Plants {
  constructor({ pool, ktx2, url, shared, root, index, onChange }) {
    this.pool = pool
    this.root = root
    this.frame = 0
    this.models = new PlantModels({ pool, ktx2, url, shared, variants: index.variants, onLoad: onChange })
  }

  get loading() {
    return this.models.loading
  }

  async decodeTile(buffer) {
    const tile = await this.pool.decode(buffer, 'plantTile')
    return {
      groups: tile.groups.map(g => ({ ...g, meshes: new Map() })),
      buffer: new THREE.InstancedInterleavedBuffer(tile.data, PLANT_STRIDE),
      count: tile.count,
      bytes: tile.data.byteLength
    }
  }

  show(tile, distance) {
    const plants = tile.plants
    for (const g of plants.groups) {
      const model = this.models.get(g.variant, this.frame)
      if (model.state !== 'ready') continue
      const level = pickLevel(model.levels, distance)
      let mesh = g.meshes.get(level)
      if (!mesh) {
        mesh = instanceMesh(model, model.levels[level], plants.buffer, g)
        g.meshes.set(level, mesh)
        this.root.add(mesh)
      }
      for (const [l, other] of g.meshes) other.visible = l === level
    }
  }

  hide(tile) {
    for (const g of tile.plants.groups) for (const m of g.meshes.values()) m.visible = false
  }

  release(tile) {
    if (!tile.plants) return
    for (const g of tile.plants.groups) {
      for (const mesh of g.meshes.values()) {
        this.root.remove(mesh)
        mesh.geometry.dispose()
      }
    }
    tile.plants = null
  }

  trim() {
    this.models.trim(this.frame, (material) => {
      let used = false
      this.root.traverse((o) => {
        if (o.material === material) used = true
      })
      return used
    })
  }
}
