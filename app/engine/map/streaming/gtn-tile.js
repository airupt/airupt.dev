import * as THREE from 'three'
import { makeMaterialTexture, makeTileMaterial, RENDER_ORDER } from '../materials/tile.js'
import { ANISOTROPY, FULL_ATLAS_RANGE } from './settings.js'

const UNIT_BOX = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 1, 1))
const UNIT_SPHERE = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), Math.sqrt(3) / 2)
const MIP_OVERHEAD = 1.34

function prepareAtlas(texture) {
  if (!texture) return null
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = ANISOTROPY
  return texture
}

function tileUniforms(shared, data, atlas, skip) {
  return {
    ...shared,
    gAtlas: { value: atlas },
    gMaterialTable: { value: makeMaterialTexture(data.materials, data.materialCount) },
    gAtlasTexels: { value: new THREE.Vector2(data.atlas.width >> skip, data.atlas.height >> skip) },
    gPadMip: { value: Math.log2(Math.max(1, data.atlas.pad)) - skip },
    gHidePlantGround: { value: 0 }
  }
}

function meshGeometry(m) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(m.position, 4, true))
  geo.setAttribute('normal', new THREE.BufferAttribute(m.normal, 4, true))
  geo.setAttribute('texA', new THREE.BufferAttribute(m.uv0, 2))
  geo.setAttribute('texB', new THREE.BufferAttribute(m.uv1, 2))
  geo.setAttribute('shadeA', new THREE.BufferAttribute(m.c0, 4, true))
  geo.setAttribute('shadeB', new THREE.BufferAttribute(m.c1, 4, true))
  geo.setAttribute('materialIndex', new THREE.BufferAttribute(m.mat, 1))
  geo.setIndex(new THREE.BufferAttribute(m.index, 1))
  geo.boundingBox = UNIT_BOX.clone()
  geo.boundingSphere = UNIT_SPHERE.clone()
  return geo
}

function geometryBytes(geo) {
  let bytes = geo.index.array.byteLength
  for (const a of Object.values(geo.attributes)) bytes += a.array.byteLength
  return bytes
}

export function pickAtlas(tile, distance) {
  const atlases = tile.info.atlases ?? []
  const full = tile.level.name === 'hd' && distance < FULL_ATLAS_RANGE
  const index = full ? 0 : Math.min(1, atlases.length - 1)
  return { path: atlases.length ? atlases[index] : null, skip: index }
}

export function buildGtnTile({ tile, data, atlas, skip, shared }) {
  const atlasTex = prepareAtlas(atlas)
  const group = new THREE.Group()
  group.name = `${tile.level.name}_${tile.info.id}`
  const uniforms = tileUniforms(shared, data, atlasTex, skip)
  let bytes = (data.atlas.width >> skip) * (data.atlas.height >> skip) * MIP_OVERHEAD
  const materials = {}
  const glow = []
  for (const m of data.meshes) {
    const geo = meshGeometry(m)
    bytes += geometryBytes(geo)
    materials[m.kind] ??= makeTileMaterial(m.kind, uniforms)
    const mesh = new THREE.Mesh(geo, materials[m.kind])
    mesh.position.set(...data.offset)
    mesh.scale.set(...data.scale)
    mesh.renderOrder = RENDER_ORDER[m.kind]
    mesh.castShadow = m.kind === 'opaque'
    mesh.matrixAutoUpdate = false
    mesh.updateMatrix()
    if (m.kind === 'glow') glow.push(mesh)
    group.add(mesh)
  }
  group.userData.dispose = [uniforms.gMaterialTable.value, atlasTex, ...Object.values(materials)]
  return { group, bytes, glow, uniforms }
}
