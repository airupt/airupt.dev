import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

function disposeTree(obj) {
  obj.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.dispose()
    for (const m of [o.material].flat()) {
      m.map?.dispose()
      m.dispose()
    }
  })
}

export function createModelViewer(root, { background = 0x18181b, gridColor = 0x3f3f46 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  root.append(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(background)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b6b6b, 2.4))
  const sun = new THREE.DirectionalLight(0xffffff, 1.6)
  sun.position.set(3, 5, 4)
  scene.add(sun)
  let grid = new THREE.GridHelper(1, 10, gridColor, gridColor)
  scene.add(grid)

  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 5000)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true

  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  let current = null
  let token = 0

  const resize = () => {
    const w = root.clientWidth
    const h = root.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(root)
  let tick = null
  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    tick?.(dt)
    controls.update()
    renderer.render(scene, camera)
  })

  const frame = (object) => {
    const box = new THREE.Box3().setFromObject(object)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const radius = Math.max(size.length() / 2, 0.05)
    const span = Math.max(size.x, size.z, 0.1) * 1.6
    const step = 10 ** Math.floor(Math.log10(span / 2))
    const cells = Math.max(2, Math.ceil(span / step))
    scene.remove(grid)
    grid.geometry.dispose()
    grid = new THREE.GridHelper(cells * step, cells, gridColor, gridColor)
    grid.position.set(center.x, box.min.y, center.z)
    scene.add(grid)
    resize()
    const vfov = THREE.MathUtils.degToRad(camera.fov)
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect)
    const dist = radius / Math.sin(Math.min(vfov, hfov) / 2) * 1.05
    camera.position.copy(center).addScaledVector(new THREE.Vector3(1, 0.65, 1.15).normalize(), dist)
    camera.near = dist / 200
    camera.far = dist * 20
    camera.updateProjectionMatrix()
    controls.target.copy(center)
    controls.update()
  }

  return {
    async show(url, prepare) {
      const mine = ++token
      const gltf = await loader.loadAsync(url)
      if (prepare) await prepare(gltf)
      if (mine !== token) {
        disposeTree(gltf.scene)
        return null
      }
      if (current) {
        scene.remove(current)
        disposeTree(current)
      }
      current = gltf.scene
      const aniso = renderer.capabilities.getMaxAnisotropy()
      current.traverse((o) => {
        if (o.isMesh && o.material.map) o.material.map.anisotropy = aniso
      })
      scene.add(current)
      current.updateMatrixWorld(true)
      frame(current)
      return gltf
    },
    setTick(fn) {
      tick = fn
    },
    get current() {
      return current
    },
    get renderer() {
      return renderer
    },
    dispose() {
      token++
      observer.disconnect()
      renderer.setAnimationLoop(null)
      if (current) disposeTree(current)
      renderer.dispose()
      renderer.domElement.remove()
    }
  }
}
