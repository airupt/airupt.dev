<script setup lang="ts">
import type { Modifier, PostFx } from '~/composables/useGameData'
import { createEffectView, mixParams, neutralParams, paramsFrom, postfxParams } from '~/engine/viewer/effect.js'

const props = defineProps<{ postfx?: PostFx, modifier?: Modifier, modifiers: Map<string, Modifier> }>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const split = ref(0.5)
const dragging = ref(false)
const failed = ref(false)
let view: ReturnType<typeof createEffectView> | null = null
let frame = 0
const start = performance.now()

function params(seconds: number) {
  if (props.postfx) return postfxParams(props.postfx, props.modifiers, seconds)
  if (props.modifier) return mixParams(neutralParams(), { ...neutralParams(), ...paramsFrom(props.modifier.vars) }, 1)
  return neutralParams()
}

function loop() {
  frame = requestAnimationFrame(loop)
  view?.render(params((performance.now() - start) / 1000), split.value, (performance.now() - start) / 1000)
}

function move(e: PointerEvent) {
  if (!dragging.value || !canvas.value) return
  const r = canvas.value.getBoundingClientRect()
  split.value = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
}

onMounted(() => {
  try {
    view = createEffectView(canvas.value!, '/effects/scene.webp')
    loop()
  } catch {
    failed.value = true
  }
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  view?.dispose()
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <div
      class="relative aspect-[1600/925] w-full touch-none overflow-hidden rounded-lg border border-default select-none"
      @pointerdown="dragging = true; move($event)"
      @pointermove="move"
      @pointerup="dragging = false"
      @pointerleave="dragging = false"
    >
      <canvas ref="canvas" class="absolute inset-0 size-full cursor-ew-resize" />
      <div class="pointer-events-none absolute inset-y-0 w-0.5 bg-white/80 shadow" :style="{ left: `${split * 100}%` }">
        <span class="absolute top-1/2 left-1/2 flex size-7 -translate-1/2 items-center justify-center rounded-full bg-white text-neutral-900 shadow">
          <UIcon name="i-lucide-chevrons-left-right" class="size-4" />
        </span>
      </div>
      <UBadge
        label="Original"
        color="neutral"
        variant="solid"
        class="absolute top-2 left-2"
      />
      <UBadge
        label="Effect"
        color="neutral"
        variant="solid"
        class="absolute top-2 right-2"
      />
      <div v-if="failed" class="absolute inset-0 flex items-center justify-center bg-elevated text-sm text-muted">
        WebGL2 is required for the preview
      </div>
    </div>
    <p class="text-xs text-muted">
      An approximation of the in-game look, rendered on a frame from the map.
    </p>
  </div>
</template>
