import * as THREE from 'three'
import { fetchBuffer } from '../core/fetch.js'
import { makeLightMaterial } from '../materials/light.js'

const LIGHT_BYTES = 16

function readLights(buffer) {
  const count = Math.floor(buffer.byteLength / LIGHT_BYTES)
  const f = new Float32Array(buffer, 0, count * 4)
  const b = new Uint8Array(buffer, 0, count * LIGHT_BYTES)
  const position = new Float32Array(3 * count)
  const light = new Uint8Array(4 * count)
  for (let i = 0; i < count; i++) {
    position[3 * i] = f[4 * i]
    position[3 * i + 1] = f[4 * i + 2]
    position[3 * i + 2] = -f[4 * i + 1]
    for (let j = 0; j < 4; j++) light[4 * i + j] = b[LIGHT_BYTES * i + 12 + j]
  }
  return { position, light }
}

export async function loadLights(url, shared, renderer) {
  const { position, light } = readLights(await fetchBuffer(url))
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geo.setAttribute('lightPoint', new THREE.BufferAttribute(light, 4, true))
  geo.computeBoundingSphere()
  const points = new THREE.Points(geo, makeLightMaterial(shared, renderer.getPixelRatio()))
  points.renderOrder = 3
  return points
}
