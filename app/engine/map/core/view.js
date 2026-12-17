import * as THREE from 'three'
import { MapControls } from 'three/examples/jsm/controls/MapControls.js'

export const DEFAULT_VIEW = [-1400, 1900, 2600, -150, 0, 300]

export function createView(renderer, container, view = DEFAULT_VIEW) {
  const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 1, 40000)
  const controls = new MapControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.screenSpacePanning = false
  controls.minDistance = 15
  controls.maxDistance = 22000
  controls.maxPolarAngle = Math.PI * 0.47
  controls.zoomToCursor = true
  setView(camera, controls, isView(view) ? view : DEFAULT_VIEW)
  return { camera, controls }
}

export function isView(v) {
  return Array.isArray(v) && v.length === 6 && v.every(Number.isFinite)
}

export function setView(camera, controls, v) {
  camera.position.set(v[0], v[1], v[2])
  controls.target.set(v[3], v[4], v[5])
  controls.update()
}

export function readView(camera, controls) {
  return [...camera.position.toArray(), ...controls.target.toArray()].map(n => Math.round(n))
}

export function range({ camera, controls }) {
  return camera.position.distanceTo(controls.target)
}

export function fitNearPlane(camera, distance) {
  const near = THREE.MathUtils.clamp(distance * 0.01, 0.5, 50)
  if (Math.abs(camera.near - near) > near * 0.05) {
    camera.near = near
    camera.updateProjectionMatrix()
  }
}

export function resize(renderer, camera, container) {
  const { clientWidth: w, clientHeight: h } = container
  if (!w || !h) return
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}
