import * as THREE from 'three'

const SLOTS = ['primary', 'secondary', 'tertiary', 'interior', 'dashboard']

function liveryShader(material) {
  material.userData.liveryMap = { value: null }
  material.userData.liveryOn = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.liveryMap = material.userData.liveryMap
    shader.uniforms.liveryOn = material.userData.liveryOn
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vLiveryUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLiveryUv = uv1;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D liveryMap;\nuniform float liveryOn;\nvarying vec2 vLiveryUv;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (liveryOn > 0.5) { vec4 lv = texture2D(liveryMap, vLiveryUv); diffuseColor.rgb = mix(diffuseColor.rgb, lv.rgb, lv.a); }')
  }
  material.customProgramCacheKey = () => 'livery'
}

export function preparePaint(root, overlayUrl) {
  const slots = Object.fromEntries(SLOTS.map(s => [s, []]))
  const livery = []
  const overlays = []
  root.traverse((o) => {
    if (!o.isMesh) return
    for (const m of [o.material].flat()) {
      const extras = m.userData ?? {}
      if (extras.paint && slots[extras.paint]) slots[extras.paint].push(m)
      if ((extras.livery || extras.overlay) && o.geometry.attributes.uv1 && !m.userData.liveryMap) {
        liveryShader(m)
        if (extras.livery) livery.push(m)
        else overlays.push([m, overlayUrl?.(extras.overlay) ?? null])
      }
    }
  })
  const loader = new THREE.TextureLoader()
  const load = async (url) => {
    const tex = await loader.loadAsync(url)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.flipY = false
    return tex
  }
  const ready = Promise.all(overlays.filter(([, url]) => url).map(async ([m, url]) => {
    m.userData.liveryMap.value = await load(url)
    m.userData.liveryOn.value = 1
  }))
  return {
    ready,
    hasLivery: livery.length > 0,
    setColor(slot, hex) {
      for (const m of slots[slot] ?? []) m.color.set(hex)
    },
    async setLivery(url) {
      const tex = url ? await load(url) : null
      for (const m of livery) {
        m.userData.liveryMap.value?.dispose()
        m.userData.liveryMap.value = tex
        m.userData.liveryOn.value = tex ? 1 : 0
      }
    }
  }
}

export function showDefaultDrawables(root) {
  root.traverse((o) => {
    const extras = o.userData ?? {}
    if (typeof extras.drawable === 'number') o.visible = extras.drawable === 0
  })
}

export function variantNames(gltf) {
  return (gltf.parser.json.extensions?.KHR_materials_variants?.variants ?? []).map(v => v.name)
}

export async function selectVariant(gltf, name) {
  const index = variantNames(gltf).indexOf(name)
  const jobs = []
  gltf.scene.traverse((o) => {
    const mappings = o.isMesh && o.userData.gltfExtensions?.KHR_materials_variants?.mappings
    if (!mappings) return
    o.userData.baseMaterial ??= o.material
    const hit = mappings.find(m => m.variants.includes(index))
    jobs.push((hit ? gltf.parser.getDependency('material', hit.material) : Promise.resolve(o.userData.baseMaterial)).then((m) => {
      o.material = m
    }))
  })
  await Promise.all(jobs)
}
