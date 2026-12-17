import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'

export function createLoaders(renderer, base = '/') {
  const ktx2 = new KTX2Loader().setTranscoderPath(`${base}decoders/basis/`).detectSupport(renderer)
  const draco = new DRACOLoader().setDecoderPath(`${base}decoders/draco/`)
  const gltf = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx2)
  return { ktx2, gltf }
}

export function parseKtx2(ktx2, buffer) {
  return new Promise((resolve, reject) => ktx2.parse(buffer, resolve, reject))
}
