import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { showDefaultDrawables } from './paint.js'

const ROT = new Set([1, 6, 8])
const WIDE = new Set([5, 7])

function half(h) {
  const s = h & 0x8000 ? -1 : 1
  const e = (h >> 10) & 0x1f
  const f = h & 0x3ff
  if (e === 0) return s * 2 ** -14 * (f / 1024)
  if (e === 31) return f ? NaN : s * Infinity
  return s * 2 ** (e - 15) * (1 + f / 1024)
}

export async function parseCut(buffer) {
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
  const v = new DataView(await new Response(stream).arrayBuffer())
  let o = 1
  const objCount = v.getUint16(o, true)
  const sectionCount = v.getUint16(o + 2, true)
  o += 4
  const sections = []
  for (let s = 0; s < sectionCount; s++) {
    const start = v.getFloat32(o, true)
    const end = v.getFloat32(o + 4, true)
    const animCount = v.getUint16(o + 8, true)
    o += 10
    const parts = []
    for (let i = 0; i < objCount; i++) {
      const n = v.getUint16(o, true)
      o += 2
      const list = []
      for (let p = 0; p < n; p++) {
        list.push({ anim: v.getUint16(o, true), start: v.getFloat32(o + 2, true), end: v.getFloat32(o + 6, true), rate: v.getFloat32(o + 10, true) || 1 })
        o += 14
      }
      parts.push(list)
    }
    const anims = []
    for (let a = 0; a < animCount; a++) {
      const frames = v.getUint16(o, true)
      const duration = v.getFloat32(o + 2, true)
      const trackCount = v.getUint16(o + 6, true)
      o += 8
      const tracks = []
      for (let t = 0; t < trackCount; t++) {
        const tag = v.getUint16(o, true)
        const type = v.getUint8(o + 2)
        const n = v.getUint16(o + 3, true)
        o += 5
        const keys = new Uint16Array(n)
        for (let i = 0; i < n; i++) {
          keys[i] = v.getUint16(o, true)
          o += 2
        }
        const values = new Float32Array(n * 4)
        for (let i = 0; i < n; i++) {
          if (ROT.has(type)) {
            const x = v.getInt16(o, true) / 32767
            const y = v.getInt16(o + 2, true) / 32767
            const z = v.getInt16(o + 4, true) / 32767
            values.set([x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))], i * 4)
            o += 6
          } else if (WIDE.has(type)) {
            values.set([v.getFloat32(o, true), v.getFloat32(o + 4, true), v.getFloat32(o + 8, true), 0], i * 4)
            o += 12
          } else {
            values.set([half(v.getUint16(o, true)), half(v.getUint16(o + 2, true)), half(v.getUint16(o + 4, true)), 0], i * 4)
            o += 6
          }
        }
        tracks.push({ tag, type, keys, values })
      }
      anims.push({ frames, duration, tracks })
    }
    sections.push({ start, end, parts, anims })
  }
  return { sections }
}

function sectionAt(cut, time) {
  let s = cut.sections[0]
  for (const x of cut.sections) if (x.start <= time + 1e-4) s = x
  return s
}

const qa = new THREE.Quaternion()
const qb = new THREE.Quaternion()
const tmpV = new THREE.Vector3()
const tmpQ = new THREE.Quaternion()

function sample(t, frame, out) {
  const { keys, values } = t
  let k = 0
  if (keys.length > 1) {
    let lo = 0
    let hi = keys.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (keys[mid] <= frame) lo = mid
      else hi = mid
    }
    k = lo
  }
  const k1 = Math.min(k + 1, keys.length - 1)
  const span = keys[k1] - keys[k]
  const f = span > 0 ? Math.min(1, Math.max(0, (frame - keys[k]) / span)) : 0
  if (ROT.has(t.type)) {
    qa.fromArray(values, k * 4)
    qb.fromArray(values, k1 * 4)
    return out.slerpQuaternions(qa, qb, f)
  }
  const a = k * 4
  const b = k1 * 4
  return out.set(values[a] + (values[b] - values[a]) * f, values[a + 1] + (values[b + 1] - values[a + 1]) * f, values[a + 2] + (values[b + 2] - values[a + 2]) * f)
}

function evaluate(section, objIndex, time, visit) {
  const offset = Math.max(0, time - section.start)
  let n = 0
  for (const p of section.parts[objIndex] ?? []) {
    const anim = section.anims[p.anim]
    if (!anim) continue
    const at = Math.min(p.end, p.start + offset * p.rate)
    const frame = anim.duration > 0 ? (at / anim.duration) * (anim.frames - 1) : 0
    for (const t of anim.tracks) {
      visit(t.tag, t.type, ROT.has(t.type) ? sample(t, frame, tmpQ) : sample(t, frame, tmpV))
      n++
    }
  }
  return n
}

function collectBones(root) {
  const byTag = new Map()
  const rest = []
  root.traverse((o) => {
    if (!o.isBone || typeof o.userData.tag !== 'number' || /^(fb_|facial_)/i.test(o.name)) return
    if (!byTag.has(o.userData.tag)) byTag.set(o.userData.tag, [])
    byTag.get(o.userData.tag).push(o)
    rest.push([o, o.position.clone(), o.quaternion.clone()])
  })
  return { byTag, rest }
}

const markerShapes = { 1: new THREE.BoxGeometry(0.4, 0.6, 1.8).translate(0, 0, 0.9), 2: new THREE.BoxGeometry(0.3, 0.3, 0.3), 3: new THREE.BoxGeometry(2, 4.6, 1.4), 4: new THREE.BoxGeometry(0.1, 0.6, 0.15) }
const markerMaterial = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8 })

export function createCutscenePlayer(root, { background = 0xf4f4f5, gridColor = 0xd4d4d8 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  root.append(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(background)
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.2))
  const sun = new THREE.DirectionalLight(0xffffff, 1.6)
  sun.position.set(3, 6, 4)
  scene.add(sun)
  const world = new THREE.Group()
  world.rotation.x = -Math.PI / 2
  scene.add(world)
  const grid = new THREE.GridHelper(200, 200, gridColor, gridColor)
  grid.rotation.x = Math.PI / 2
  world.add(grid)

  const cutCam = new THREE.PerspectiveCamera(40, 1, 0.05, 2000)
  const freeCam = new THREE.PerspectiveCamera(45, 1, 0.05, 2000)
  const controls = new OrbitControls(freeCam, renderer.domElement)
  controls.enableDamping = true
  controls.enabled = false
  const camMarker = new THREE.Object3D()
  world.add(camMarker)
  const camLook = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)

  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const cache = new Map()
  const loadGltf = (url) => {
    if (!cache.has(url)) cache.set(url, loader.loadAsync(url).catch(() => null))
    return cache.get(url)
  }

  const state = { cut: null, objects: [], duration: 0, time: 0, playing: true, free: false, token: 0, onTime: null }

  const resize = () => {
    const w = root.clientWidth
    const h = root.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    for (const c of [cutCam, freeCam]) {
      c.aspect = w / h
      c.updateProjectionMatrix()
    }
  }
  const observer = new ResizeObserver(resize)
  observer.observe(root)

  function pose() {
    const cut = state.cut
    if (!cut) return
    const section = sectionAt(cut, state.time)
    state.objects.forEach((o, i) => {
      if (o.kind === 0) {
        let fov = null
        const n = evaluate(section, i, state.time, (tag, type, v) => {
          if (type === 7) camMarker.position.copy(v)
          else if (type === 8) camMarker.quaternion.copy(v).multiply(camLook)
          else if (type === 27) fov = v.x
        })
        if (n) {
          camMarker.updateMatrixWorld(true)
          camMarker.getWorldPosition(cutCam.position)
          camMarker.getWorldQuaternion(cutCam.quaternion)
          if (fov > 1 && fov < 170 && Math.abs(cutCam.fov - fov) > 0.01) {
            cutCam.fov = fov
            cutCam.updateProjectionMatrix()
          }
        }
        return
      }
      if (!o.node) return
      if (o.bones) for (const [b, p, q] of o.bones.rest) {
        b.position.copy(p)
        b.quaternion.copy(q)
      }
      let body = 0
      const n = evaluate(section, i, state.time, (tag, type, v) => {
        if (type === 5) o.node.position.copy(v)
        else if (type === 6) o.node.quaternion.copy(v)
        else if (o.bones) {
          const list = o.bones.byTag.get(tag)
          if (!list) return
          body++
          for (const bone of list) {
            if (type === 1) bone.quaternion.set(v.x, v.z, -v.y, v.w)
            else if (type === 0 && (tag === 0 || tag === 11816)) bone.position.set(v.x, v.z, -v.y)
          }
        }
      })
      o.node.visible = o.bones ? body > 0 : n > 0
    })
  }

  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (state.cut && state.playing) {
      state.time = (state.time + dt) % Math.max(state.duration, 0.01)
      state.onTime?.(state.time)
    }
    pose()
    if (state.free) controls.update()
    renderer.render(scene, state.free ? freeCam : cutCam)
  })

  function clear() {
    for (const o of state.objects) if (o.node) world.remove(o.node)
    state.objects = []
    state.cut = null
  }

  async function makeNode(kind, urls) {
    const holder = new THREE.Group()
    const inner = new THREE.Group()
    inner.rotation.x = Math.PI / 2
    holder.add(inner)
    const scenes = (await Promise.all(urls.map(u => kind === 1 ? loader.loadAsync(u).catch(() => null) : loadGltf(u)))).filter(Boolean)
    for (const gltf of scenes) {
      const copy = kind === 1 ? gltf.scene : gltf.scene.clone(true)
      if (kind === 1) showDefaultDrawables(copy)
      inner.add(copy)
    }
    if (!scenes.length) {
      const shape = markerShapes[kind]
      if (!shape) return { node: null, bones: null }
      holder.add(new THREE.Mesh(shape, markerMaterial))
      return { node: holder, bones: null }
    }
    return { node: holder, bones: kind === 1 ? collectBones(inner) : null }
  }

  return {
    async load({ url, objects, duration, resolve }) {
      const mine = ++state.token
      clear()
      const buffer = await (await fetch(url)).arrayBuffer()
      const cut = await parseCut(buffer)
      const nodes = await Promise.all(objects.map(async (o) => {
        if (o.kind === 0) return { ...o, node: null, bones: null }
        const urls = await resolve(o.kind, o.model)
        return { ...o, ...(await makeNode(o.kind, urls)) }
      }))
      if (mine !== state.token) return false
      state.cut = cut
      state.objects = nodes
      state.duration = duration
      state.time = 0
      for (const o of nodes) {
        if (!o.node) continue
        o.node.visible = false
        world.add(o.node)
      }
      pose()
      let floor = Infinity
      for (const o of nodes) if (o.bones && o.node.visible) floor = Math.min(floor, o.node.position.z - 1)
      grid.position.z = Number.isFinite(floor) ? floor : 0
      resize()
      return true
    },
    set playing(on) {
      state.playing = on
    },
    get playing() {
      return state.playing
    },
    set time(t) {
      state.time = Math.max(0, Math.min(t, state.duration))
    },
    set onTime(fn) {
      state.onTime = fn
    },
    setFree(on) {
      state.free = on
      controls.enabled = on
      if (!on) return
      freeCam.position.copy(cutCam.position)
      freeCam.quaternion.copy(cutCam.quaternion)
      const target = cutCam.position.clone().add(new THREE.Vector3(0, 0, -4).applyQuaternion(cutCam.quaternion))
      freeCam.position.add(new THREE.Vector3(0, 1.5, 4).applyQuaternion(cutCam.quaternion))
      controls.target.copy(target)
      controls.update()
    },
    dispose() {
      state.token++
      clear()
      observer.disconnect()
      renderer.setAnimationLoop(null)
      controls.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }
}
