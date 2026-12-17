<script setup lang="ts">
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { clipDuration, createRig, parseDict, pose } from '~/engine/viewer/anim.js'
import { showDefaultDrawables } from '~/engine/viewer/paint.js'

const props = defineProps<{ dict: string, clip: string, pedUrl: string | null }>()

type Dict = Awaited<ReturnType<typeof parseDict>>

const cdn = useCdn()
const dicts = new Map<string, Promise<{ dict: Dict, names: string[] }>>()
const loadDict = (name: string) => {
  if (!dicts.has(name)) {
    dicts.set(name, (async () => {
      const [url, clips] = await Promise.all([
        cdn.file('animations/v1', `dicts/${name}`),
        cdn.json<{ dicts: [string, [string, number][]][] }>('animations/v1', 'clips')
      ])
      if (!url) throw new Error('missing')
      const dict = await parseDict(await (await fetch(url)).arrayBuffer())
      const names = clips.dicts.find(d => d[0] === name)?.[1].map(c => c[0]) ?? []
      return { dict, names }
    })())
    if (dicts.size > 20) dicts.delete(dicts.keys().next().value!)
  }
  return dicts.get(name)!
}

let rig: ReturnType<typeof createRig> | null = null
const current = shallowRef<{ dict: Dict, parts: Dict['clips'][number] } | null>(null)
const playing = ref(true)
const time = ref(0)
const length = ref(0)
const status = ref<'loading' | 'ready' | 'nobones' | 'failed'>('loading')

async function loadClip() {
  status.value = 'loading'
  current.value = null
  try {
    const { dict, names } = await loadDict(props.dict)
    const index = names.indexOf(props.clip)
    const parts = dict.clips[index]
    if (!parts) throw new Error('missing clip')
    current.value = { dict, parts }
    length.value = clipDuration(parts)
    time.value = 0
    playing.value = true
    status.value = 'ready'
    applyPose()
  } catch {
    status.value = 'failed'
  }
}

function applyPose() {
  if (!rig || !current.value) return
  const applied = pose(rig, current.value.dict, current.value.parts, time.value)
  if (applied < 3) status.value = 'nobones'
}

function prepare(gltf: GLTF) {
  showDefaultDrawables(gltf.scene)
  rig = createRig(gltf.scene)
  applyPose()
}

function tick(dt: number) {
  if (!playing.value || !current.value) return
  time.value = length.value > 0 ? (time.value + dt) % length.value : 0
  applyPose()
}

watch(() => [props.dict, props.clip], loadClip)
onMounted(loadClip)
watch(time, () => {
  if (!playing.value) applyPose()
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="relative">
      <ToolModelViewer :url="pedUrl" :prepare="prepare" :tick="tick" />
      <div v-if="status === 'nobones'" class="absolute inset-x-0 bottom-3 text-center text-sm text-muted">
        This clip animates an object or a camera, not a ped skeleton
      </div>
      <div v-else-if="status === 'failed'" class="absolute inset-x-0 bottom-3 text-center text-sm text-muted">
        The animation could not be loaded
      </div>
    </div>
    <div class="flex items-center gap-3">
      <UButton
        :icon="playing ? 'i-lucide-pause' : 'i-lucide-play'"
        color="neutral"
        variant="outline"
        :aria-label="playing ? 'Pause' : 'Play'"
        :disabled="status !== 'ready'"
        @click="playing = !playing"
      />
      <USlider
        v-model="time"
        :min="0"
        :max="Math.max(length, 0.01)"
        :step="0.01"
        class="flex-1"
        @pointerdown="playing = false"
      />
      <span class="w-14 text-right font-mono text-xs text-muted">{{ time.toFixed(2) }} s</span>
    </div>
  </div>
</template>
