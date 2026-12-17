import * as THREE from 'three'
import { waterVertex, waterFragment } from '../shaders/water.js'

export function makeWaterMaterial(shared) {
  return new THREE.ShaderMaterial({
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
    uniforms: shared,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
  })
}
