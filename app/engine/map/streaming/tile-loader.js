import { FileCache, sliceTilePart } from './files.js'
import { buildGlbTile } from './glb-tile.js'
import { buildGtnTile, pickAtlas } from './gtn-tile.js'

export class TileLoader {
  constructor({ url, fileUsers, loaders, pool, shared, trees, plants }) {
    this.url = url
    this.files = new FileCache(url, fileUsers)
    this.loaders = loaders
    this.pool = pool
    this.shared = shared
    this.trees = trees
    this.plants = plants
  }

  async load(tile, distance) {
    const buffer = await this.files.get(tile.info.file)
    const part = name => sliceTilePart(buffer, tile.info, name)
    const [mesh, plants] = await Promise.all([
      tile.info.parts.glb ? buildGlbTile(this.loaders.gltf, part('glb'), this.shared) : this.gtn(tile, part('near'), distance),
      this.decodePlants(tile, part)
    ])
    const trees = tile.info.parts.trees ? this.trees.build(tile.level, part('trees')) : null
    return { ...mesh, trees, plants }
  }

  async gtn(tile, buffer, distance) {
    const { path, skip } = pickAtlas(tile, distance)
    const [data, atlas] = await Promise.all([
      this.pool.decode(buffer, 'gtn'),
      path ? this.loaders.ktx2.loadAsync(this.url + path) : null
    ])
    return buildGtnTile({ tile, data, atlas, skip, shared: this.shared })
  }

  decodePlants(tile, part) {
    if (!this.plants || !tile.info.parts.plants) return null
    return this.plants.decodeTile(part('plants')).catch((err) => {
      console.warn('plants', tile.info.id, err)
      return null
    })
  }
}

export function disposeGroup(group) {
  group.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.dispose()
    o.material.uniforms?.map?.value?.dispose()
    o.material.dispose()
  })
  for (const d of group.userData.dispose ?? []) d?.dispose()
}
