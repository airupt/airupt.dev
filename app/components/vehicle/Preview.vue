<script setup lang="ts">
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import type { Vehicle, VehicleColor } from '~/composables/useGameData'
import { preparePaint } from '~/engine/viewer/paint.js'

const props = defineProps<{ vehicle: Vehicle, colors: VehicleColor[], primary: number, secondary: number, livery: number }>()

const data = useGameData()
let paint: ReturnType<typeof preparePaint> | null = null

const hexOf = (id: number) => props.colors.find(c => c.id === id)?.rgb
const apply = () => {
  if (!paint) return
  const p = hexOf(props.primary)
  const s = hexOf(props.secondary)
  if (p) paint.setColor('primary', p)
  if (s) paint.setColor('secondary', s)
}
const applyLivery = () => paint?.setLivery(props.livery >= 0 ? props.vehicle.liveryUrls[props.livery] ?? null : null)

async function prepare(gltf: GLTF) {
  const model = props.vehicle.model
  const names = new Set<string>()
  gltf.scene.traverse((o) => {
    const material = (o as unknown as { material?: { userData?: { overlay?: string } } | { userData?: { overlay?: string } }[] }).material
    for (const m of [material].flat()) {
      if (m?.userData?.overlay) names.add(m.userData.overlay)
    }
  })
  const overlays = new Map<string, string | null>()
  await Promise.all([...names].map(async n => overlays.set(n, await data.vehicleOverlay(model, n))))
  paint = preparePaint(gltf.scene, (n: string) => overlays.get(n) ?? null)
  await paint.ready
  apply()
  await applyLivery()
}

watch(() => [props.primary, props.secondary], apply)
watch(() => props.livery, applyLivery)
watch(() => props.vehicle.model, () => {
  paint = null
})
</script>

<template>
  <ToolModelViewer :url="vehicle.url" :prepare="prepare" />
</template>
