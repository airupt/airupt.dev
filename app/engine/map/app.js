import * as THREE from 'three'
import { createRenderer } from './core/renderer.js'
import { createView, range, fitNearPlane, resize, readView, setView } from './core/view.js'
import { createLoop } from './core/loop.js'
import { joinUrl } from './core/fetch.js'
import { mapConfig } from './core/config.js'
import { createUniforms, applyState } from './lighting/uniforms.js'
import { FALLBACK } from './lighting/fallback.js'
import { fetchTimecycle, applyTimecycle } from './lighting/environment.js'
import { makeSky } from './materials/sky.js'
import { makeWaterMaterial } from './materials/water.js'
import { MapStreamer } from './streaming/streamer.js'
import { createOcean, loadInlandWater } from './scene/water.js'
import { loadLights } from './scene/lights.js'
import { SunShadow } from './scene/sun-shadow.js'
import { updateViewUniforms } from './scene/haze.js'
import { createInteriorLayer } from './scene/interior.js'

const NIGHT_LIGHTS = 0.01
const SEA = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)

function visibleMeshes(root) {
  const out = []
  const walk = (o) => {
    if (!o.visible) return
    if (o.isMesh && !o.isInstancedMesh && o.geometry?.attributes.position) out.push(o)
    for (const c of o.children) walk(c)
  }
  walk(root)
  return out
}

export function startMap(container, options = {}) {
  const config = mapConfig(options)
  const renderer = createRenderer(config, container)
  const shared = createUniforms()
  applyState(shared, FALLBACK)

  const scene = new THREE.Scene()
  scene.add(makeSky(shared))
  const { camera, controls } = createView(renderer, container, config.view)

  const sun = new SunShadow(shared, config.shadows)
  sun.addTo(scene)

  const water = makeWaterMaterial(shared)
  scene.add(createOcean(water))

  const overlay = new THREE.Group()
  scene.add(overlay)

  let invalidate = () => {}
  const streamer = new MapStreamer({ url: config.dataUrl, renderer, shared, onChange: () => invalidate() })
  scene.add(streamer.root)

  const interior = createInteriorLayer(overlay, () => invalidate())

  let distance = range({ camera, controls })
  const listeners = new Set()
  const loop = createLoop({
    update: () => {
      controls.update()
      distance = range({ camera, controls })
      fitNearPlane(camera, distance)
      updateViewUniforms(shared, camera, distance)
      camera.updateMatrixWorld()
      streamer.update(camera)
      for (const fn of listeners) fn(camera, distance)
    },
    render: () => {
      const shadowReady = sun.update(controls.target, distance)
      renderer.render(scene, camera)
      return shadowReady
    }
  })
  invalidate = loop.invalidate

  const addWater = async (path) => {
    const mesh = await loadInlandWater(config.dataUrl, path, water).catch(() => null)
    if (mesh) scene.add(mesh)
    invalidate()
  }

  const atmosphere = { hour: config.hour, weather: config.weather, timecycle: null, lights: null, manifest: null }

  const ensureLights = async () => {
    const { manifest } = atmosphere
    if (atmosphere.lights || !manifest?.lights?.url || shared.gNight.value <= NIGHT_LIGHTS) return
    atmosphere.lights = loadLights(joinUrl(config.dataUrl, manifest.lights.url), shared, renderer)
      .then((lights) => {
        if (lights) scene.add(lights)
        invalidate()
        return lights
      })
      .catch(() => null)
  }

  const applyAtmosphere = () => {
    applyTimecycle(atmosphere.timecycle, shared, atmosphere.weather, atmosphere.hour)
    streamer.night = shared.gNight.value
    ensureLights()
    invalidate()
  }

  const addAtmosphere = async (manifest) => {
    atmosphere.manifest = manifest
    atmosphere.timecycle = await fetchTimecycle(manifest, config.dataUrl)
    applyAtmosphere()
  }

  const ready = streamer.load().then(manifest => Promise.all([manifest.water ? addWater(manifest.water) : null, addAtmosphere(manifest)]).then(() => manifest))

  controls.addEventListener('change', () => invalidate())
  const observer = new ResizeObserver(() => {
    resize(renderer, camera, container)
    invalidate()
  })
  observer.observe(container)

  return {
    camera,
    controls,
    renderer,
    scene,
    overlay,
    shared,
    streamer,
    ready,
    invalidate: () => invalidate(),
    onFrame: (fn) => {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    interior,
    getView: () => readView(camera, controls),
    pick: (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect()
      const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
      const ray = new THREE.Raycaster()
      ray.setFromCamera(ndc, camera)
      const hit = ray.intersectObjects(visibleMeshes(streamer.root), false)[0]
      const point = hit?.point ?? ray.ray.intersectPlane(SEA, new THREE.Vector3())
      if (!point) return null
      const dir = new THREE.Vector3()
      camera.getWorldDirection(dir)
      const heading = (THREE.MathUtils.radToDeg(Math.atan2(-dir.x, -dir.z)) + 360) % 360
      return { x: point.x, y: -point.z, z: point.y, heading, ground: !!hit }
    },
    weathers: () => Object.keys(atmosphere.timecycle?.weathers || {}),
    setAtmosphere: ({ hour = atmosphere.hour, weather = atmosphere.weather } = {}) => {
      atmosphere.hour = hour
      atmosphere.weather = weather
      applyAtmosphere()
    },
    setView: (v) => {
      setView(camera, controls, v)
      invalidate()
    },
    dispose: () => {
      loop.stop()
      observer.disconnect()
      controls.dispose()
      streamer.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }
}
