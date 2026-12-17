import * as THREE from 'three'
import { plantVertex, plantFragment, plantDepthVertex, plantDepthFragment } from '../shaders/plant.js'

export function makePlantMaterials(shared, texture, tinted) {
  const array = !!texture?.isCompressedArrayTexture || !!texture?.isDataArrayTexture
  const defines = { ...(array ? { LAYERS: '' } : {}), ...(tinted ? { TINT: '' } : {}) }
  const uniforms = { ...shared, gLayerTexture: { value: texture } }
  return {
    material: new THREE.ShaderMaterial({
      vertexShader: plantVertex,
      fragmentShader: plantFragment,
      defines,
      uniforms,
      side: THREE.DoubleSide,
      toneMapped: false
    }),
    depth: new THREE.ShaderMaterial({
      vertexShader: plantDepthVertex,
      fragmentShader: plantDepthFragment,
      defines,
      uniforms,
      side: THREE.DoubleSide
    })
  }
}
