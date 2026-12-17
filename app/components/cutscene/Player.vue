<script setup lang="ts">
import type { Cutscene } from '~/composables/useGameData'
import { createCutscenePlayer } from '~/engine/viewer/cutscene.js'

const props = defineProps<{ cutscene: Cutscene }>()

const data = useGameData()
const cdn = useCdn()
const colorMode = useColorMode()
const host = useTemplateRef<HTMLElement>('host')
const status = ref<'loading' | 'ready' | 'failed'>('loading')
const playing = ref(true)
const free = ref(false)
const time = ref(0)
let player: ReturnType<typeof createCutscenePlayer> | null = null

async function load() {
  if (!player) return
  status.value = 'loading'
  time.value = 0
  try {
    const url = await cdn.file('cutscenes/v1', `cuts/${props.cutscene.name}`)
    if (!url) throw new Error('missing')
    const ok = await player.load({ url, objects: props.cutscene.objects, duration: props.cutscene.duration, resolve: data.modelUrls })
    if (ok) {
      status.value = 'ready'
      player.playing = playing.value = true
    }
  } catch {
    status.value = 'failed'
  }
}

onMounted(() => {
  const dark = colorMode.value === 'dark'
  player = createCutscenePlayer(host.value!, dark ? { background: 0x18181b, gridColor: 0x3f3f46 } : { background: 0xf4f4f5, gridColor: 0xd4d4d8 })
  player.onTime = (t: number) => {
    time.value = t
  }
  load()
})
watch(() => props.cutscene.name, load)
watch(playing, (on) => {
  if (player) player.playing = on
})
watch(free, on => player?.setFree(on))
onBeforeUnmount(() => player?.dispose())

function seek(t: number | undefined) {
  if (!player || t === undefined) return
  playing.value = false
  player.time = t
  time.value = t
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="relative aspect-video w-full overflow-hidden rounded-lg border border-default">
      <div ref="host" class="absolute inset-0 [&>canvas]:size-full" />
      <div v-if="status === 'loading'" class="absolute inset-0 flex items-center justify-center">
        <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" />
      </div>
      <div v-else-if="status === 'failed'" class="absolute inset-0 flex items-center justify-center text-sm text-muted">
        The cutscene could not be loaded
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
        :model-value="time"
        :min="0"
        :max="Math.max(cutscene.duration, 0.01)"
        :step="0.05"
        class="flex-1"
        @update:model-value="seek"
      />
      <span class="w-24 text-right font-mono text-xs text-muted">{{ duration(time) }} / {{ duration(cutscene.duration) }}</span>
      <UButton
        :icon="free ? 'i-lucide-video' : 'i-lucide-rotate-3d'"
        color="neutral"
        variant="ghost"
        :aria-label="free ? 'Cutscene camera' : 'Free camera'"
        @click="free = !free"
      />
    </div>
  </div>
</template>
