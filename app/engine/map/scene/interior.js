import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const loader = new GLTFLoader()
loader.setMeshoptDecoder(MeshoptDecoder)

function dispose(root) {
  root.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.dispose()
    for (const m of [o.material].flat()) {
      m.map?.dispose()
      m.dispose()
    }
  })
}

function depthReset() {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial())
  mesh.frustumCulled = false
  mesh.renderOrder = 999
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (camera.isPerspectiveCamera && renderer.getRenderTarget() === null) renderer.clearDepth()
  }
  return mesh
}

export function createInteriorLayer(parent, invalidate) {
  const group = new THREE.Group()
  group.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.6))
  parent.add(group)
  let current = null
  let token = 0

  const clear = () => {
    token++
    if (!current) return
    group.remove(current)
    dispose(current)
    current = null
    invalidate()
  }

  return {
    clear,
    async show(url, at) {
      clear()
      const mine = token
      const gltf = await loader.loadAsync(url)
      if (mine !== token) {
        dispose(gltf.scene)
        return
      }
      const [x, y, z, qx = 0, qy = 0, qz = 0, qw = 1] = at
      const root = new THREE.Group()
      root.position.set(x, z, -y)
      root.quaternion.set(qx, qz, -qy, qw)
      gltf.scene.traverse((o) => {
        if (o.isMesh) o.renderOrder = 1000
      })
      root.add(depthReset(), gltf.scene)
      current = root
      group.add(root)
      invalidate()
    }
  }
}
