import * as THREE from 'three'
import { bakedVertex, bakedFragment } from '../shaders/baked.js'

export const ALPHA_CUTOFF = 0.33

export function makeBakedMaterial(map, cutout, shared) {
  return new THREE.ShaderMaterial({
    vertexShader: bakedVertex,
    fragmentShader: bakedFragment,
    uniforms: { ...shared, map: { value: map }, gAlphaCut: { value: cutout ? ALPHA_CUTOFF : 0 } },
    side: THREE.DoubleSide,
    toneMapped: false
  })
}
