import * as THREE from 'three'
import { fetchJson } from '../core/fetch.js'
import { DecodePool } from '../decoding/pool.js'
import { TreeCards } from '../vegetation/tree-cards.js'
import { Plants, PLANT_RANGE } from '../vegetation/plants.js'
import { buildLevels, allTiles } from './levels.js'
import { createLoaders } from './loaders.js'
import { TileLoader, disposeGroup } from './tile-loader.js'
import { pickEvictions } from './eviction.js'
import { REFINE, OBJECTS_RANGE, MAX_REQUESTS, EVICT_EVERY } from './settings.js'

const NIGHT_GLOW = 0.01
const OFFSCREEN_PENALTY = 4
const LEVEL_BONUS = 50

export class MapStreamer {
  constructor({ url, renderer, shared, onChange }) {
    this.url = url.endsWith('/') ? url : `${url}/`
    this.shared = shared
    this.onChange = onChange
    this.root = new THREE.Group()
    this.root.name = 'map'
    this.loaders = createLoaders(renderer)
    this.pool = new DecodePool()
    this.trees = new TreeCards({ ktx2: this.loaders.ktx2, url: this.url, shared, root: this.root })
    this.plants = null
    this.pending = 0
    this.frame = 0
    this.night = 0
    this.queue = []
    this.frustum = new THREE.Frustum()
    this.projection = new THREE.Matrix4()
    shared.gPlantRadius.value = PLANT_RANGE
  }

  async load() {
    const manifest = await fetchJson(`${this.url}manifest.json`, { cache: 'no-cache' })
    this.manifest = manifest
    const { levels, byName, fileUsers } = buildLevels(manifest)
    this.plants = await this.initPlants(manifest)
    this.loader = new TileLoader({
      url: this.url,
      fileUsers,
      loaders: this.loaders,
      pool: this.pool,
      shared: this.shared,
      trees: this.trees,
      plants: this.plants
    })
    this.byName = byName
    this.levels = levels
    return manifest
  }

  async initPlants(manifest) {
    if (!manifest.plants?.index) return null
    try {
      const index = await fetchJson(this.url + manifest.plants.index)
      return new Plants({ pool: this.pool, ktx2: this.loaders.ktx2, url: this.url, shared: this.shared, root: this.root, index, onChange: () => this.onChange?.() })
    } catch (err) {
      console.warn('plants index:', err)
      return null
    }
  }

  update(camera) {
    if (!this.levels) return
    this.frame++
    this.cameraPos = camera.position
    this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (this.plants) this.plants.frame = this.frame
    this.queue = []
    for (const tile of this.levels[0].tiles.values()) this.visit(tile)
    this.applyVisibility()
    this.request()
    if (this.frame % EVICT_EVERY === 0) for (const tile of pickEvictions(this.levels, this.frame)) this.release(tile)
    this.plants?.trim()
  }

  applyVisibility() {
    const glowOn = this.night > NIGHT_GLOW
    for (const tile of allTiles(this.levels)) {
      if (tile.state !== 'ready') continue
      const shown = tile.used === this.frame
      tile.group.visible = shown
      for (const g of tile.glow) g.visible = glowOn
      if (tile.treeMesh) tile.treeMesh.visible = tile.treesUsed === this.frame
      if (tile.plants && !shown) this.plants.hide(tile)
    }
  }

  distance(tile) {
    return tile.box.distanceToPoint(this.cameraPos)
  }

  childrenReady(tile) {
    let ready = true
    for (const c of tile.children) {
      if (c.state === 'ready') c.keep = this.frame
      else if (c.state !== 'failed') {
        ready = false
        this.want(c)
      }
    }
    return ready
  }

  visit(tile) {
    const d = this.distance(tile)
    const name = tile.level.name
    const refine = REFINE[name]
    if (refine !== undefined && d < refine && tile.children.length && this.childrenReady(tile)) {
      if (name === 'near') this.keepTreesUnderPlants(tile)
      for (const c of tile.children) this.visit(c)
      return
    }
    this.show(tile, d)
    if (name === 'hd' && d < OBJECTS_RANGE) this.showObjects(tile)
  }

  keepTreesUnderPlants(tile) {
    if (tile.state !== 'ready' || !tile.treeMesh) return
    tile.treesUsed = this.frame
    this.trees.setCullNear(tile.treeMesh, this.plants ? PLANT_RANGE : 0)
  }

  showObjects(tile) {
    for (const c of tile.children) {
      const dc = this.distance(c)
      if (dc < OBJECTS_RANGE) this.show(c, dc)
    }
  }

  show(tile, d) {
    if (tile.state !== 'ready') {
      this.want(tile, d)
      return
    }
    tile.used = this.frame
    if (tile.treeMesh) {
      tile.treesUsed = this.frame
      this.trees.setCullNear(tile.treeMesh, 0)
    }
    const plantsOn = !!(tile.plants && this.plants && d < PLANT_RANGE)
    if (tile.uniforms) tile.uniforms.gHidePlantGround.value = plantsOn ? 1 : 0
    if (plantsOn) this.plants.show(tile, d)
    else if (tile.plants) this.plants.hide(tile)
  }

  want(tile, d = this.distance(tile)) {
    if (tile.state !== 'idle') return
    const visible = this.frustum.intersectsBox(tile.box)
    this.queue.push({ tile, rank: d * (visible ? 1 : OFFSCREEN_PENALTY) - tile.level.index * LEVEL_BONUS })
  }

  request() {
    this.queue.sort((a, b) => a.rank - b.rank)
    for (const { tile } of this.queue) {
      if (this.pending >= MAX_REQUESTS) break
      if (tile.state === 'idle') this.fetchTile(tile)
    }
  }

  async fetchTile(tile) {
    tile.state = 'loading'
    this.pending++
    try {
      const built = await this.loader.load(tile, this.distance(tile))
      built.group.visible = false
      this.root.add(built.group)
      tile.group = built.group
      tile.glow = built.glow
      tile.uniforms = built.uniforms
      tile.bytes = built.bytes
      tile.treeMesh = built.trees
      tile.bytes += built.trees?.userData.bytes ?? 0
      if (built.plants) {
        tile.plants = built.plants
        tile.bytes += built.plants.bytes
      }
      tile.state = 'ready'
    } catch (err) {
      console.warn(`tile ${tile.level.name}/${tile.info.id}:`, err)
      tile.state = 'failed'
    } finally {
      this.pending--
      this.onChange?.()
    }
  }

  release(tile) {
    this.root.remove(tile.group)
    disposeGroup(tile.group)
    this.trees.dispose(tile.treeMesh)
    this.plants?.release(tile)
    Object.assign(tile, { group: null, treeMesh: null, uniforms: null, glow: [], state: 'idle', bytes: 0 })
  }

  dispose() {
    this.pool.dispose()
    this.loaders.ktx2.dispose()
  }
}
