import * as THREE from 'three'
import { treeVertex, treeFragment } from '../shaders/tree.js'

export function makeTreeMaterial(shared, map) {
  return new THREE.ShaderMaterial({
    vertexShader: treeVertex,
    fragmentShader: treeFragment,
    uniforms: { ...shared, map, gNearCut: { value: 0 } },
    toneMapped: false
  })
}
