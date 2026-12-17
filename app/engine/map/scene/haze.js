import * as THREE from 'three'

const HAZE_RANGE = 2200
const MIN_HAZE = 0.06

export function updateViewUniforms(shared, camera, range) {
  shared.gFogParams.value.w = THREE.MathUtils.clamp(HAZE_RANGE / range, MIN_HAZE, 1)
  shared.gObserver.value.copy(camera.position)
}
