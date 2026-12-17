import * as THREE from 'three'

const direction = new THREE.Vector3(0.45, 0.8, 0.35).normalize()

export const FALLBACK = {
  lightDir: direction.clone(),
  sunDir: direction.clone(),
  sunColor: new THREE.Color(1.0, 0.92, 0.8).multiplyScalar(2.6),
  dirAmb: new THREE.Color(0.35, 0.42, 0.55),
  ambUp: new THREE.Color(0.25, 0.3, 0.38),
  ambDown: new THREE.Color(0.3, 0.36, 0.48),
  artUp: new THREE.Color(0, 0, 0),
  artDown: new THREE.Color(0, 0, 0),
  exposure: 0.7,
  filmic: [0.22, 0.3, 0.1, 0.2, 0.01, 0.3, 4],
  night: 0,
  fog: {
    density: 3,
    falloff: 5,
    baseHeight: 0,
    sunPower: 8,
    toward: new THREE.Color(0.9, 1.05, 1.3),
    away: new THREE.Color(0.55, 0.85, 1.4),
    near: new THREE.Color(0.25, 0.4, 0.7)
  },
  sky: {
    zenith: new THREE.Color(0.1, 0.25, 0.6),
    zenithTransition: new THREE.Color(0.3, 0.5, 0.85),
    east: new THREE.Color(0.6, 0.75, 0.95),
    west: new THREE.Color(0.6, 0.75, 0.95),
    transition: new THREE.Color(0.5, 0.7, 0.95),
    hdr: 1.6,
    sun: new THREE.Color(1, 0.9, 0.7)
  }
}
