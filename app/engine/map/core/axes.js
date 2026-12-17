import * as THREE from 'three'

export const gtaToThree = (x, y, z) => new THREE.Vector3(x, z, -y)

export const gtaBox = ([x0, y0, z0], [x1, y1, z1]) =>
  new THREE.Box3(new THREE.Vector3(x0, z0, -y1), new THREE.Vector3(x1, z1, -y0))
