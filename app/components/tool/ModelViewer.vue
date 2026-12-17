<script setup lang="ts">
import { createModelViewer } from '~/engine/viewer/model.js'

import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'

const props = defineProps<{ url: string | null, prepare?: (gltf: GLTF) => void | Promise<void>, tick?: (dt: number) => void }>()
const emit = defineEmits<{ loaded: [gltf: GLTF] }>()

const host = useTemplateRef<HTMLElement>('host')
const loading = ref(false)
const failed = ref(false)
let viewer: ReturnType<typeof createModelViewer> | null = null

async function load(url: string | null) {
  if (!viewer || !url) return
  loading.value = true
  failed.value = false
  try {
    const gltf = await viewer.show(url, props.prepare)
    if (gltf) emit('loaded', gltf)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

const colorMode = useColorMode()

onMounted(() => {
  const dark = colorMode.value === 'dark'
  viewer = createModelViewer(host.value!, dark ? { background: 0x18181b, gridColor: 0x3f3f46 } : { background: 0xf4f4f5, gridColor: 0xd4d4d8 })
  viewer.setTick((dt: number) => props.tick?.(dt))
  load(props.url)
})
watch(() => props.url, load)
onBeforeUnmount(() => viewer?.dispose())
</script>

<template>
  <div class="relative aspect-video w-full overflow-hidden rounded-lg border border-default">
    <div ref="host" class="absolute inset-0 [&>canvas]:size-full" />
    <div v-if="loading" class="absolute inset-0 flex items-center justify-center">
      <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" />
    </div>
    <div v-if="failed" class="absolute inset-0 flex items-center justify-center text-sm text-muted">
      Model could not be loaded
    </div>
  </div>
</template>
