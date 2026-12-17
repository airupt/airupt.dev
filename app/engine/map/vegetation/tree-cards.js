import * as THREE from 'three'
import { makeTreeMaterial } from '../materials/tree.js'
import { ANISOTROPY } from '../streaming/settings.js'

const STRIDE = 9
const BOX_MARGIN = 20

function createQuad() {
  const quad = new THREE.BufferGeometry()
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3))
  quad.setIndex([0, 1, 2, 0, 2, 3])
  return quad
}

function readCards(buffer) {
  const src = new Float32Array(buffer, 0, Math.floor(buffer.byteLength / 4))
  const data = src.slice(0, src.length - (src.length % STRIDE))
  const min = new THREE.Vector3(Infinity, Infinity, Infinity)
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity)
  for (let i = 0; i < data.length; i += STRIDE) {
    const y = data[i + 1]
    data[i + 1] = data[i + 2]
    data[i + 2] = -y
    min.min(new THREE.Vector3(data[i], data[i + 1], data[i + 2]))
    max.max(new THREE.Vector3(data[i], data[i + 1] + data[i + 4], data[i + 2]))
  }
  return { data, box: new THREE.Box3(min.addScalar(-BOX_MARGIN), max.addScalar(BOX_MARGIN)) }
}

export class TreeCards {
  constructor({ ktx2, url, shared, root }) {
    this.ktx2 = ktx2
    this.url = url
    this.shared = shared
    this.root = root
    this.atlases = new Map()
    this.quad = createQuad()
  }

  atlas(level) {
    const path = level.info.treeAtlas
    if (!path) return null
    if (!this.atlases.has(path)) {
      const map = { value: null }
      this.ktx2
        .loadAsync(this.url + path)
        .then((tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          tex.anisotropy = ANISOTROPY
          map.value = tex
        })
        .catch(err => console.warn('tree atlas', path, err))
      this.atlases.set(path, map)
    }
    return this.atlases.get(path)
  }

  build(level, buffer) {
    const map = this.atlas(level)
    if (!map || !buffer || buffer.byteLength < STRIDE * 4) return null
    const { data, box } = readCards(buffer)
    const geo = new THREE.InstancedBufferGeometry()
    geo.index = this.quad.index
    geo.setAttribute('position', this.quad.getAttribute('position'))
    const buf = new THREE.InstancedInterleavedBuffer(data, STRIDE)
    geo.setAttribute('cardCenter', new THREE.InterleavedBufferAttribute(buf, 3, 0))
    geo.setAttribute('cardSize', new THREE.InterleavedBufferAttribute(buf, 2, 3))
    geo.setAttribute('cardRect', new THREE.InterleavedBufferAttribute(buf, 4, 5))
    geo.instanceCount = data.length / STRIDE
    geo.boundingBox = box
    geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
    const mesh = new THREE.Mesh(geo, makeTreeMaterial(this.shared, map))
    mesh.renderOrder = 1
    mesh.visible = false
    mesh.userData.bytes = data.byteLength
    this.root.add(mesh)
    return mesh
  }

  setCullNear(mesh, distance) {
    mesh.material.uniforms.gNearCut.value = distance
  }

  dispose(mesh) {
    if (!mesh) return
    this.root.remove(mesh)
    mesh.geometry.deleteAttribute('position')
    mesh.geometry.setIndex(null)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
}
