import * as THREE from 'three'
import { skyVertex, skyFragment } from '../shaders/sky.js'

export function makeSky(shared) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      uniforms: shared,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false
    })
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return mesh
}
