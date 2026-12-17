import { KEEP_MB } from './settings.js'

const MB = 1048576
const lastUse = t => Math.max(t.used, t.keep, t.treesUsed)

export function pickEvictions(levels, frame) {
  let total = 0
  const candidates = []
  for (const level of levels.slice(1)) {
    for (const tile of level.tiles.values()) {
      if (tile.state !== 'ready') continue
      total += tile.bytes
      if (lastUse(tile) !== frame) candidates.push(tile)
    }
  }
  if (total / MB < KEEP_MB) return []
  candidates.sort((a, b) => lastUse(a) - lastUse(b))
  const out = []
  for (const tile of candidates) {
    if (total / MB < KEEP_MB * 0.8) break
    total -= tile.bytes
    out.push(tile)
  }
  return out
}
