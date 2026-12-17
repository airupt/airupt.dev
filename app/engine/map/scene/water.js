import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { fetchJson, joinUrl } from '../core/fetch.js'

const OCEAN_SIZE = 60000
const SEA_LEVEL = 0.01

export function createOcean(material) {
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(OCEAN_SIZE, OCEAN_SIZE).rotateX(-Math.PI / 2), material)
  ocean.renderOrder = -1
  return ocean
}

function quadGeometry([x0, y0, x1, y1, z]) {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateX(-Math.PI / 2)
  g.translate((x0 + x1) / 2, z, -(y0 + y1) / 2)
  return g
}

export async function loadInlandWater(dataUrl, path, material) {
  const { quads } = await fetchJson(joinUrl(dataUrl, path))
  const geos = quads.filter(q => Math.abs(q[4]) >= SEA_LEVEL).map(quadGeometry)
  return geos.length ? new THREE.Mesh(mergeGeometries(geos), material) : null
}
