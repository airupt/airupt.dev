<script setup lang="ts">
import * as THREE from 'three'
import type { MapApi } from './Canvas.vue'

export type MapMarker = { id: string, label: string, at: [number, number, number], icon: string, active?: boolean }

const props = defineProps<{ map: MapApi, markers: MapMarker[], maxDistance?: number, labelDistance?: number }>()
const emit = defineEmits<{ select: [id: string] }>()
const root = useTemplateRef<HTMLElement>('root')
const v = new THREE.Vector3()
let stop: (() => void) | undefined

function place(camera: THREE.PerspectiveCamera) {
  const el = root.value
  if (!el) return
  const { clientWidth: w, clientHeight: h } = el
  const max = props.maxDistance ?? 3000
  const near = props.labelDistance ?? 600
  const nodes = el.children as HTMLCollectionOf<HTMLElement>
  const shown: { node: HTMLElement, x: number, y: number, d: number, m: MapMarker }[] = []
  props.markers.forEach((m, i) => {
    const node = nodes[i]
    if (!node) return
    v.set(m.at[0], m.at[2], -m.at[1])
    const d = v.distanceTo(camera.position)
    v.project(camera)
    const visible = (m.active || d < max) && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05
    node.style.display = visible ? '' : 'none'
    if (!visible) return
    const x = ((v.x + 1) / 2) * w
    const y = ((1 - v.y) / 2) * h
    node.style.transform = `translate(${x}px, ${y}px)`
    node.style.zIndex = String(Math.round((m.active ? 20000 : 10000) - Math.min(d, 9999)))
    shown.push({ node, x, y, d, m })
  })
  shown.sort((a, b) => Number(!!b.m.active) - Number(!!a.m.active) || a.d - b.d)
  const boxes: [number, number, number, number][] = []
  for (const s of shown) {
    const box: [number, number, number, number] = [s.x - 14, s.y - 14, s.x + 24 + s.m.label.length * 7, s.y + 14]
    const free = !boxes.some(o => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])
    const label = free && (!!s.m.active || s.d < near)
    s.node.dataset.near = String(label)
    if (free) boxes.push(label ? box : [s.x - 14, s.y - 14, s.x + 14, s.y + 14])
  }
}

watch(() => props.map, (map) => {
  stop?.()
  if (map) stop = map.onFrame((camera: THREE.PerspectiveCamera) => place(camera))
}, { immediate: true })
watch(() => props.markers, () => props.map.invalidate())
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div ref="root" class="pointer-events-none absolute inset-0 overflow-hidden">
    <button
      v-for="m in markers"
      :key="m.id"
      type="button"
      style="display: none"
      class="group pointer-events-auto absolute top-0 left-0 flex -translate-x-3.5 -translate-y-3.5 items-center gap-1.5"
      :aria-label="m.label"
      @click.stop="emit('select', m.id)"
      @pointerdown.stop
      @pointerup.stop
    >
      <span
        :class="[
          'flex size-7 shrink-0 items-center justify-center rounded-full shadow-md ring-2 transition-transform group-hover:scale-110',
          m.active ? 'bg-primary text-inverted ring-default' : 'bg-default text-highlighted ring-primary'
        ]"
      >
        <UIcon :name="m.icon" class="size-4" />
      </span>
      <span class="hidden rounded-md bg-default/90 px-2 py-0.5 font-mono text-xs whitespace-nowrap text-highlighted shadow group-hover:block group-data-[near=true]:block">
        {{ m.label }}
      </span>
    </button>
  </div>
</template>
