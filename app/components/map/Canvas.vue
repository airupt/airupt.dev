<script setup lang="ts">
import { startMap } from '~/engine/map/app.js'

export type MapApi = ReturnType<typeof startMap>

const props = defineProps<{ view?: number[], time?: number, weather?: string }>()
const emit = defineEmits<{ ready: [map: MapApi] }>()
const host = useTemplateRef<HTMLElement>('host')
let map: MapApi | undefined

onMounted(() => {
  map = startMap(host.value!, { view: props.view, time: props.time, weather: props.weather })
  emit('ready', map)
})

onBeforeUnmount(() => map?.dispose())
</script>

<template>
  <div ref="host" class="absolute inset-0 overflow-hidden" />
</template>
