import { gtaBox } from '../core/axes.js'

function createTile(info) {
  return {
    info,
    level: null,
    box: gtaBox(info.min, info.max),
    state: 'idle',
    group: null,
    treeMesh: null,
    plants: null,
    glow: [],
    uniforms: null,
    bytes: 0,
    used: 0,
    keep: 0,
    treesUsed: 0,
    children: []
  }
}

const key = (x, y) => `${x}_${y}`

function linkChildren(levels) {
  for (let i = 1; i < levels.length; i++) {
    const parent = levels[i - 1]
    for (const tile of levels[i].tiles.values()) {
      const p = parent.tiles.get(key(tile.info.x >> 1, tile.info.y >> 1))
      if (p) p.children.push(tile)
    }
  }
}

export function buildLevels(manifest) {
  const fileUsers = new Map()
  const levels = manifest.levels.map((info, index) => {
    const level = { info, index, name: info.name, tiles: new Map() }
    for (const t of info.tiles) {
      const tile = createTile(t)
      tile.level = level
      level.tiles.set(key(t.x, t.y), tile)
      fileUsers.set(t.file, (fileUsers.get(t.file) ?? 0) + 1)
    }
    return level
  })
  linkChildren(levels)
  const byName = Object.fromEntries(levels.map(l => [l.name, l]))
  return { levels, byName, fileUsers }
}

export function* allTiles(levels) {
  for (const level of levels) yield* level.tiles.values()
}
