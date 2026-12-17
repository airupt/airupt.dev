<script setup lang="ts">
import type { ScaleformMethod } from '~/composables/useGameData'

const props = defineProps<{ movie: string, method: ScaleformMethod | null }>()

type RuffleElement = HTMLElement & { c?: (name: string, args: unknown[]) => unknown, ruffle?: () => { load: (o: object) => Promise<void> }, load?: (o: object) => Promise<void> }
type RuffleWindow = Window & { RufflePlayer?: { config?: object, newest: () => { createPlayer: () => RuffleElement } } }

const cdn = useCdn()
const config = useRuntimeConfig()
const host = useTemplateRef<HTMLElement>('host')
const status = ref<'loading' | 'ready' | 'nobridge' | 'failed'>('loading')
const args = ref<string[]>([])
let player: RuffleElement | null = null
let ruffle: Promise<void> | null = null

function loadRuffle() {
  const w = window as RuffleWindow
  w.RufflePlayer = { ...w.RufflePlayer, config: { publicPath: '/ruffle/', polyfills: false, autoplay: 'on', unmuteOverlay: 'hidden', splashScreen: false, contextMenu: 'off', letterbox: 'on', wmode: 'transparent', allowScriptAccess: true, backgroundColor: null } } as RuffleWindow['RufflePlayer']
  ruffle ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = '/ruffle/ruffle.js'
    s.onload = () => resolve()
    s.onerror = reject
    document.head.append(s)
  })
  return ruffle
}

async function load() {
  status.value = 'loading'
  try {
    await loadRuffle()
    const url = await cdn.file('scaleforms/v2', `swf/${props.movie}`)
    if (!url) throw new Error('missing')
    player?.remove()
    player = (window as RuffleWindow).RufflePlayer!.newest().createPlayer()
    player.className = 'size-full'
    host.value!.append(player)
    const target = player.ruffle?.() ?? player
    await target.load!({ url, base: `${config.public.cdn}scaleforms/v2/`, allowScriptAccess: true })
    for (let i = 0; i < 30 && !player.c; i++) await new Promise(r => setTimeout(r, 100))
    status.value = player.c ? 'ready' : 'nobridge'
  } catch {
    status.value = 'failed'
  }
}

function parse(v: string) {
  const t = v.trim()
  if (t === 'true' || t === 'false') return t === 'true'
  if (t !== '' && !Number.isNaN(Number(t))) return Number(t)
  return v
}

function run() {
  if (!player?.c || !props.method) return
  player.c(props.method.name, args.value.map(parse))
}

watch(() => props.method, (m) => {
  args.value = (m?.params ?? []).map(() => '')
}, { immediate: true })
watch(() => props.movie, load)
onMounted(load)
onBeforeUnmount(() => player?.remove())
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="relative aspect-video w-full overflow-hidden rounded-lg border border-default bg-[repeating-conic-gradient(#27272a_0_25%,#18181b_0_50%)] bg-size-[24px_24px]">
      <div ref="host" class="absolute inset-0" />
      <div v-if="status === 'loading'" class="absolute inset-0 flex items-center justify-center">
        <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-muted" />
      </div>
      <div v-else-if="status === 'failed'" class="absolute inset-0 flex items-center justify-center text-sm text-muted">
        The movie could not be loaded
      </div>
    </div>
    <p v-if="status === 'nobridge'" class="text-sm text-muted">
      This movie loads, but does not accept method calls in the preview yet.
    </p>
    <div v-if="method && status === 'ready'" class="flex flex-col gap-2">
      <div v-if="method.params.length" class="grid gap-2 sm:grid-cols-2">
        <UFormField v-for="(p, i) in method.params" :key="`${method.name}-${i}`" :label="p">
          <UInput v-model="args[i]" class="w-full" />
        </UFormField>
      </div>
      <div>
        <UButton icon="i-lucide-play" :label="`Call ${method.name}`" @click="run" />
      </div>
    </div>
    <p class="text-xs text-muted">
      Rendered with Ruffle. Game fonts are replaced by a fallback font.
    </p>
  </div>
</template>
