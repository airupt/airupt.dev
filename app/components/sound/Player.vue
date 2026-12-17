<script setup lang="ts">
const props = defineProps<{ url: string }>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const audio = useTemplateRef<HTMLAudioElement>('audio')
const peaks = shallowRef<Float32Array | null>(null)
const playing = ref(false)
const time = ref(0)
const length = ref(0)
const failed = ref(false)
const colorMode = useColorMode()
let frame = 0

async function decode() {
  peaks.value = null
  failed.value = false
  try {
    const buffer = await (await fetch(props.url)).arrayBuffer()
    const ctx = new OfflineAudioContext(1, 1, 44100)
    const data = await ctx.decodeAudioData(buffer)
    const bins = 400
    const out = new Float32Array(bins)
    const step = Math.max(1, Math.floor(data.length / bins))
    for (let c = 0; c < data.numberOfChannels; c++) {
      const ch = data.getChannelData(c)
      for (let i = 0; i < bins; i++) {
        let max = 0
        for (let j = i * step; j < Math.min((i + 1) * step, ch.length); j++) max = Math.max(max, Math.abs(ch[j]!))
        out[i] = Math.max(out[i]!, max)
      }
    }
    const top = Math.max(...out, 0.0001)
    peaks.value = out.map(v => v / top)
    length.value = data.duration
  } catch {
    failed.value = true
  }
  draw()
}

function draw() {
  const el = canvas.value
  if (!el) return
  const dpr = Math.min(devicePixelRatio, 2)
  el.width = el.clientWidth * dpr
  el.height = el.clientHeight * dpr
  const g = el.getContext('2d')!
  g.clearRect(0, 0, el.width, el.height)
  const p = peaks.value
  if (!p) return
  const style = getComputedStyle(el)
  const played = style.getPropertyValue('--ui-primary').trim() || '#22c55e'
  const rest = colorMode.value === 'dark' ? '#52525b' : '#d4d4d8'
  const w = el.width / p.length
  const mid = el.height / 2
  const at = length.value ? time.value / length.value : 0
  p.forEach((v, i) => {
    const h = Math.max(1 * dpr, v * (el.height - 4 * dpr))
    g.fillStyle = i / p.length < at ? played : rest
    g.fillRect(i * w, mid - h / 2, Math.max(1, w - dpr), h)
  })
}

function tick() {
  time.value = audio.value?.currentTime ?? 0
  draw()
  if (playing.value) frame = requestAnimationFrame(tick)
}

function toggle() {
  const a = audio.value
  if (!a) return
  if (a.paused) a.play()
  else a.pause()
}

function seek(e: PointerEvent) {
  const a = audio.value
  const el = canvas.value
  if (!a || !el || !length.value) return
  const r = el.getBoundingClientRect()
  a.currentTime = ((e.clientX - r.left) / r.width) * length.value
  time.value = a.currentTime
  draw()
}

watch(() => props.url, async () => {
  await nextTick()
  audio.value?.play().catch(() => {})
  decode()
})
watch(() => colorMode.value, draw)
onMounted(() => {
  audio.value?.play().catch(() => {})
  decode()
})
onBeforeUnmount(() => cancelAnimationFrame(frame))
useResizeObserver(canvas, draw)
</script>

<template>
  <div class="flex items-center gap-3 rounded-lg border border-default p-3">
    <UButton
      :icon="playing ? 'i-lucide-pause' : 'i-lucide-play'"
      :aria-label="playing ? 'Pause' : 'Play'"
      @click="toggle"
    />
    <div class="relative h-14 flex-1">
      <canvas ref="canvas" class="size-full cursor-pointer" @pointerdown="seek" />
      <div v-if="!peaks && !failed" class="absolute inset-0 flex items-center justify-center">
        <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin text-muted" />
      </div>
    </div>
    <span class="shrink-0 text-right font-mono text-xs whitespace-nowrap text-muted">{{ time.toFixed(2) }} / {{ length.toFixed(2) }} s</span>
    <audio
      ref="audio"
      :src="url"
      preload="auto"
      class="hidden"
      @play="playing = true; tick()"
      @pause="playing = false"
      @ended="playing = false; time = 0; draw()"
    />
  </div>
</template>
