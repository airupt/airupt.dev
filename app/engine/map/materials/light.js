import * as THREE from 'three'
import { lightVertex, lightFragment } from '../shaders/light.js'

export function makeLightMaterial(shared, pixelRatio) {
  return new THREE.ShaderMaterial({
    vertexShader: lightVertex,
    fragmentShader: lightFragment,
    uniforms: { ...shared, gPixelScale: { value: pixelRatio } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  })
}
