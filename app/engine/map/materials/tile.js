import * as THREE from 'three'
import { MATERIAL_VEC4S } from '../formats/gtn.js'
import { tileVertex, tileFragment } from '../shaders/tile.js'

const DEFINES = { decal: 'DECAL', cutout: 'CUTOUT', glow: 'GLOW' }

export const RENDER_ORDER = { opaque: 0, cutout: 1, decal: 2, glow: 3 }

export function makeMaterialTexture(materials, count) {
  const tex = new THREE.DataTexture(materials, MATERIAL_VEC4S, count, THREE.RGBAFormat, THREE.FloatType)
  tex.minFilter = tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
}

export function makeTileMaterial(kind, uniforms) {
  const overlay = kind === 'decal' || kind === 'glow'
  const material = new THREE.ShaderMaterial({
    vertexShader: tileVertex,
    fragmentShader: tileFragment,
    defines: DEFINES[kind] ? { [DEFINES[kind]]: '' } : {},
    uniforms,
    side: THREE.DoubleSide,
    transparent: overlay,
    depthWrite: !overlay,
    toneMapped: false
  })
  if (kind === 'glow') material.blending = THREE.AdditiveBlending
  if (overlay) {
    material.polygonOffset = true
    material.polygonOffsetFactor = -1
    material.polygonOffsetUnits = -4
  }
  return material
}
