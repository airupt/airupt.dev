import * as THREE from 'three'
import { SHADOW_MAP_SIZE } from '../lighting/uniforms.js'

const MIN_HALF = 120
const MAX_HALF = 1600
const RANGE_SCALE = 0.9
const LIGHT_DISTANCE = 4000
const NEAR = 100
const FAR = 8000
const MIN_SUN_HEIGHT = 0.03

export class SunShadow {
  constructor(shared, enabled) {
    this.shared = shared
    this.enabled = enabled
    this.light = new THREE.DirectionalLight(0xffffff, 0)
    this.light.castShadow = enabled
    this.light.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE)
    this.light.shadow.bias = 0
    this.light.shadow.normalBias = 0
    shared.gShadowProjection.value = this.light.shadow.matrix
    shared.gShadowStep.value = 1 / SHADOW_MAP_SIZE
  }

  addTo(scene) {
    scene.add(this.light, this.light.target)
  }

  update(focus, range) {
    if (!this.enabled) return true
    const { light, shared } = this
    const half = THREE.MathUtils.clamp(range * RANGE_SCALE, MIN_HALF, MAX_HALF)
    light.target.position.copy(focus)
    light.position.copy(focus).addScaledVector(shared.gLightDir.value, LIGHT_DISTANCE)
    light.target.updateMatrixWorld()
    light.updateMatrixWorld()
    const cam = light.shadow.camera
    cam.left = cam.bottom = -half
    cam.right = cam.top = half
    cam.near = NEAR
    cam.far = FAR
    cam.updateProjectionMatrix()
    light.shadow.needsUpdate = true
    const map = light.shadow.map?.depthTexture ?? null
    shared.gShadowDepth.value = map
    shared.gShadowEnabled.value = map && shared.gLightDir.value.y > MIN_SUN_HEIGHT ? 1 : 0
    return !!map
  }
}
