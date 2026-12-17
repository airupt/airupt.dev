import { evaluate } from './timecycle.js'
import { applyState } from './uniforms.js'
import { fetchJson, joinUrl } from '../core/fetch.js'

export async function fetchTimecycle(manifest, dataUrl) {
  if (!manifest.timecycle) return null
  return fetchJson(joinUrl(dataUrl, manifest.timecycle)).catch(() => null)
}

export function applyTimecycle(timecycle, uniforms, weather, hour) {
  if (timecycle) applyState(uniforms, evaluate(timecycle, weather, hour))
}
