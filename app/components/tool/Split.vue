<script setup lang="ts">
import { breakpointsTailwind } from '@vueuse/core'

const props = defineProps<{ open: boolean, icon?: string, empty?: string }>()
const emit = defineEmits<{ close: [] }>()

defineSlots<{
  list(): unknown
  detail(): unknown
}>()

const small = useBreakpoints(breakpointsTailwind).smaller('lg')
const mounted = useMounted()
const isMobile = computed(() => mounted.value && small.value)
const sheet = computed({
  get: () => props.open,
  set: (value: boolean) => {
    if (!value) emit('close')
  }
})
</script>

<template>
  <slot name="list" />
  <template v-if="!isMobile">
    <slot v-if="open" name="detail" />
    <ToolEmpty v-else-if="icon && empty" :icon="icon" :text="empty" />
  </template>
  <ClientOnly>
    <USlideover v-if="isMobile" v-model:open="sheet">
      <template #content>
        <slot name="detail" />
      </template>
    </USlideover>
  </ClientOnly>
</template>
