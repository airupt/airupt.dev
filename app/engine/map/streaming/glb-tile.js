import { makeBakedMaterial } from '../materials/baked.js'
import { ANISOTROPY } from './settings.js'

const DEFAULT_TEXTURE_SIZE = 512

const isCutout = m => m.transparent || m.alphaMode === 'BLEND' || /cutout/.test(m.name)

export async function buildGlbTile(gltfLoader, buffer, shared) {
  const gltf = await gltfLoader.parseAsync(buffer, '')
  const group = gltf.scene
  let bytes = buffer.byteLength * 4
  group.traverse((o) => {
    if (!o.isMesh) return
    const old = o.material
    const cutout = isCutout(old)
    if (old.map) {
      old.map.anisotropy = ANISOTROPY
      const img = old.map.image
      bytes += (img?.width ?? DEFAULT_TEXTURE_SIZE) * (img?.height ?? DEFAULT_TEXTURE_SIZE)
    }
    o.material = makeBakedMaterial(old.map, cutout, shared)
    o.castShadow = !cutout
    old.dispose()
  })
  return { group, bytes, glow: [], uniforms: null }
}
