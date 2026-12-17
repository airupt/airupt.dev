import * as THREE from 'three'

export const SHADOW_MAP_SIZE = 4096

export function createUniforms() {
  return {
    gLightDir: { value: new THREE.Vector3(0, 1, 0) },
    gSkySunDir: { value: new THREE.Vector3(0, 1, 0) },
    gSunColour: { value: new THREE.Color() },
    gAmbientDirect: { value: new THREE.Color() },
    gNaturalUp: { value: new THREE.Color() },
    gNaturalDown: { value: new THREE.Color() },
    gArtificialUp: { value: new THREE.Color() },
    gArtificialDown: { value: new THREE.Color() },
    gExposure: { value: 1 },
    gCurveA: { value: new THREE.Vector4() },
    gCurveB: { value: new THREE.Vector3() },
    gNight: { value: 0 },
    gFogParams: { value: new THREE.Vector4() },
    gFogSunSide: { value: new THREE.Color() },
    gFogFarSide: { value: new THREE.Color() },
    gFogClose: { value: new THREE.Color() },
    gFogSunPower: { value: 8 },
    gSkyTop: { value: new THREE.Color() },
    gSkyTopEdge: { value: new THREE.Color() },
    gSkyEast: { value: new THREE.Color() },
    gSkyWest: { value: new THREE.Color() },
    gSkyBand: { value: new THREE.Color() },
    gSkySun: { value: new THREE.Color() },
    gSkyIntensity: { value: 1 },
    gShadowDepth: { value: null },
    gShadowProjection: { value: new THREE.Matrix4() },
    gShadowEnabled: { value: 0 },
    gShadowStep: { value: 1 / SHADOW_MAP_SIZE },
    gPlantRadius: { value: 0 },
    gObserver: { value: new THREE.Vector3() }
  }
}

function filmicWhite([a, b, c, d, e, f, w]) {
  return 1 / ((w * (a * w + c * b) + d * e) / (w * (a * w + b) + d * f) - e / f)
}

export function applyState(u, s) {
  u.gLightDir.value.copy(s.lightDir)
  u.gSkySunDir.value.copy(s.sunDir)
  u.gSunColour.value.copy(s.sunColor)
  u.gAmbientDirect.value.copy(s.dirAmb)
  u.gNaturalUp.value.copy(s.ambUp)
  u.gNaturalDown.value.copy(s.ambDown)
  u.gArtificialUp.value.copy(s.artUp)
  u.gArtificialDown.value.copy(s.artDown)
  u.gExposure.value = s.exposure
  const [a, b, c, d, e, f] = s.filmic
  u.gCurveA.value.set(a, b, c, d)
  u.gCurveB.value.set(e, f, filmicWhite(s.filmic))
  u.gNight.value = s.night
  u.gFogParams.value.set(1e-5 * s.fog.density, 1e-4 * s.fog.falloff, s.fog.baseHeight, 1)
  u.gFogSunSide.value.copy(s.fog.toward)
  u.gFogFarSide.value.copy(s.fog.away)
  u.gFogClose.value.copy(s.fog.near)
  u.gFogSunPower.value = s.fog.sunPower
  u.gSkyTop.value.copy(s.sky.zenith)
  u.gSkyTopEdge.value.copy(s.sky.zenithTransition)
  u.gSkyEast.value.copy(s.sky.east)
  u.gSkyWest.value.copy(s.sky.west)
  u.gSkyBand.value.copy(s.sky.transition)
  u.gSkySun.value.copy(s.sky.sun)
  u.gSkyIntensity.value = s.sky.hdr
}
